// Characterization tests for the unit source.
// Four earlier tests are kept, but three of them were STALE against the code (they expected
// 10^8 scaling and a wrong unitWithDecimals value, and fail with the shipped lib). They are pinned here with the
// values the code really produces; the original expectations are quoted in comments.
import { describe, it, expect } from 'vitest'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const unit = require('../lib')

describe('gasToUGas', () => {
  it('original (stale: expected "12300000000"): multiplies by 10^6', () => {
    expect(unit.gasToUGas('123')).toBe('123000000')
    expect(unit.gasToUGas('0')).toBe('0')
    expect(() => unit.gasToUGas('-1')).toThrow('invalid gas value')
  })

  it('accepts up to 6 decimals', () => {
    expect(unit.gasToUGas('1.5')).toBe('1500000')
    expect(unit.gasToUGas('0.000001')).toBe('1')
    expect(() => unit.gasToUGas('0.0000001')).toThrow('invalid gas value')
  })

  it('rejects non-strings, empty and malformed values', () => {
    for (const bad of [1, null, undefined, '', 'abc', '01', '1.', '.5', '1e3', ' 1']) {
      expect(() => unit.gasToUGas(bad)).toThrow('invalid gas value')
    }
  })

  it('rejects values above Long.MAX_VALUE / 10^6', () => {
    expect(unit.gasToUGas('9223372036854')).toBe('9223372036854000000')
    expect(() => unit.gasToUGas('9223372036855')).toThrow('invalid gas value')
  })
})

describe('uGasToGas', () => {
  it('original (stale: expected "0.00000123"): divides by 10^6', () => {
    expect(unit.uGasToGas('123')).toBe('0.000123')
    expect(unit.uGasToGas('0')).toBe('0')
    for (const bad of ['-1', '1.0', '1.2']) expect(() => unit.uGasToGas(bad)).toThrow('invalid uGas value')
  })

  it('converts a whole gas amount back', () => {
    expect(unit.uGasToGas('123000000')).toBe('123')
    expect(unit.uGasToGas('9223372036854775807')).toBe('9223372036854.775807')
  })

  it('rejects non-strings, leading zeros and values above Long.MAX_VALUE', () => {
    for (const bad of [1, null, undefined, '', '007']) expect(() => unit.uGasToGas(bad)).toThrow('invalid uGas value')
    expect(() => unit.uGasToGas('9223372036854775808')).toThrow('invalid uGas value')
  })
})

describe('unitWithDecimals', () => {
  it('original (stale: expected "100002"): scales by 10^decimals', () => {
    expect(unit.unitWithDecimals(100.002, 5)).toBe('10000200')
  })

  it('accepts numbers and strings', () => {
    expect(unit.unitWithDecimals(1, 6)).toBe('1000000')
    expect(unit.unitWithDecimals(0, 3)).toBe('0')
  })

  it('returns false above Long.MAX_VALUE or below zero', () => {
    expect(unit.unitWithDecimals('9223372036854775807', 1)).toBe(false)
    expect(unit.unitWithDecimals(-1, 2)).toBe(false)
  })

  it('quirk: returns false (not the scaled value) when the string amount looks like a valid gas value', () => {
    // _isAvailableGas('100') is true, so a plain numeric string within range bails out
    expect(unit.unitWithDecimals('100', 5)).toBe(false)
    expect(unit.unitWithDecimals('1.5', 2)).toBe(false)
    expect(unit.unitWithDecimals(100, 5)).toBe('10000000')
  })

  it('quirk: non-numeric input does not throw but yields "NaN" or false', () => {
    expect(unit.unitWithDecimals('abc', 2)).toBe(false)
  })
})

describe('unitUnWithDecimals', () => {
  it('original: divides by 10^decimals', () => {
    expect(unit.unitUnWithDecimals(123000399, 4)).toBe('12300.0399')
  })

  it('quirk: same string guard as unitWithDecimals returns false for gas-shaped strings', () => {
    expect(unit.unitUnWithDecimals('123', 2)).toBe(false)
    expect(unit.unitUnWithDecimals(123, 2)).toBe('1.23')
  })

  it('quirk: invalid amounts give the string "NaN" instead of throwing', () => {
    expect(unit.unitUnWithDecimals('abc', 2)).toBe('NaN')
  })
})

describe('module shape', () => {
  it('exports four functions', () => {
    expect(Object.keys(unit).sort()).toEqual(['gasToUGas', 'uGasToGas', 'unitUnWithDecimals', 'unitWithDecimals'])
  })
})
