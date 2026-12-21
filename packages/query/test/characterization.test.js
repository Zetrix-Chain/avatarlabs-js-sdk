// Characterization tests for the query source.
// The original test hit a live node on a private IP and asserted nothing; HTTP is mocked here, no real network.
// The lib does `require('request-promise')` (CJS), which vi.mock cannot intercept, so the require cache entry
// is replaced with a fake before the module under test loads.
import { describe, it, expect, beforeAll, beforeEach, afterAll, vi } from 'vitest'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)

const HOST = 'http://node.example.test:1234'
const rp = vi.fn()
const rpPath = require.resolve('request-promise')
const libPath = require.resolve('../lib')
let saved, Query, query

beforeAll(() => {
  saved = { rp: require.cache[rpPath], lib: require.cache[libPath] }
  require.cache[rpPath] = { id: rpPath, filename: rpPath, loaded: true, exports: rp }
  delete require.cache[libPath]
  Query = require('../lib')
  query = new Query({ host: HOST })
})

afterAll(() => {
  for (const [p, k] of [[rpPath, 'rp'], [libPath, 'lib']]) {
    if (saved[k]) require.cache[p] = saved[k]
    else delete require.cache[p]
  }
})

beforeEach(() => {
  rp.mockReset()
  rp.mockResolvedValue({ error_code: 0, result: {} })
})

const lastCall = () => rp.mock.calls.at(-1)[0]

describe('construction', () => {
  it('is the module export, a class named AvatarQuery ', () => {
    expect(typeof Query).toBe('function')
    expect(Query.name).toBe('AvatarQuery')
  })

  it('keeps options.host; options default to {} so host is undefined', () => {
    expect(query.host).toBe(HOST)
    expect(new Query().host).toBeUndefined()
  })

  it('quirk: other options (e.g. timeout, documented in an earlier README) are ignored', () => {
    expect(Object.keys(new Query({ host: HOST, timeout: 1000 }))).toEqual(['host'])
  })

  it('quirk: without a host, requests go to the literal URL "undefined/..."', async () => {
    await new Query().getAccountInfo('x')
    expect(lastCall().uri).toBe('undefined/getAccount?address=x')
  })
})

describe('GET queries', () => {
  it('getBlockInfo -> getLedger?seq=', async () => {
    await query.getBlockInfo(100)
    expect(lastCall()).toEqual({ method: 'GET', uri: `${HOST}/getLedger?seq=100`, json: true })
  })

  it('getAccountInfo -> getAccount?address=', async () => {
    const out = await query.getAccountInfo('ADDR')
    expect(lastCall()).toEqual({ method: 'GET', uri: `${HOST}/getAccount?address=ADDR`, json: true })
    expect(out).toEqual({ error_code: 0, result: {} })
  })

  it('getTransactionByHash / getLatestTxs -> getTransactionHistory', async () => {
    await query.getTransactionByHash('ab12')
    expect(lastCall().uri).toBe(`${HOST}/getTransactionHistory?hash=ab12`)
    await query.getLatestTxs(3)
    expect(lastCall().uri).toBe(`${HOST}/getTransactionHistory?limit=3`)
  })

  it('getModulesStatus -> getModulesStatus? (empty query string)', async () => {
    await query.getModulesStatus()
    expect(lastCall().uri).toBe(`${HOST}/getModulesStatus?`)
  })

  it('getTransactionFromBlob -> getTransactionFromBlob?blob=', async () => {
    await query.getTransactionFromBlob('0a0b')
    expect(lastCall().uri).toBe(`${HOST}/getTransactionFromBlob?blob=0a0b`)
  })

  it('quirk: getHello requests "/hello?undefined" (params argument missing)', async () => {
    await query.getHello()
    expect(lastCall().uri).toBe(`${HOST}/hello?undefined`)
  })

  it('quirk: parameters are interpolated without URL-encoding', async () => {
    await query.getAccountInfo('a&b=c d')
    expect(lastCall().uri).toBe(`${HOST}/getAccount?address=a&b=c d`)
  })
})

describe('POST queries', () => {
  it('callContract and multiQuery send the JSON body', async () => {
    const body = { contract_address: 'C', opt_type: 2, input: '{}' }
    await query.callContract(body)
    expect(lastCall()).toEqual({ method: 'POST', uri: `${HOST}/callContract`, body, json: true })
    await query.multiQuery(body)
    expect(lastCall()).toEqual({ method: 'POST', uri: `${HOST}/multiQuery`, body, json: true })
  })
})

describe('getNonceByAddress', () => {
  it('returns result.nonce when present', async () => {
    rp.mockResolvedValueOnce({ error_code: 0, result: { nonce: 9 } })
    expect(await query.getNonceByAddress('A')).toBe(9)
    expect(lastCall().uri).toBe(`${HOST}/getAccount?address=A`)
  })

  it('returns 0 when the nonce is missing, or for an unactivated account (error_code 4)', async () => {
    rp.mockResolvedValueOnce({ error_code: 0, result: {} })
    expect(await query.getNonceByAddress('A')).toBe(0)
    rp.mockResolvedValueOnce({ error_code: 4 })
    expect(await query.getNonceByAddress('A')).toBe(0)
  })

  it('quirk: a different error code without result throws a TypeError', async () => {
    rp.mockResolvedValueOnce({ error_code: 1 })
    await expect(query.getNonceByAddress('A')).rejects.toThrow(TypeError)
  })
})

describe('estimateTxFee', () => {
  it('posts to testTransaction and returns the first tx actual_fee', async () => {
    rp.mockResolvedValueOnce({ error_code: 0, result: { txs: [{ actual_fee: '12345' }] } })
    expect(await query.estimateTxFee({ items: [] })).toBe('12345')
    expect(lastCall()).toMatchObject({ method: 'POST', uri: `${HOST}/testTransaction` })
  })

  it('throws "Estimate the fee failed" on a non-zero error_code', async () => {
    rp.mockResolvedValueOnce({ error_code: 1 })
    await expect(query.estimateTxFee({})).rejects.toThrow('Estimate the fee failed')
  })
})

describe('error propagation and shape', () => {
  it('propagates HTTP errors', async () => {
    rp.mockRejectedValueOnce(new Error('ECONNREFUSED'))
    await expect(query.getBlockInfo(1)).rejects.toThrow('ECONNREFUSED')
  })

  it('has exactly this method set (earlier README versions listed others that do not exist)', () => {
    const methods = Object.getOwnPropertyNames(Query.prototype).filter((m) => m !== 'constructor').sort()
    expect(methods).toEqual([
      '_get', '_post', 'callContract', 'estimateTxFee', 'getAccountInfo', 'getBlockInfo', 'getHello',
      'getLatestTxs', 'getModulesStatus', 'getNonceByAddress', 'getTransactionByHash',
      'getTransactionFromBlob', 'multiQuery'
    ])
  })
})
