// Guard: shipped code gets randomness from the platform's secure generator only.
import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
// sjcl.js is pinned by SHA-256 (packages/sjcl/test/as-is.test.js) and is not used for key generation.
const EXEMPT = 'packages/sjcl/sjcl.js'
// sjcl.random is used here for the keystore salt and IV only.
const SJCL_RANDOM_USERS = ['packages/account/lib/vendor/crypto.js']
const NACL_COPIES = ['packages/account/lib/vendor/nacl.js', 'packages/signer/lib/vendor/nacl.js']

const read = (file) => readFileSync(path.join(root, file), 'utf8')

function jsFiles (rel) {
  const abs = path.join(root, rel)
  if (!existsSync(abs)) return []
  if (statSync(abs).isDirectory()) return readdirSync(abs).flatMap((name) => jsFiles(`${rel}/${name}`))
  return /\.[cm]?js$/.test(rel) ? [rel] : []
}

// lib/, src/ and everything listed in each package's "files".
const shipped = [...new Set(readdirSync(path.join(root, 'packages')).flatMap((dir) => {
  const pkg = JSON.parse(read(`packages/${dir}/package.json`))
  return ['lib', 'src', ...(pkg.files || [])].flatMap((entry) => jsFiles(`packages/${dir}/${entry}`))
}))]

describe('secure randomness guard', () => {
  it('scans the shipped sources', () => {
    expect(shipped).toEqual(expect.arrayContaining([
      ...NACL_COPIES, ...SJCL_RANDOM_USERS, EXEMPT,
      'packages/account/lib/index.js', 'packages/web/src/index.js'
    ]))
  })

  it('no shipped JS file uses Math.random', () => {
    const offenders = shipped.filter((f) => f !== EXEMPT && /Math\s*(\.\s*random|\[\s*['"`]random)/.test(read(f)))
    expect(offenders).toEqual([])
  })

  it('sjcl.random is used only for the keystore salt and IV', () => {
    const users = shipped.filter((f) => !f.startsWith('packages/sjcl/') && /sjcl\s*\.\s*random/.test(read(f)))
    expect(users).toEqual(SJCL_RANDOM_USERS)
  })

  it('both vendored nacl.js copies are byte-identical', () => {
    const [a, b] = NACL_COPIES.map((f) => readFileSync(path.join(root, f)))
    expect(a.equals(b)).toBe(true)
  })
})
