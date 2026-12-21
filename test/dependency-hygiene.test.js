// Dependency hygiene guard for the workspaces.
import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const pkgs = readdirSync(path.join(root, 'packages')).map((dir) => ({
  dir,
  json: JSON.parse(readFileSync(path.join(root, 'packages', dir, 'package.json'), 'utf8'))
}))
const declared = (p) => ({ ...p.json.dependencies, ...p.json.devDependencies, ...p.json.optionalDependencies, ...p.json.peerDependencies })

describe('dependency hygiene', () => {
  it('no workspace declares request, request-promise or sha256', () => {
    for (const p of pkgs) {
      for (const bad of ['request', 'request-promise', 'sha256']) {
        expect(declared(p), `${p.dir} declares ${bad}`).not.toHaveProperty(bad)
      }
    }
  })

  it('crypto-js is declared only by account, at ^4', () => {
    const users = pkgs.filter((p) => 'crypto-js' in declared(p)).map((p) => p.dir)
    expect(users).toEqual(['account'])
    expect(declared(pkgs.find((p) => p.dir === 'account'))['crypto-js']).toMatch(/^\^4\./)
  })

  it('query and transaction require Node >=18 (native fetch)', () => {
    for (const dir of ['query', 'transaction']) {
      expect(pkgs.find((p) => p.dir === dir).json.engines?.node, dir).toBe('>=18')
    }
  })
})
