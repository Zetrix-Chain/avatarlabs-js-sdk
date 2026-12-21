// avatarlabs-js-transaction: offline build / sign of a transaction with Avatar keys.
// No network: submitTransaction is never called.
import { describe, it, expect } from 'vitest'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const account = require('avatarlabs-js-account')
const signer = require('avatarlabs-js-signer')
const AvatarWeb = require('../src')

const HOST = 'https://test-node.avatarlabs.si'
const src = account.generate()
const dest = account.generate()

function build (opts = {}) {
  const tx = new AvatarWeb({ host: HOST }).AVTRTransaction
  tx.addOperation('payCoin', { to: dest.address, amount: '1000000' })
  tx.buildTransaction({ sourceAddress: src.address, nonce: '1', ...opts })
  return tx
}

describe('AVTRTransaction (offline)', () => {
  it('starts empty and keeps the host', () => {
    const tx = new AvatarWeb({ host: HOST }).AVTRTransaction
    expect(tx.host).toBe(HOST)
    expect(tx.operations).toEqual([])
    expect(tx.blob).toBe('')
  })

  it('refuses to build without operations', () => {
    const tx = new AvatarWeb({ host: HOST }).AVTRTransaction
    expect(() => tx.buildTransaction({ sourceAddress: src.address, nonce: '1' })).toThrow('must add operation first')
  })

  it('rejects an unknown operation type', () => {
    const tx = new AvatarWeb({ host: HOST }).AVTRTransaction
    expect(() => tx.addOperation('bogus')).toThrow('unknown operation')
  })

  it('builds a hex blob and its sha256 hash, embedding the AVTR addresses', () => {
    const tx = build()
    expect(tx.blob).toMatch(/^([0-9a-f]{2})+$/)
    expect(tx.hash).toMatch(/^[0-9a-f]{64}$/)
    const text = Buffer.from(tx.blob, 'hex').toString('latin1')
    expect(text).toContain(src.address)
    expect(text).toContain(dest.address)
  })

  it('is deterministic for identical input, and changes with the nonce', () => {
    expect(build().blob).toBe(build().blob)
    expect(build({ nonce: '2' }).blob).not.toBe(build().blob)
  })

  it('accepts optional feeLimit, gasPrice, seqOffset and metadata', () => {
    const tx = build({ feeLimit: '500000', gasPrice: '2000', seqOffset: '100', metadata: 'hello' })
    expect(tx.blob.length).toBeGreaterThan(build().blob.length)
    expect(Buffer.from(tx.blob, 'hex').toString('utf8')).toContain('hello')
  })

  it('signs the blob with an Avatar key and the signer verifies it', () => {
    const tx = build()
    tx.signTransaction([src.privateKey])
    expect(tx.signatures).toHaveLength(1)
    const [s] = tx.signatures
    expect(s.public_key).toBe(src.publicKey)
    expect(s.sign_data).toMatch(/^[0-9a-f]{128}$/)
    expect(signer.verify(tx.blob, s.sign_data, s.public_key)).toBe(true)
    expect(signer.verify(tx.hash, s.sign_data, s.public_key)).toBe(false)
    expect(signer.verify(tx.blob, s.sign_data, dest.publicKey)).toBe(false)
  })

  it('supports multiple signers', () => {
    const tx = build()
    tx.signTransaction([src.privateKey, dest.privateKey])
    expect(tx.signatures.map(s => s.public_key)).toEqual([src.publicKey, dest.publicKey])
    for (const s of tx.signatures) expect(signer.verify(tx.blob, s.sign_data, s.public_key)).toBe(true)
  })

  it('validates signing input', () => {
    const tx = build()
    expect(() => tx.signTransaction(src.privateKey)).toThrow('privateKeys must be an array')
    expect(() => tx.signTransaction(['nope'])).toThrow('is not privateKey')
    expect(() => tx.signTransBlob([src.privateKey], '')).toThrow('blob is required')
  })

  it('getSignedTransactionInfo returns the submit payload (no network)', () => {
    const tx = build()
    expect(() => tx.getSignedTransactionInfo()).toThrow('signatures is required')
    tx.signTransaction([src.privateKey])
    expect(tx.getSignedTransactionInfo()).toEqual({
      items: [{ transaction_blob: tx.blob, signatures: tx.signatures }]
    })
  })

  it('getSignedTransactionInfo requires a blob', () => {
    const tx = new AvatarWeb({ host: HOST }).AVTRTransaction
    expect(() => tx.getSignedTransactionInfo()).toThrow('blob is required')
  })
})
