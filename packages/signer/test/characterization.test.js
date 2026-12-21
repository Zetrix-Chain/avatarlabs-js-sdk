// Characterization tests for the signer source.
// Earlier tests are kept where they still hold. Three of them were STALE against the code:
//   - they expected 'message must be a string' for a number message, but numbers are silently stringified,
//   - one used a private key with a bad checksum ('invalid privateKey'),
//   - `signer.sign()` printed the signature and asserted nothing.
// Those are pinned below with the real behaviour. Messages are hex strings: the lib does Buffer.from(message, 'hex').
import { describe, it, expect } from 'vitest'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const signer = require('../lib')
const account = require('avatarlabs-js-account')

const PRIV = 'privBwfZs7UXoUECDhPFAcnSMxdMLeLcBxRXZMpDADdAHb4AXJv8xq8f'
const PUB = 'b001e20e3e4e2d487e185a7df98df4f94f187dbea9aad025fdcd6b25c265737ebfc8a1f83209'
const MESSAGE = '0a1b'
// Ed25519 is deterministic: golden signature of MESSAGE with PRIV
const GOLDEN = '915fd3534f61b1c70ef2d7393d6d7682eda0d6ece1f1e5bd704de8671675f56e10ef54c7081238ad380ed0a1ae4ae19dd343b52254d059d435c1dfb3e347570e'

describe('sign', () => {
  it('matches a golden Ed25519 signature (128 hex chars)', () => {
    expect(signer.sign(MESSAGE, PRIV)).toBe(GOLDEN)
    expect(GOLDEN).toMatch(/^[0-9a-f]{128}$/)
  })

  it('original: signs a numeric message (now asserts the result instead of console.log)', () => {
    expect(signer.sign(3, PRIV)).toMatch(/^[0-9a-f]{128}$/)
  })

  it('quirk: a number message is stringified, not rejected (original test expected "message must be a string")', () => {
    expect(signer.sign(123, PRIV)).toBe(signer.sign('123', PRIV))
  })

  it('quirk: odd-length / non-hex messages are silently truncated by Buffer.from(.., "hex")', () => {
    // '3' decodes to an EMPTY buffer, '123' to <0x12>, 'zz' to empty
    expect(signer.sign('3', PRIV)).toBe(signer.sign('', PRIV))
    expect(signer.sign('123', PRIV)).toBe(signer.sign('12', PRIV))
    expect(signer.sign('zz', PRIV)).toBe(signer.sign('', PRIV))
  })

  it('throws "invalid privateKey" for a malformed key (original vector with bad checksum, and garbage)', () => {
    expect(() => signer.sign('123', 'btritxkpPzRxK7KFrrzbewMavnFHMvyx5qfp4cYK6ZFcAF5heDYZpriv')).toThrow('invalid privateKey')
    expect(() => signer.sign('123', 'privbvKqUAau6TY7TwyqQUvaUuuAMZzutLVp5MzKUaYaA6ZuTEeui1KN')).toThrow('invalid privateKey')
    expect(() => signer.sign('00', null)).toThrow('invalid privateKey')
  })

  it('quirk: an undefined message surfaces a raw Buffer TypeError', () => {
    expect(() => signer.sign(undefined, PRIV)).toThrow(TypeError)
  })
})

describe('verify', () => {
  it('accepts the golden signature and rejects tampering', () => {
    expect(signer.verify(MESSAGE, GOLDEN, PUB)).toBe(true)
    expect(signer.verify('0a1c', GOLDEN, PUB)).toBe(false)
  })

  it('original vector: signature over the empty message ("3") verifies', () => {
    const sig = '189c96b5f28608ab675f96f4e5994bf1b158d09deb59fa939d59982a5082c6289d98496959d61225dcd18dcd10508e8aeb93ac79036c1ba24ec522324ab7c506'
    const pub = 'b00181a8dc041fbe84f75bb13a52bf9dedfb3e8fb45ac6a291efc8c76cbaa2ca242750f5e20d'
    expect(signer.verify('3', sig, pub)).toBe(true)
    expect(signer.verify('', sig, pub)).toBe(true)
  })

  it('rejects the signature under another public key', () => {
    const other = account.generate().publicKey
    expect(signer.verify(MESSAGE, GOLDEN, other)).toBe(false)
  })

  it('throws TypeError "signature must be a string" for non-string signatures', () => {
    for (const bad of [undefined, null, 123, {}, []]) {
      expect(() => signer.verify(MESSAGE, bad, PUB)).toThrow('signature must be a string')
    }
  })

  it('returns false for malformed or short signatures', () => {
    expect(signer.verify('123', '94dd1b5ef03b381252400adb23407d0d81b43b07', PUB)).toBe(false)
    expect(signer.verify('123', '', PUB)).toBe(false)
  })

  it('throws "invalid publicKey" for a bad public key', () => {
    const bad = '194aea1bb70e3a4784f504670f2aee5ce8d5b70debfa2d2f704361767d8baa1b730576e2bb00'
    expect(() => signer.verify('123', GOLDEN, bad)).toThrow('invalid publicKey')
  })

  it('quirk: a number message is stringified (original test expected "message must be a string")', () => {
    expect(signer.verify(123, GOLDEN, PUB)).toBe(false)
    expect(signer.verify(12, signer.sign('12', PRIV), PUB)).toBe(true)
  })

  it('quirk: an undefined message surfaces a raw Buffer TypeError', () => {
    expect(() => signer.verify(undefined, GOLDEN, PUB)).toThrow(TypeError)
  })
})

describe('round trip with generated keys', () => {
  it('sign then verify succeeds, and fails for a different message', () => {
    const k = account.generate()
    const sig = signer.sign('00ff', k.privateKey)
    expect(signer.verify('00ff', sig, k.publicKey)).toBe(true)
    expect(signer.verify('00fe', sig, k.publicKey)).toBe(false)
  })
})

describe('module shape', () => {
  it('exports sign and verify only', () => {
    expect(Object.keys(signer).sort()).toEqual(['sign', 'verify'])
  })

  it('vendored nacl: seed-based keypairs need no randomness (the Math.random PRNG fallback is never reached)', () => {
    const nacl = require('../lib/vendor/nacl')
    const kp = nacl.sign.keyPair.fromSeed(new Uint8Array(32))
    expect(kp.publicKey).toHaveLength(32)
    expect(kp.secretKey).toHaveLength(64)
    expect(() => nacl.sign.keyPair.fromSeed(new Uint8Array(31))).toThrow('bad seed size')
  })
})
