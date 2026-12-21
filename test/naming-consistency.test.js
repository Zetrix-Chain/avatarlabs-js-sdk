// Legacy-name check: every file that `npm pack` would publish must be free of
// legacy-name references (see FORBIDDEN below), except NOTICE and README* files.
// No legacy-named dependency is allowed, anywhere (also not nested in the installed production tree).
import { describe, it, expect } from 'vitest'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const FORBIDDEN = /zetrix|ztx/i
const ALLOWED_DEPS = new Set() // intentionally EMPTY: no legacy-named dependency is allowed
const PACKAGES = [
  { dir: 'packages/sjcl', name: 'avatarlabs-sjcl' },
  { dir: 'packages/account', name: 'avatarlabs-js-account' },
  { dir: 'packages/util', name: 'avatarlabs-js-util' },
  { dir: 'packages/signer', name: 'avatarlabs-js-signer' },
  { dir: 'packages/transaction', name: 'avatarlabs-js-transaction' },
  { dir: 'packages/query', name: 'avatarlabs-js-query' },
  { dir: 'packages/unit', name: 'avatarlabs-js-unit' },
  { dir: 'packages/plugin-wallet', name: 'avatarlabs-js-plugin-wallet' },
  { dir: 'packages/web', name: 'avatarlabs-js-web' }
]

function packFiles (dir) {
  const res = spawnSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], {
    cwd: path.join(root, dir), encoding: 'utf8', shell: true
  })
  expect(res.status, res.stderr).toBe(0)
  const json = JSON.parse(res.stdout)
  return json[0].files.map((f) => f.path)
}

function contentToScan (dir, file) {
  const text = readFileSync(path.join(root, dir, file), 'utf8')
  if (file !== 'package.json') {
    return [...ALLOWED_DEPS].reduce((acc, dep) => acc.split(`require('${dep}')`).join('').split(`require("${dep}")`).join(''), text)
  }
  const pkg = JSON.parse(text)
  // Repository metadata holds the public GitHub organization URLs; they are not scanned.
  for (const key of ['homepage', 'bugs', 'repository']) delete pkg[key]
  for (const key of ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']) {
    for (const dep of Object.keys(pkg[key] || {})) {
      if (ALLOWED_DEPS.has(dep)) delete pkg[key][dep]
    }
  }
  return JSON.stringify(pkg, null, 2)
}

describe.each(PACKAGES)('$name pack contents', ({ dir, name }) => {
  const files = packFiles(dir)

  it('is named and versioned as expected', () => {
    const pkg = JSON.parse(readFileSync(path.join(root, dir, 'package.json'), 'utf8'))
    expect(pkg.name).toBe(name)
    expect(pkg.version).toBe('0.0.1')
  })

  it('ships a README', () => {
    expect(files).toContain('README.md')
  })

  it('has no legacy-name references in file names', () => {
    expect(files.filter((f) => FORBIDDEN.test(f))).toEqual([])
  })

  it('has no legacy-name references in file contents (outside NOTICE/README)', () => {
    const offenders = []
    for (const file of files) {
      if (/^(NOTICE|README)/i.test(file)) continue
      const lines = contentToScan(dir, file).split('\n')
      lines.forEach((line, i) => {
        if (FORBIDDEN.test(line)) offenders.push(`${file}:${i + 1}: ${line.trim().slice(0, 100)}`)
      })
    }
    expect(offenders).toEqual([])
  })
})

const readPkg = (dir) => JSON.parse(readFileSync(path.join(root, dir, 'package.json'), 'utf8'))
const legacyNames = (obj) => Object.keys(obj || {}).filter((d) => FORBIDDEN.test(d))

describe('dependency graph', () => {
  it('no workspace declares a legacy-named dependency of any kind', () => {
    for (const { dir } of PACKAGES) {
      const pkg = readPkg(dir)
      for (const key of ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']) {
        expect(legacyNames(pkg[key]), `${dir} ${key}`).toEqual([])
      }
    }
  })

  const INTERNAL = {
    'packages/account': ['avatarlabs-sjcl'],
    'packages/signer': ['avatarlabs-js-account', 'avatarlabs-sjcl'],
    'packages/transaction': ['avatarlabs-js-account', 'avatarlabs-js-signer', 'avatarlabs-js-util'],
    'packages/web': [
      'avatarlabs-js-account', 'avatarlabs-js-plugin-wallet', 'avatarlabs-js-query',
      'avatarlabs-js-signer', 'avatarlabs-js-transaction', 'avatarlabs-js-unit'
    ]
  }
  for (const [dir, deps] of Object.entries(INTERNAL)) {
    it(`${dir} depends on its avatarlabs-* siblings at the exact workspace version`, () => {
      const pkg = readPkg(dir)
      for (const dep of deps) expect(pkg.dependencies[dep], `${dir} -> ${dep}`).toBe('0.0.1')
    })
  }

  it('the installed production tree (npm ls --all --omit=dev, nested copies included) has no legacy-named package', () => {
    const res = spawnSync('npm', ['ls', '--all', '--omit=dev', '--json'], { cwd: root, encoding: 'utf8', shell: true, maxBuffer: 64 * 1024 * 1024 })
    const tree = JSON.parse(res.stdout)
    const found = []
    const walk = (deps, trail) => {
      for (const [name, node] of Object.entries(deps || {})) {
        if (FORBIDDEN.test(name)) found.push([...trail, name].join(' > '))
        walk(node.dependencies, [...trail, name])
      }
    }
    walk(tree.dependencies, [])
    expect(found).toEqual([])
  })
})
