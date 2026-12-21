// AVTR address head: bytes 0F E8 C7 + version 60, as decoded from live AVTR
// addresses. Private/public key prefixes are intentionally unchanged (see README).
import { describe, it, expect } from 'vitest'
import { createRequire } from 'node:module'
import { createHash } from 'node:crypto'
const account = createRequire(import.meta.url)('../lib')

const MNEMONIC = 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about'
const HD_PATH = "m/44'/1888'/0'/0/0"
const PRIVATE_KEY = 'privBwrNc2iRyL8zxaeKcGVvfkNfJaSXnUtFr5V481pmrCgQ6RbVgKGR'
const PUBLIC_KEY = 'b00162904dc98f396c43fa1ddab7bf59e37383bb25c64b07f58f240d362e160a6409766c89c3'

// Live AVTR addresses (checksums verified with the dec2.js decoder, standard base58 alphabet).
const LIVE = ['AVTR3RLchSsN7hAPsvDhxXXR52GrCwvjTaXyQZ', 'AVTR3faWFpAUZN38S87ghtemyaoLNzfRRSJvfX']

// ---- independent reference implementation (no sjcl) ----
const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
const sha = (b) => createHash('sha256').update(Buffer.from(b)).digest()
function b58encode (bytes) {
  let n = BigInt('0x' + Buffer.from(bytes).toString('hex'))
  let s = ''
  while (n > 0n) { s = B58[Number(n % 58n)] + s; n /= 58n }
  for (const b of bytes) { if (b === 0) s = '1' + s; else break }
  return s
}
function b58decode (str) {
  let n = 0n
  for (const c of str) n = n * 58n + BigInt(B58.indexOf(c))
  let h = n.toString(16)
  if (h.length % 2) h = '0' + h
  return Array.from(Buffer.from(h, 'hex'))
}
function refAddress (rawPub) {
  const mix = [0x0f, 0xe8, 0xc7, 0x60, ...sha(rawPub).subarray(12)]
  return b58encode([...mix, ...sha(sha(mix)).subarray(0, 4)])
}

describe('AVTR address head', () => {
  it('isAddress accepts live AVTR addresses', () => {
    for (const a of LIVE) expect(account.isAddress(a), a).toBe(true)
  })

  it('isAddress trims surrounding whitespace (current behaviour)', () => {
    expect(account.isAddress('  ' + LIVE[0] + ' ')).toBe(true)
  })

  it('isAddress rejects addresses with a legacy head', () => {
    // A valid address with the previous ZTX head.
    expect(account.isAddress('ZTX3GWpUxKAmHqGYxChBja2SMTPMue9895Xtx')).toBe(false)
  })

  it('isAddress rejects a bad checksum, a wrong head byte and garbage', () => {
    const last = LIVE[0].slice(-1)
    expect(account.isAddress(LIVE[0].slice(0, -1) + (last === 'Z' ? 'Y' : 'Z'))).toBe(false)
    const d = b58decode(LIVE[0])
    for (let i = 0; i < 4; i++) {
      const bad = d.slice(0, -4)
      bad[i] ^= 0x01
      expect(account.isAddress(b58encode([...bad, ...sha(sha(bad)).subarray(0, 4)])), 'head byte ' + i).toBe(false)
    }
    expect(account.isAddress('not-an-address')).toBe(false)
  })

  it('publicToAddress / privateToAccount produce the reference AVTR address', () => {
    const raw = Array.from(Buffer.from(PUBLIC_KEY, 'hex').subarray(2, 34))
    // public key = b0 + version(01) + 32 raw bytes + 4 checksum (hex); raw bytes start at byte 2
    const expected = refAddress(raw)
    expect(expected.startsWith('AVTR')).toBe(true)
    expect(account.publicToAddress(PUBLIC_KEY)).toBe(expected)
    expect(account.privateToAccount(PRIVATE_KEY).address).toBe(expected)
    expect(account.privateToAccount(account.privateKeyFromMnemonicCode(MNEMONIC, HD_PATH)).address).toBe(expected)
  })

  it('generate() addresses start with AVTR, are 38 chars and validate', () => {
    for (let i = 0; i < 50; i++) {
      const g = account.generate()
      expect(g.address).toMatch(/^AVTR[1-9A-HJ-NP-Za-km-z]{34}$/)
      expect(b58decode(g.address).slice(0, 4)).toEqual([0x0f, 0xe8, 0xc7, 0x60])
      expect(account.isAddress(g.address)).toBe(true)
      expect(account.privateToAccount(g.privateKey).address).toBe(g.address)
    }
  })

  it('keystore address is the AVTR address', () => {
    expect(account.createAccountKeystore(PRIVATE_KEY, 'asd123456').address.startsWith('AVTR')).toBe(true)
  })
})
