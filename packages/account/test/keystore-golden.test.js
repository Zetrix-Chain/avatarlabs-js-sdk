// Pins the keystore encryption (scrypt + AES-CTR, no padding) to fixed vectors, so that a change of the
// AES library cannot silently change the bytes written to, or the ability to read, existing keystores.
// sjcl's random words (salt and IV) are stubbed to fixed values to make encryption deterministic.
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
const require = createRequire(import.meta.url)
const sjcl = require('avatarlabs-sjcl')
const account = require('../lib')
const fixture = JSON.parse(readFileSync(new URL('./fixtures/keystore-v3.json', import.meta.url), 'utf8'))

const SALT = [0x01234567, 0x89abcdef, 0x0f1e2d3c, 0x4b5a6978, 0x13572468, 0x0a0b0c0d, 0x7e6d5c4b, 0x31415926]
const IV = [0x00112233, 0x44556677, 0x8899aabb, 0xccddeeff]
let original

beforeAll(() => {
  original = sjcl.random.randomWords
  sjcl.random.randomWords = (n) => {
    if (n === 8) return SALT.slice()
    if (n === 4) return IV.slice()
    throw new Error(`unexpected randomWords(${n})`)
  }
})
afterAll(() => { sjcl.random.randomWords = original })

describe('keystore golden vectors', () => {
  it('createAccountKeystore reproduces the fixture byte for byte', () => {
    expect(account.createAccountKeystore(fixture.privateKey, fixture.password)).toEqual(fixture.accountKeystore)
  })

  it('importAccountKeystore reads the fixture back to the private key', () => {
    expect(account.importAccountKeystore(fixture.accountKeystore, fixture.password)).toBe(fixture.privateKey)
  })

  it('a multi-byte UTF-8 secret encrypts to the fixture and round-trips', () => {
    expect(account.setSKeystore(fixture.secret, fixture.password)).toEqual(fixture.secretKeystore)
    expect(account.getSKeyFromKeystore(fixture.secretKeystore, fixture.password)).toBe(fixture.secret)
  })
})
