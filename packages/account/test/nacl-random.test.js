// Random source of the vendored nacl (lib/vendor/nacl.js).
import { describe, it, expect, vi, afterEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const nacl = createRequire(import.meta.url)('../lib/vendor/nacl')
const SOURCE = readFileSync(fileURLToPath(new URL('../lib/vendor/nacl.js', import.meta.url)), 'utf8')

// Evaluate a fresh copy with the given `require` and `self`, in this realm so Uint8Array checks hold.
function load (requireFn, self) {
  const module = { exports: {} }
  new Function('module', 'require', 'self', SOURCE)(module, requireFn, self) // eslint-disable-line no-new-func
  return module.exports
}

afterEach(() => vi.restoreAllMocks())

describe('nacl.randomBytes', () => {
  it('populates all 32 positions', () => {
    const seen = new Array(32).fill(false)
    for (let draw = 0; draw < 200; draw++) {
      nacl.randomBytes(32).forEach((b, i) => { if (b !== 0) seen[i] = true })
    }
    expect(seen).toEqual(new Array(32).fill(true))
  })

  it('returns different values while Math.random returns a constant', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    expect(Array.from(nacl.randomBytes(32))).not.toEqual(Array.from(nacl.randomBytes(32)))
  })
})

describe('nacl random source selection', () => {
  it('uses randomBytes from require("crypto") when there is no self', () => {
    const randomBytes = vi.fn((n) => Buffer.alloc(n, 7))
    const requireFn = vi.fn(() => ({ randomBytes }))
    const out = load(requireFn, undefined).randomBytes(32)

    expect(requireFn).toHaveBeenCalledWith('crypto')
    expect(randomBytes).toHaveBeenCalledWith(32)
    expect(Array.from(out)).toEqual(new Array(32).fill(7))
  })

  it('prefers self.crypto.getRandomValues and leaves Node crypto alone', () => {
    const getRandomValues = vi.fn((v) => v.fill(9))
    const requireFn = vi.fn(() => { throw new Error('require must not be called') })
    const out = load(requireFn, { crypto: { getRandomValues } }).randomBytes(32)

    expect(getRandomValues).toHaveBeenCalled()
    expect(requireFn).not.toHaveBeenCalled()
    expect(Array.from(out)).toEqual(new Array(32).fill(9))
  })

  const unavailable = {
    'require("crypto") returns an empty object': () => ({}),
    'require("crypto") throws': () => { throw new Error('Cannot find module') }
  }
  describe.each(Object.entries(unavailable))('without self, when %s', (_, requireFn) => {
    it('throws "no PRNG" for randomBytes and keyPair', () => {
      const isolated = load(requireFn, undefined)
      expect(() => isolated.randomBytes(32)).toThrow('no PRNG')
      expect(() => isolated.sign.keyPair()).toThrow('no PRNG')
    })

    it('still loads and derives a key pair from a seed', () => {
      const kp = load(requireFn, undefined).sign.keyPair.fromSeed(new Uint8Array(32))
      expect(kp.publicKey).toHaveLength(32)
      expect(kp.secretKey).toHaveLength(64)
    })
  })
})
