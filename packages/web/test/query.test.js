// avatarlabs-js-query via AvatarWeb: HTTP is mocked at globalThis.fetch, no real network.
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)

const HOST = 'https://test-node.avatarlabs.si'
const fetchMock = vi.fn()
const ok = (o, s = 200) => new Response(JSON.stringify(o), { status: s })
let AvatarWeb, web, Query

beforeAll(() => {
  Query = require('avatarlabs-js-query')
  AvatarWeb = require('../src')
  web = new AvatarWeb({ host: HOST })
})

// a Response body is single-use, so build a fresh one per call
const respond = (o, s) => fetchMock.mockImplementation(async () => ok(o, s))
const respondOnce = (o, s) => fetchMock.mockImplementationOnce(async () => ok(o, s))

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
  respond({ error_code: 0, result: {} })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

const lastCall = () => {
  const [url, init] = fetchMock.mock.calls.at(-1)
  return { url, init, body: init.body === undefined ? undefined : JSON.parse(init.body) }
}

describe('AVTRQuery (mocked HTTP)', () => {
  it('is the AvatarQuery class from avatarlabs-js-query and keeps the host', () => {
    expect(web.AVTRQuery).toBeInstanceOf(Query)
    expect(Query.name).toBe('AvatarQuery')
    expect(web.AVTRQuery.host).toBe(HOST)
    expect(new Query({ host: 'https://node.avatarlabs.si' }).host).toBe('https://node.avatarlabs.si')
  })

  it('getAccountInfo -> GET {host}/getAccount?address=', async () => {
    const out = await web.AVTRQuery.getAccountInfo('AVTRabc')
    expect(lastCall().url).toBe(`${HOST}/getAccount?address=AVTRabc`)
    expect(lastCall().init.method).toBe('GET')
    expect(out).toEqual({ error_code: 0, result: {} })
  })

  it('getBlockInfo -> GET {host}/getLedger?seq=', async () => {
    await web.AVTRQuery.getBlockInfo(7)
    expect(lastCall().url).toBe(`${HOST}/getLedger?seq=7`)
    expect(lastCall().init.method).toBe('GET')
  })

  it('getTransactionByHash and getLatestTxs -> getTransactionHistory', async () => {
    await web.AVTRQuery.getTransactionByHash('ab12')
    expect(lastCall().url).toBe(`${HOST}/getTransactionHistory?hash=ab12`)
    await web.AVTRQuery.getLatestTxs(5)
    expect(lastCall().url).toBe(`${HOST}/getTransactionHistory?limit=5`)
  })

  it('getModulesStatus and getTransactionFromBlob paths', async () => {
    await web.AVTRQuery.getModulesStatus()
    expect(lastCall().url).toBe(`${HOST}/getModulesStatus?`)
    await web.AVTRQuery.getTransactionFromBlob('0a0b')
    expect(lastCall().url).toBe(`${HOST}/getTransactionFromBlob?blob=0a0b`)
  })

  it('getHello keeps the original quirk of an "undefined" query string', async () => {
    // known gap kept as-is: _get('hello') is called without params
    await web.AVTRQuery.getHello()
    expect(lastCall().url).toBe(`${HOST}/hello?undefined`)
  })

  it('callContract and multiQuery -> POST with JSON body', async () => {
    const body = { contract_address: 'AVTRx', input: '{}' }
    await web.AVTRQuery.callContract(body)
    expect(lastCall()).toMatchObject({ url: `${HOST}/callContract`, body })
    expect(lastCall().init.method).toBe('POST')
    expect(lastCall().init.headers['content-type']).toBe('application/json')
    await web.AVTRQuery.multiQuery(body)
    expect(lastCall()).toMatchObject({ url: `${HOST}/multiQuery`, body })
  })

  it('getNonceByAddress: nonce, missing nonce, and unactivated account (error_code 4)', async () => {
    respondOnce({ error_code: 0, result: { nonce: 9 } })
    expect(await web.AVTRQuery.getNonceByAddress('AVTRa')).toBe(9)
    respondOnce({ error_code: 0, result: {} })
    expect(await web.AVTRQuery.getNonceByAddress('AVTRa')).toBe(0)
    respondOnce({ error_code: 4 })
    expect(await web.AVTRQuery.getNonceByAddress('AVTRa')).toBe(0)
    expect(lastCall().url).toBe(`${HOST}/getAccount?address=AVTRa`)
  })

  it('estimateTxFee returns actual_fee, or throws on a non-zero error_code', async () => {
    respondOnce({ error_code: 0, result: { txs: [{ actual_fee: '12345' }] } })
    expect(await web.AVTRQuery.estimateTxFee({ items: [] })).toBe('12345')
    expect(lastCall().url).toBe(`${HOST}/testTransaction`)
    expect(lastCall().init.method).toBe('POST')
    respondOnce({ error_code: 1 })
    await expect(web.AVTRQuery.estimateTxFee({ items: [] })).rejects.toThrow('Estimate the fee failed')
  })

  it('propagates HTTP errors', async () => {
    fetchMock.mockRejectedValueOnce(new Error('ECONNREFUSED'))
    await expect(web.AVTRQuery.getAccountInfo('AVTRa')).rejects.toThrow('ECONNREFUSED')
  })

  it('a transaction submit goes to {host}/submitTransaction (mocked, nothing is sent)', async () => {
    const tx = web.AVTRTransaction
    await tx.submitTrans('0a0b', [{ sign_data: 'aa', public_key: 'bb' }])
    expect(lastCall().url).toBe(`${HOST}/submitTransaction`)
    expect(lastCall().init.method).toBe('POST')
    expect(lastCall().body).toEqual({
      items: [{ transaction_blob: '0a0b', signatures: [{ sign_data: 'aa', public_key: 'bb' }] }]
    })
  })
})
