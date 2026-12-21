// Edge cases of the account behaviour. Where the behaviour is surprising it is
// pinned with a "known gap" comment, not changed.
import { describe, it, expect } from 'vitest'
import { createRequire } from 'node:module'
const account = createRequire(import.meta.url)('../lib')

const HD_PATH = "m/44'/1888'/0'/0/0"
const MNEMONIC = 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about'
const PRIVATE_KEY = 'privBwrNc2iRyL8zxaeKcGVvfkNfJaSXnUtFr5V481pmrCgQ6RbVgKGR'
const PUBLIC_KEY = 'b00162904dc98f396c43fa1ddab7bf59e37383bb25c64b07f58f240d362e160a6409766c89c3'

describe('keystore password handling', () => {
  const ks = account.createAccountKeystore(PRIVATE_KEY, 'correct-password')

  it('imports with the right password', () => {
    expect(account.importAccountKeystore(ks, 'correct-password')).toBe(PRIVATE_KEY)
  })

  it('does not yield the private key with a wrong password', () => {
    // Known gap kept as-is: AES-CTR has no authentication, so a wrong password does not throw.
    // It returns either null (garbage is not valid UTF-8) or a garbage string; never the key.
    const out = account.importAccountKeystore(ks, 'wrong-password')
    expect(out).not.toBe(PRIVATE_KEY)
    expect(out === null || !account.isPrivateKey(out)).toBe(true)
  })

  it('requires a keystore and a password', () => {
    expect(() => account.importAccountKeystore(undefined, 'x')).toThrow('require kestore')
    expect(() => account.importAccountKeystore(ks, '')).toThrow('require password')
  })

  it('accepts the keystore as a JSON string', () => {
    expect(account.importAccountKeystore(JSON.stringify(ks), 'correct-password')).toBe(PRIVATE_KEY)
  })

  it('setSKeystore/getSKeyFromKeystore round-trip', () => {
    const k = account.setSKeystore('secret-value', 'pw')
    expect(account.getSKeyFromKeystore(k, 'pw')).toBe('secret-value')
  })
})

describe('mnemonics', () => {
  it('rejects an invalid mnemonic (bad checksum) on entropy extraction', () => {
    const bad = 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon'
    expect(() => account.entropyFromMnemonicCode(bad, 'english')).toThrow(/checksum/i)
  })

  it('rejects words outside the wordlist and wrong word counts', () => {
    expect(() => account.entropyFromMnemonicCode('foo bar baz', 'english')).toThrow()
    expect(() => account.entropyFromMnemonicCode('', 'english')).toThrow()
  })

  it('rejects invalid entropy', () => {
    expect(() => account.generateMnemonicCodeWithRandom('abcd', 'english')).toThrow()
  })

  it('privateKeyFromMnemonicCode rejects a malformed HD path', () => {
    expect(() => account.privateKeyFromMnemonicCode(MNEMONIC, 'not-a-path')).toThrow()
  })

  it('privateKeyFromMnemonicCode does not validate the mnemonic', () => {
    // Known gap kept as-is: bip39.mnemonicToSeedSync accepts any string, so a bogus mnemonic
    // still derives a (valid-looking) private key. Callers must validate with entropyFromMnemonicCode.
    const key = account.privateKeyFromMnemonicCode('not a real mnemonic at all', HD_PATH)
    expect(account.isPrivateKey(key)).toBe(true)
  })

  it('a mnemonic-derived account yields an AVTR address', () => {
    const acc = account.privateToAccount(account.privateKeyFromMnemonicCode(MNEMONIC, HD_PATH))
    expect(acc.address).toMatch(/^AVTR/)
    expect(account.isAddress(acc.address)).toBe(true)
    expect(acc.publicKey).toBe(PUBLIC_KEY)
    expect(account.publicToAddress(acc.publicKey)).toBe(acc.address)
  })

  it('different HD paths give different addresses, same path is stable', () => {
    const a = (p) => account.privateToAccount(account.privateKeyFromMnemonicCode(MNEMONIC, p)).address
    expect(a(HD_PATH)).toBe(a(HD_PATH))
    expect(a(HD_PATH)).not.toBe(a("m/44'/1888'/1'/0/0"))
  })

  it('chinese mnemonics round-trip', () => {
    const zero = '00000000000000000000000000000000'
    const zh = account.generateMnemonicCodeWithRandom(zero, 'chinese')
    expect(account.entropyFromMnemonicCode(zh, 'chinese')).toBe(zero)
    expect(account.generateMnemonicCode('chinese').split(' ')).toHaveLength(12)
  })
})

describe('invalid key strings', () => {
  const badPriv = [undefined, null, '', '   ', 5, {}, 'priv', 'not-base58-!!', PUBLIC_KEY,
    PRIVATE_KEY.slice(0, -1) + (PRIVATE_KEY.endsWith('R') ? 'S' : 'R'), // bad checksum
    PRIVATE_KEY.slice(0, 20)]
  const badPub = [undefined, null, '', '   ', 5, {}, 'b001', 'zz', PRIVATE_KEY,
    PUBLIC_KEY.slice(0, -2) + (PUBLIC_KEY.endsWith('00') ? '01' : '00'), // bad checksum
    PUBLIC_KEY.slice(0, 20), 'c0' + PUBLIC_KEY.slice(2)]

  it('isPrivateKey rejects them', () => {
    for (const k of badPriv) expect(account.isPrivateKey(k)).toBe(false)
  })

  it('isPublicKey rejects them', () => {
    for (const k of badPub) expect(account.isPublicKey(k)).toBe(false)
  })

  it('private-key functions throw "invalid privateKey"', () => {
    for (const fn of ['parsePrivateKey', 'privateToAccount', 'privateToPublic']) {
      expect(() => account[fn]('bogus')).toThrow('invalid privateKey')
    }
  })

  it('public-key functions throw "invalid publicKey"', () => {
    for (const fn of ['parsePublicKey', 'publicToAddress']) {
      expect(() => account[fn]('bogus')).toThrow('invalid publicKey')
    }
  })

  it('trims whitespace around keys in the validators', () => {
    expect(account.isPrivateKey(` ${PRIVATE_KEY} `)).toBe(true)
    expect(account.isPublicKey(` ${PUBLIC_KEY} `)).toBe(true)
  })
})

describe('addresses', () => {
  it('generated accounts are internally consistent and unique', () => {
    const a = account.generate()
    const b = account.generate()
    expect(a.address).not.toBe(b.address)
    expect(account.privateToAccount(a.privateKey)).toEqual(a)
    expect(account.publicToAddress(a.publicKey)).toBe(a.address)
  })

  it('isAddress rejects a tampered address', () => {
    const { address } = account.generate()
    const tampered = address.slice(0, -1) + (address.endsWith('1') ? '2' : '1')
    expect(account.isAddress(tampered)).toBe(false)
    expect(account.isAddress('AVTR')).toBe(false)
    expect(account.isAddress(' ' + address + ' ')).toBe(true) // trims
  })
})
