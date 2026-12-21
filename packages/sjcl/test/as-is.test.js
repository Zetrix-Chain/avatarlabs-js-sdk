// sjcl.js is a pre-built bundle and must stay byte-identical (pinned by size and SHA-256 below).
// Rebuilding with `make` from core/ would change the base58 alphabet and break addresses.
import { it, expect } from 'vitest'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

it('sjcl.js is byte-identical to the pinned build', () => {
  const buf = readFileSync(fileURLToPath(new URL('../sjcl.js', import.meta.url)))
  expect(buf.length).toBe(28833)
  expect(createHash('sha256').update(buf).digest('hex'))
    .toBe('6c7d62140e2d0792a342a4264b4d3833ee90e938d54a5f9764f879009541b4d9')
})
