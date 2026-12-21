// Characterization tests: pin the key/keystore/mnemonic behaviour.
// (The private/public key formats are fixed by decision; the address head is covered in address.test.js.)
import { describe, it, expect } from 'vitest'
import { createRequire } from 'node:module'
const account = createRequire(import.meta.url)('../lib')

const HD_PATH = "m/44'/1888'/0'/0/0"
const MNEMONIC = 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about'
const PRIVATE_KEY = 'privBwrNc2iRyL8zxaeKcGVvfkNfJaSXnUtFr5V481pmrCgQ6RbVgKGR' // derived from MNEMONIC at HD_PATH
const PUBLIC_KEY = 'b00162904dc98f396c43fa1ddab7bf59e37383bb25c64b07f58f240d362e160a6409766c89c3'

describe('keys', () => {
  it('exports the public API', () => {
    expect(Object.keys(account).sort()).toEqual([
      'createAccountKeystore', 'entropyFromMnemonicCode', 'generate', 'generateMnemonicCode',
      'generateMnemonicCodeWithRandom', 'getSKeyFromKeystore', 'importAccountKeystore', 'isAddress',
      'isPrivateKey', 'isPublicKey', 'parsePrivateKey', 'parsePublicKey', 'privateKeyFromMnemonicCode',
      'privateToAccount', 'privateToPublic', 'publicToAddress', 'setSKeystore'
    ])
  })

  it('derives the private key from a mnemonic (BIP39/BIP32)', () => {
    expect(account.privateKeyFromMnemonicCode(MNEMONIC, HD_PATH)).toBe(PRIVATE_KEY)
  })

  it('derives the public key from a private key', () => {
    expect(account.privateToPublic(PRIVATE_KEY)).toBe(PUBLIC_KEY)
    expect(account.privateToAccount(PRIVATE_KEY).publicKey).toBe(PUBLIC_KEY)
    expect(account.privateToAccount(PRIVATE_KEY).privateKey).toBe(PRIVATE_KEY)
  })

  it('keeps the private/public key prefixes (priv..., b001...)', () => {
    expect(PRIVATE_KEY.startsWith('priv')).toBe(true)
    expect(PUBLIC_KEY.startsWith('b001')).toBe(true)
    const g = account.generate()
    expect(g.privateKey.startsWith('priv')).toBe(true)
    expect(g.publicKey.startsWith('b001')).toBe(true)
  })

  it('validates keys', () => {
    expect(account.isPrivateKey(PRIVATE_KEY)).toBe(true)
    expect(account.isPrivateKey('pritttbvt67BhHXFAvn5kxeAnE7jtCFaQeQkYi4PhAGDQ8qHNXmo82Jerr')).toBe(false)
    expect(account.isPublicKey(PUBLIC_KEY)).toBe(true)
    expect(account.isPublicKey('')).toBe(false)
  })

  it('parses a private key to its 32 raw bytes', () => {
    const raw = account.parsePrivateKey(PRIVATE_KEY)
    expect(raw).toHaveLength(32)
  })

  it('round-trips a keystore', () => {
    const ks = account.createAccountKeystore(PRIVATE_KEY, 'asd123456')
    expect(Object.keys(ks).sort()).toEqual(['address', 'aesctr_iv', 'cypher_text', 'scrypt_params', 'version'])
    expect(account.importAccountKeystore(ks, 'asd123456')).toBe(PRIVATE_KEY)
  })

  it('mnemonics: fixed entropy and entropy round-trip', () => {
    const zero = '00000000000000000000000000000000'
    expect(account.generateMnemonicCodeWithRandom(zero, 'english')).toBe(MNEMONIC)
    expect(account.entropyFromMnemonicCode(MNEMONIC, 'english')).toBe(zero)
    expect(account.generateMnemonicCode('english').split(' ')).toHaveLength(12)
  })

  it('isAddress rejects non-strings and empty input', () => {
    expect(account.isAddress('')).toBe(false)
    expect(account.isAddress(undefined)).toBe(false)
    expect(account.isAddress(5)).toBe(false)
  })
})
