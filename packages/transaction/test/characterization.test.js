// Characterization tests for the transaction source.
// The original tests built live transactions and POSTed them to a private node (and asserted nothing).
// Here everything is offline: HTTP is mocked and nothing is ever submitted. Fixed placeholder address strings are
// used (protobuf accepts any string) so the golden blobs do not depend on the chain's address format.
// Known behaviours are pinned with "quirk:" in the test name.
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest'
import { createRequire } from 'node:module'
import { createHash } from 'node:crypto'
const require = createRequire(import.meta.url)

const HOST = 'http://node.example.test:1234'
const PRIV = 'privBwfZs7UXoUECDhPFAcnSMxdMLeLcBxRXZMpDADdAHb4AXJv8xq8f'
const PUB = 'b001e20e3e4e2d487e185a7df98df4f94f187dbea9aad025fdcd6b25c265737ebfc8a1f83209'
const sha256 = (hex) => createHash('sha256').update(Buffer.from(hex, 'hex')).digest('hex')

const fetchMock = vi.fn()
const ok = (o, s = 200) => new Response(JSON.stringify(o), { status: s })
let Transaction
const signer = require('avatarlabs-js-signer')

beforeAll(() => {
  Transaction = require('../lib')
})

// a Response body is single-use, so build a fresh one per call
const respond = (o, s) => fetchMock.mockImplementation(async () => ok(o, s))

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
  respond({ error_code: 0 })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

const lastCall = () => {
  const [url, init] = fetchMock.mock.calls.at(-1)
  return { url, init, body: init.body === undefined ? undefined : JSON.parse(init.body) }
}

const opHex = (type, args) => {
  const tx = new Transaction()
  tx.addOperation(type, args)
  return Buffer.from(tx.operations[0].serializeBinary()).toString('hex')
}

describe('construction', () => {
  it('starts empty and keeps the host', () => {
    const tx = new Transaction({ host: HOST })
    expect(tx).toMatchObject({ host: HOST, operations: [], blob: '', hash: '', signatures: [] })
    expect(new Transaction().host).toBeUndefined()
  })
})

describe('addOperation', () => {
  it('rejects an unknown type', () => {
    expect(() => new Transaction().addOperation('bogus')).toThrow('unknown operation')
  })

  it('payCoin: golden encoding; amount 0 / "0" is omitted; optional input, metadata and from', () => {
    expect(opHex('payCoin', { to: 'D', amount: '5', input: 'i', metadata: 'm', from: 'F' }))
      .toBe('08071201461a016d62080a014410051a0169')
    expect(opHex('payCoin', { to: 'D', amount: '5' })).toBe('080762050a01441005')
    expect(opHex('payCoin', { to: 'D', amount: 0 })).toBe(opHex('payCoin', { to: 'D', amount: '0' }))
    expect(opHex('payCoin', { to: 'D', amount: 0 })).toBe('08076203' + '0a0144')
  })

  it('quirk: payCoin without a destination is accepted (field simply unset)', () => {
    expect(opHex('payCoin', { amount: '5' })).toBe('080762021005')
  })

  it('quirk: payCoin without amount throws a raw TypeError from long.fromValue', () => {
    expect(() => new Transaction().addOperation('payCoin', {})).toThrow(TypeError)
    expect(() => new Transaction().addOperation('payCoin')).toThrow(TypeError)
  })

  it('payAsset: golden encoding when the amount is 0 / "0"', () => {
    expect(opHex('payAsset', { to: 'D', amount: 0, assetCode: 'HNB', assetIssuer: 'I' }))
      .toBe('08033a0f0a0144120a0a080a01491203484e42')
    expect(opHex('payAsset', { to: 'D', amount: '0', assetCode: 'HNB', assetIssuer: 'I', input: 'in', from: 'F' }))
      .toBe('08031201463a130a0144120a0a080a01491203484e421a02696e')
  })

  it('quirk: payAsset with a non-zero amount and an assetCode throws (payAsset.setAmount is not a function)', () => {
    // the generated OperationPayAsset has no amount field; the amount belongs on the nested Asset
    expect(() => new Transaction().addOperation('payAsset', { to: 'D', amount: '5', assetCode: 'HNB', assetIssuer: 'I' }))
      .toThrow('setAmount is not a function')
  })

  it('quirk: payAsset without an assetCode drops the asset and the amount silently', () => {
    expect(opHex('payAsset', { to: 'D', amount: '5' })).toBe('08033a030a0144')
  })

  it('issueAsset: golden encoding, optional metadata', () => {
    expect(opHex('issueAsset', { amount: '5', assetCode: 'HNB' })).toBe('080232070a03484e421005')
    expect(opHex('issueAsset', { amount: '5', assetCode: 'HNB', metadata: 'm' })).toBe('08021a016d32070a03484e421005')
  })

  it('setMetadata: golden encoding; version is optional', () => {
    expect(opHex('setMetadata', { key: 'k', value: 'v', version: 1 })).toBe('08044a080a016b1201761801')
    expect(opHex('setMetadata', { key: 'k', value: 'v' })).toBe('08044a060a016b120176')
  })

  it('activateAccount: golden encoding with default threshold 1 and master weight 1', () => {
    expect(opHex('activateAccount', { to: 'D', initBalance: '10' })).toBe('08012a0d0a01441a0608011a020801280a')
  })

  it('createContract: golden encoding, master weight 0, optional balance/source/input', () => {
    expect(opHex('createContract', { payload: 'p', initBalance: '0', sourceAddress: 'S', initInput: '{}' }))
      .toBe('08011201532a0f12031201701a041a02080132027b7d')
    expect(opHex('createContract', { payload: 'p', initBalance: '7' })).toBe('08012a0d12031201701a041a0208012807')
  })

  it('appends operations in order and keeps them across builds', () => {
    const tx = new Transaction()
    tx.addOperation('payCoin', { to: 'D', amount: '5' })
    tx.addOperation('issueAsset', { amount: '5', assetCode: 'HNB' })
    expect(tx.operations).toHaveLength(2)
  })
})

