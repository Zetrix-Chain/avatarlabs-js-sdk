// Runs the unmodified upstream SJCL test-suite (test/run_tests_node.js) against the
// SHIPPED sjcl.js, one module group at a time. Only modules that are present in the
// shipped build are covered; bn/ecc/ecdsa/ecdh/sha1/sha512/ripemd160/srp/cbc/ctr/z85/
// hkdf are NOT in the shipped build and are intentionally excluded.
import { describe, it, expect } from 'vitest'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const GROUPS = {
  aes: ['aes_vectors.js', 'aes_test.js'],
  bitArray: ['bitArray_vectors.js', 'bitArray_test.js'],
  ccm: ['ccm_vectors.js', 'ccm_test.js'],
  ocb2: ['ocb2_vectors.js', 'ocb2_test.js'],
  gcm: ['gcm_vectors.js', 'gcm_test.js'],
  hmac: ['hmac_vectors.js', 'hmac_test.js'],
  pbkdf2: ['pbkdf2_test.js'],
  scrypt: ['scrypt_vectors.js', 'scrypt_test.js'],
  sha256: ['sha256_vectors.js', 'sha256_test.js'],
  'sha256 long messages': ['sha256_vectors_long_messages.js', 'sha256_test_long_messages.js'],
  'sha256 huge messages': ['sha256_huge_test_messages.js', 'sha256_huge_test.js'],
  'sha256 brute force': ['sha256_test_brute_force.js'],
  json: ['json_test.js']
}

function runGroup (files) {
  const args = [
    'test/run_tests_node.js',
    'sjcl.js',
    'browserTest/nodeUtil.js',
    'test/test.js',
    ...files.map((f) => 'test/' + f)
  ]
  const res = spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  const out = (res.stdout || '') + (res.stderr || '')
  return {
    status: res.status,
    out,
    passed: (out.match(/^\s+\+ /gm) || []).length,
    failed: (out.match(/^\s+- |\*\*\* FAIL/gm) || []).length,
    unimplemented: (out.match(/^\s+\? /gm) || []).length
  }
}

describe('upstream SJCL suite against shipped sjcl.js', () => {
  for (const [name, files] of Object.entries(GROUPS)) {
    it(name, () => {
      const r = runGroup(files)
      expect(r.status, r.out.slice(-2000)).toBe(0)
      expect(r.failed).toBe(0)
      expect(r.unimplemented, 'module missing from shipped build?').toBe(0)
      expect(r.passed).toBeGreaterThan(0)
    })
  }
})
