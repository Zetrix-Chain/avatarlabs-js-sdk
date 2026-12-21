// avatarlabs-js-signer used with keys from avatarlabs-js-account. Offline.
// Messages are hex strings (the signer does Buffer.from(message, 'hex')).
import { describe, it, expect } from 'vitest'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const account = require('avatarlabs-js-account')
const signer = require('avatarlabs-js-signer')

const MESSAGE = '0a1b2c3d4e5f60718293a4b5c6d7e8f9'
const alice = account.generate()
const bob = account.generate()

describe('signer with avatarlabs-js-account keys', () => {
  it('verifies a valid signature', () => {
    const sig = signer.sign(MESSAGE, alice.privateKey)
    expect(signer.verify(MESSAGE, sig, alice.publicKey)).toBe(true)
  })

  it('rejects a tampered message', () => {
    const sig = signer.sign(MESSAGE, alice.privateKey)
    expect(signer.verify('0a1b2c3d4e5f60718293a4b5c6d7e8fa', sig, alice.publicKey)).toBe(false)
  })

  it('rejects verification against the wrong public key', () => {
    const sig = signer.sign(MESSAGE, alice.privateKey)
    expect(signer.verify(MESSAGE, sig, bob.publicKey)).toBe(false)
  })

  it('is deterministic (Ed25519)', () => {
    expect(signer.sign(MESSAGE, alice.privateKey)).toBe(signer.sign(MESSAGE, alice.privateKey))
    expect(signer.sign(MESSAGE, alice.privateKey)).not.toBe(signer.sign(MESSAGE, bob.privateKey))
  })

  it('produces a 128 hex char (64 byte) signature', () => {
    expect(signer.sign(MESSAGE, alice.privateKey)).toMatch(/^[0-9a-f]{128}$/)
  })

  it('throws TypeError when the signature is not a string', () => {
    for (const bad of [undefined, null, 123, {}, []]) {
      expect(() => signer.verify(MESSAGE, bad, alice.publicKey)).toThrow(TypeError)
    }
  })

  it('throws on an invalid private or public key', () => {
    expect(() => signer.sign(MESSAGE, 'not-a-key')).toThrow('invalid privateKey')
    const sig = signer.sign(MESSAGE, alice.privateKey)
    expect(() => signer.verify(MESSAGE, sig, 'not-a-key')).toThrow('invalid publicKey')
  })

  it('works with a mnemonic-derived key', () => {
    const mn = 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about'
    const acc = account.privateToAccount(account.privateKeyFromMnemonicCode(mn, "m/44'/1888'/0'/0/0"))
    const sig = signer.sign(MESSAGE, acc.privateKey)
    expect(signer.verify(MESSAGE, sig, acc.publicKey)).toBe(true)
  })
})