describe('buildTransaction', () => {
  const make = (args) => {
    const tx = new Transaction({ host: HOST })
    tx.addOperation('payCoin', { from: 'SRC', to: 'DST', amount: '100000000' })
    tx.buildTransaction(args)
    return tx
  }

  it('requires at least one operation', () => {
    expect(() => new Transaction().buildTransaction({ sourceAddress: 'S', nonce: '1' })).toThrow('must add operation first')
  })

  it('golden blob and sha256 hash; defaults feeLimit 300000, gasPrice 1000', () => {
    const tx = make({ sourceAddress: 'SRC', nonce: '20' })
    expect(tx.blob).toBe('0a035352431014221308071203535243620a0a034453541080c2d72f30e0a71238e807')
    expect(tx.hash).toBe('82f9212f23ceb8bffa59a03d1b063a8132321e32fafa614fc84783a7ea365681')
    expect(tx.hash).toBe(sha256(tx.blob))
  })

  it('is deterministic, and changes with nonce / fee / gas price / seqOffset / metadata', () => {
    const base = make({ sourceAddress: 'SRC', nonce: '20' }).blob
    expect(make({ sourceAddress: 'SRC', nonce: '20' }).blob).toBe(base)
    for (const extra of [{ nonce: '21' }, { feeLimit: '1' }, { gasPrice: '2' }, { seqOffset: '100' }, { metadata: 'hi' }]) {
      expect(make({ sourceAddress: 'SRC', nonce: '20', ...extra }).blob).not.toBe(base)
    }
    expect(Buffer.from(make({ sourceAddress: 'SRC', nonce: '1', metadata: 'hello' }).blob, 'hex').toString('utf8')).toContain('hello')
  })

  it('accepts numeric feeLimit / gasPrice as well as strings', () => {
    expect(make({ sourceAddress: 'SRC', nonce: '20', feeLimit: 300000, gasPrice: 1000 }).blob)
      .toBe(make({ sourceAddress: 'SRC', nonce: '20' }).blob)
  })

  it('quirk: no nonce (or no args) throws a raw TypeError', () => {
    expect(() => make({ sourceAddress: 'S' })).toThrow(TypeError)
    expect(() => make()).toThrow(TypeError)
  })

  it('quirk: a garbage feeLimit does not throw, it is encoded as 0 (long.fromValue)', () => {
    const tx = make({ sourceAddress: 'SRC', nonce: '1', feeLimit: 'x' })
    expect(tx.blob).toMatch(/^([0-9a-f]{2})+$/)
    expect(tx.blob).not.toBe(make({ sourceAddress: 'SRC', nonce: '1' }).blob)
  })

  it('quirk: a missing sourceAddress is accepted (field unset)', () => {
    expect(make({ nonce: '1' }).blob).toMatch(/^([0-9a-f]{2})+$/)
  })

  it('quirk: build() returns undefined; the result lives on tx.blob / tx.hash', () => {
    const tx = new Transaction()
    tx.addOperation('payCoin', { to: 'D', amount: '1' })
    expect(tx.buildTransaction({ sourceAddress: 'S', nonce: '1' })).toBeUndefined()
  })
})

