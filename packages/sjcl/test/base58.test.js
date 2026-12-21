// Golden test for sjcl.codec.base58 in the SHIPPED sjcl.js build. The shipped alphabet is the
// standard Bitcoin one; core/codecBase58.js in the upstream SOURCE tree uses a different
// alphabet (AbCD...TuV...aBc...Uv...). Address strings depend on the shipped one, so
// sjcl.js must never be rebuilt (make) from core/ sources.
import { describe, it, expect } from 'vitest'
import { createRequire } from 'node:module'
const sjcl = createRequire(import.meta.url)('../sjcl.js')

const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
const UPSTREAM_SOURCE_ALPHABET = '123456789AbCDEFGHJKLMNPQRSTuVWXYZaBcdefghijkmnopqrstUvwxyz'

describe('sjcl.codec.base58 (shipped build, standard alphabet)', () => {
  it('exposes the standard Bitcoin alphabet, not the upstream source one', () => {
    expect(sjcl.codec.base58.alphabets).toBe(ALPHABET)
    expect(sjcl.codec.base58.alphabets).not.toBe(UPSTREAM_SOURCE_ALPHABET)
  })

  it('encodes golden vectors', () => {
    expect(sjcl.codec.base58.encode([0])).toBe('1')
    expect(sjcl.codec.base58.encode([57])).toBe('z')
    expect(sjcl.codec.base58.encode([58])).toBe('21')
    expect(sjcl.codec.base58.encode([8, 9, 10, 11])).toBe('CuwMU')
  })

  it('round-trips arbitrary bytes', () => {
    const bytes = Array.from({ length: 38 }, (_, i) => (i * 37 + 11) & 0xff)
    expect(sjcl.codec.base58.decode(sjcl.codec.base58.encode(bytes))).toEqual(bytes)
  })

  it('decodes live AVTR addresses to head 0F E8 C7 60 and 28 bytes', () => {
    for (const a of ['AVTR3faWFpAUZN38S87ghtemyaoLNzfRRSJvfX', 'AVTR3RLchSsN7hAPsvDhxXXR52GrCwvjTaXyQZ']) {
      const d = sjcl.codec.base58.decode(a)
      expect(d.slice(0, 4)).toEqual([0x0f, 0xe8, 0xc7, 0x60])
      expect(d).toHaveLength(28)
      expect(sjcl.codec.base58.encode(d)).toBe(a)
    }
  })
})
