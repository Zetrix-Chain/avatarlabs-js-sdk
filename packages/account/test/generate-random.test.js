// generate() must take its randomness from the platform's secure generator, not from Math.random or Date.
import { describe, it, expect, vi, afterEach } from 'vitest'
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const account = createRequire(import.meta.url)('../lib')
const CHILD = fileURLToPath(new URL('./fixtures/determinism-child.js', import.meta.url))

function generateInChildProcess () {
  const res = spawnSync(process.execPath, [CHILD], { encoding: 'utf8' })
  expect(res.status, res.stderr).toBe(0)
  return JSON.parse(res.stdout).privateKey
}

afterEach(() => vi.restoreAllMocks())

describe('generate() randomness', () => {
  it('returns different, valid keys while Math.random returns a constant', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    const keys = Array.from({ length: 5 }, () => account.generate())

    expect(new Set(keys.map((k) => k.privateKey)).size).toBe(keys.length)
    for (const k of keys) {
      expect(Object.keys(k).sort()).toEqual(['address', 'privateKey', 'publicKey'])
      expect(account.isPrivateKey(k.privateKey)).toBe(true)
      expect(account.isPublicKey(k.publicKey)).toBe(true)
      expect(account.isAddress(k.address)).toBe(true)
      expect(account.privateToAccount(k.privateKey)).toEqual(k)
    }
  })

  it('two processes with identical Math.random and Date state produce different private keys', () => {
    expect(generateInChildProcess()).not.toBe(generateInChildProcess())
  })
})
