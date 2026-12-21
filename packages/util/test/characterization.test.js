// Characterization tests for the util source.
// The bigNumberToString test is kept first; the rest pins current behaviour, quirks included.
import { describe, it, expect } from 'vitest'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const BigNumber = require('bignumber.js')
const util = require('../lib')

describe('bigNumberToString', () => {
  it('original test: converts BigNumbers and numbers in an object, keeps strings', () => {
    const obj = {
      bigNumber: new BigNumber('1234567'),
      string: 'test',
      number: 123,
      stringNumber: '345543',
      array: [new BigNumber('222'), 3]
    }
    const newObj = util.bigNumberToString(obj)
    expect(newObj.bigNumber).toBe('1234567')
    expect(newObj.string).toBe('test')
    expect(newObj.number).toBe('123')
    expect(newObj.stringNumber).toBe('345543')
    expect(newObj.array[0]).toBe('222')
    expect(newObj.array[1]).toBe('3')
  })

  it('passes primitives and null through, stringifies plain numbers', () => {
    expect(util.bigNumberToString('123')).toBe('123')
    expect(util.bigNumberToString(null)).toBe(null)
    expect(util.bigNumberToString(undefined)).toBe(undefined)
    expect(util.bigNumberToString(true)).toBe(true)
    expect(util.bigNumberToString(42)).toBe('42')
  })

  it('formats a BigNumber in the given base (default 10)', () => {
    expect(util.bigNumberToString(new BigNumber(255))).toBe('255')
    expect(util.bigNumberToString(new BigNumber(255), 16)).toBe('ff')
    expect(util.bigNumberToString(new BigNumber(5), 2)).toBe('101')
  })

  it('recurses into nested objects and arrays', () => {
    const out = util.bigNumberToString({ a: { b: [new BigNumber(1), { c: new BigNumber(2) }] } })
    expect(out).toEqual({ a: { b: ['1', { c: '2' }] } })
  })

  it('quirk: objects are mutated in place, arrays are copied', () => {
    const obj = { n: 1 }
    expect(util.bigNumberToString(obj)).toBe(obj)
    expect(obj.n).toBe('1')
    const arr = [1]
    const res = util.bigNumberToString(arr)
    expect(res).not.toBe(arr)
    expect(arr).toEqual([1])
  })

  it('quirk: non-BigNumber objects (e.g. Date) are walked as plain objects and returned as they are', () => {
    const d = new Date(0)
    expect(util.bigNumberToString(d)).toBe(d)
  })
})

describe('hexToByteArray', () => {
  it('decodes an even-length hex string to an array of byte values', () => {
    expect(util.hexToByteArray('')).toEqual([])
    expect(util.hexToByteArray('00ff10')).toEqual([0, 255, 16])
    expect(util.hexToByteArray('0A1b')).toEqual([10, 27])
  })

  it('returns null for an odd-length string', () => {
    expect(util.hexToByteArray('abc')).toBeNull()
  })

  it('quirk: non-hex characters are not rejected (NaN entries, or a partial parse)', () => {
    expect(util.hexToByteArray('zz')).toEqual([NaN])
    expect(util.hexToByteArray('1z')).toEqual([1])
  })

  it('quirk: a non-string argument throws a TypeError from .length/.substr', () => {
    expect(() => util.hexToByteArray(undefined)).toThrow(TypeError)
    expect(() => util.hexToByteArray(null)).toThrow(TypeError)
  })
})

describe('module shape', () => {
  it('exports exactly bigNumberToString and hexToByteArray', () => {
    expect(Object.keys(util).sort()).toEqual(['bigNumberToString', 'hexToByteArray'])
  })
})
