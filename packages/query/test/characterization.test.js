// Characterization tests for the query module. HTTP is mocked at globalThis.fetch, no real network.
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)

const HOST = 'http://node.example.test:1234'
const fetchMock = vi.fn()
const ok = (o, s = 200) => new Response(JSON.stringify(o), { status: s })
let Query, query

beforeAll(() => {
  Query = require('../lib')
  query = new Query({ host: HOST })
})

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
  respond({ error_code: 0, result: {} })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

// a Response body is single-use, so build a fresh one per call
const respond = (o, s) => fetchMock.mockImplementation(async () => ok(o, s))
const respondOnce = (o, s) => fetchMock.mockImplementationOnce(async () => ok(o, s))
const lastCall = () => {
  const [url, init] = fetchMock.mock.calls.at(-1)
  return { url, init }
}

describe('construction', () => {
  it('is the module export, a class named AvatarQuery ', () => {
    expect(typeof Query).toBe('function')
    expect(Query.name).toBe('AvatarQuery')
  })

  it('keeps options.host; options default to {} so host is undefined', () => {
    expect(query.host).toBe(HOST)
    expect(new Query().host).toBeUndefined()
  })

  it('quirk: other options (e.g. timeout, documented in the original README) are ignored', () => {
    expect(Object.keys(new Query({ host: HOST, timeout: 1000 }))).toEqual(['host'])
  })

  it('quirk: without a host, requests go to the literal URL "undefined/..."', async () => {
    await new Query().getAccountInfo('x')
    expect(lastCall().url).toBe('undefined/getAccount?address=x')
  })
})

describe('GET queries', () => {
  it('getBlockInfo -> getLedger?seq=', async () => {
    await query.getBlockInfo(100)
    expect(lastCall().url).toBe(`${HOST}/getLedger?seq=100`)
    expect(lastCall().init.method).toBe('GET')
    expect(lastCall().init.body).toBeUndefined()
  })

  it('getAccountInfo -> getAccount?address=', async () => {
    const out = await query.getAccountInfo('ADDR')
    expect(lastCall().url).toBe(`${HOST}/getAccount?address=ADDR`)
    expect(lastCall().init.method).toBe('GET')
    expect(out).toEqual({ error_code: 0, result: {} })
  })

  it('getTransactionByHash / getLatestTxs -> getTransactionHistory', async () => {
    await query.getTransactionByHash('ab12')
    expect(lastCall().url).toBe(`${HOST}/getTransactionHistory?hash=ab12`)
    await query.getLatestTxs(3)
    expect(lastCall().url).toBe(`${HOST}/getTransactionHistory?limit=3`)
  })

  it('getModulesStatus -> getModulesStatus? (empty query string)', async () => {
    await query.getModulesStatus()
    expect(lastCall().url).toBe(`${HOST}/getModulesStatus?`)
  })

  it('getTransactionFromBlob -> getTransactionFromBlob?blob=', async () => {
    await query.getTransactionFromBlob('0a0b')
    expect(lastCall().url).toBe(`${HOST}/getTransactionFromBlob?blob=0a0b`)
  })

  it('quirk: getHello requests "/hello?undefined" (params argument missing)', async () => {
    await query.getHello()
    expect(lastCall().url).toBe(`${HOST}/hello?undefined`)
  })

  it('quirk: parameters are interpolated without URL-encoding', async () => {
    await query.getAccountInfo('a&b=c d')
    expect(lastCall().url).toBe(`${HOST}/getAccount?address=a&b=c d`)
  })
})

describe('POST queries', () => {
  it('callContract and multiQuery send the JSON body', async () => {
    const body = { contract_address: 'C', opt_type: 2, input: '{}' }
    await query.callContract(body)
    const { url, init } = lastCall()
    expect(url).toBe(`${HOST}/callContract`)
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body)).toEqual(body)
    expect(init.headers['content-type']).toBe('application/json')
    await query.multiQuery(body)
    expect(lastCall().url).toBe(`${HOST}/multiQuery`)
    expect(JSON.parse(lastCall().init.body)).toEqual(body)
  })
})

describe('getNonceByAddress', () => {
  it('returns result.nonce when present', async () => {
    respondOnce({ error_code: 0, result: { nonce: 9 } })
    expect(await query.getNonceByAddress('A')).toBe(9)
    expect(lastCall().url).toBe(`${HOST}/getAccount?address=A`)
  })

  it('returns 0 when the nonce is missing, or for an unactivated account (error_code 4)', async () => {
    respondOnce({ error_code: 0, result: {} })
    expect(await query.getNonceByAddress('A')).toBe(0)
    respondOnce({ error_code: 4 })
    expect(await query.getNonceByAddress('A')).toBe(0)
  })

  it('quirk: a different error code without result throws a TypeError', async () => {
    respondOnce({ error_code: 1 })
    await expect(query.getNonceByAddress('A')).rejects.toThrow(TypeError)
  })
})

describe('estimateTxFee', () => {
  it('posts to testTransaction and returns the first tx actual_fee', async () => {
    respondOnce({ error_code: 0, result: { txs: [{ actual_fee: '12345' }] } })
    expect(await query.estimateTxFee({ items: [] })).toBe('12345')
    expect(lastCall().url).toBe(`${HOST}/testTransaction`)
    expect(lastCall().init.method).toBe('POST')
  })

  it('throws "Estimate the fee failed" on a non-zero error_code', async () => {
    respondOnce({ error_code: 1 })
    await expect(query.estimateTxFee({})).rejects.toThrow('Estimate the fee failed')
  })
})

describe('error propagation and shape', () => {
  it('propagates HTTP errors', async () => {
    fetchMock.mockRejectedValueOnce(new Error('ECONNREFUSED'))
    await expect(query.getBlockInfo(1)).rejects.toThrow('ECONNREFUSED')
  })

  it('has exactly the original method set (the original README documents others that do not exist)', () => {
    const methods = Object.getOwnPropertyNames(Query.prototype).filter((m) => m !== 'constructor').sort()
    expect(methods).toEqual([
      '_get', '_post', 'callContract', 'estimateTxFee', 'getAccountInfo', 'getBlockInfo', 'getHello',
      'getLatestTxs', 'getModulesStatus', 'getNonceByAddress', 'getTransactionByHash',
      'getTransactionFromBlob', 'multiQuery'
    ])
  })
})