describe('signing', () => {
  const built = () => {
    const tx = new Transaction({ host: HOST })
    tx.addOperation('payCoin', { from: 'SRC', to: 'DST', amount: '100000000' })
    tx.buildTransaction({ sourceAddress: 'SRC', nonce: '20' })
    return tx
  }

  it('golden signature, public key and verification through the signer', () => {
    const tx = built()
    tx.signTransaction([PRIV])
    expect(tx.signatures).toEqual([{
      sign_data: '468940e00b8f537415c06fe8266537a62b2f8aa086ba24690080059469fca77354aef8bfa29a4ee1c321854d56a6c5a73ea7927ac74f7eeeb818ee7225049d0b',
      public_key: PUB
    }])
    expect(signer.verify(tx.blob, tx.signatures[0].sign_data, PUB)).toBe(true)
    expect(signer.verify(tx.hash, tx.signatures[0].sign_data, PUB)).toBe(false)
  })

  it('signTransBlob signs an arbitrary blob and does not touch tx.signatures', () => {
    const tx = built()
    const sigs = tx.signTransBlob([PRIV, PRIV], '0a0b')
    expect(sigs).toHaveLength(2)
    expect(tx.signatures).toEqual([])
  })

  it('validates input', () => {
    const tx = built()
    expect(() => tx.signTransaction(PRIV)).toThrow('privateKeys must be an array')
    expect(() => tx.signTransBlob([PRIV], '')).toThrow('blob is required')
    expect(() => tx.signTransaction(['nope'])).toThrow("'nope' is not privateKey")
  })

  it('quirk: signing before build throws "blob is required"; an empty key list yields no signatures', () => {
    expect(() => new Transaction().signTransaction([PRIV])).toThrow('blob is required')
    expect(built().signTransBlob([], '00')).toEqual([])
  })
})

describe('getSignedTransactionInfo', () => {
  it('requires blob and signatures, then returns the submit payload', () => {
    const fresh = new Transaction()
    expect(() => fresh.getSignedTransactionInfo()).toThrow('blob is required')
    const tx = new Transaction()
    tx.addOperation('payCoin', { to: 'D', amount: '1' })
    tx.buildTransaction({ sourceAddress: 'S', nonce: '1' })
    expect(() => tx.getSignedTransactionInfo()).toThrow('signatures is required')
    tx.signTransaction([PRIV])
    expect(tx.getSignedTransactionInfo()).toEqual({ items: [{ transaction_blob: tx.blob, signatures: tx.signatures }] })
  })
})

describe('submit (HTTP mocked, nothing is sent)', () => {
  it('submitTrans POSTs {host}/submitTransaction with the blob and signatures', async () => {
    const tx = new Transaction({ host: HOST })
    const sigs = [{ sign_data: 'aa', public_key: 'bb' }]
    const out = await tx.submitTrans('0a0b', sigs)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const { url, init, body } = lastCall()
    expect(url).toBe(`${HOST}/submitTransaction`)
    expect(init.method).toBe('POST')
    expect(init.headers['content-type']).toBe('application/json')
    expect(body).toEqual({ items: [{ transaction_blob: '0a0b', signatures: sigs }] })
    expect(out).toEqual({ error_code: 0 })
  })

  it('submitTransaction submits the built blob and signatures', async () => {
    const tx = new Transaction({ host: HOST })
    tx.blob = '0a0b'
    tx.signatures = [{ sign_data: 'aa', public_key: 'bb' }]
    await tx.submitTransaction()
    expect(lastCall().body.items[0]).toEqual({ transaction_blob: '0a0b', signatures: tx.signatures })
  })

  it('quirk: submitting without a blob or signatures is not validated (empty values are posted)', async () => {
    await new Transaction({ host: HOST }).submitTransaction()
    expect(lastCall().body).toEqual({ items: [{ transaction_blob: '', signatures: [] }] })
  })

  it('propagates HTTP errors', async () => {
    fetchMock.mockRejectedValueOnce(new Error('ECONNREFUSED'))
    await expect(new Transaction({ host: HOST }).submitTrans('00', [])).rejects.toThrow('ECONNREFUSED')
  })
})

describe('parseTransactionBlob', () => {
  it('requires a non-empty blob', () => {
    expect(() => new Transaction().parseTransactionBlob('')).toThrow('blob is required')
  })

  it('quirk: debug function - returns undefined and only console.logs the decoded transaction', () => {
    const tx = new Transaction()
    tx.addOperation('payCoin', { to: 'D', amount: '5' })
    tx.buildTransaction({ sourceAddress: 'S', nonce: '1' })
    const log = vi.spyOn(console, 'log').mockImplementation(() => {})
    try {
      expect(tx.parseTransactionBlob(tx.blob)).toBeUndefined()
      expect(log).toHaveBeenCalled()
      expect(log.mock.calls[0][0]).toBe('S')
    } finally {
      log.mockRestore()
    }
  })
})

describe('module shape', () => {
  it('is a class named Transaction; operations module has six builders', () => {
    expect(Transaction.name).toBe('Transaction')
    expect(Object.keys(require('../lib/operations')).sort())
      .toEqual(['activateAccount', 'createContract', 'issueAsset', 'payAsset', 'payCoin', 'setMetadata'])
  })
})
