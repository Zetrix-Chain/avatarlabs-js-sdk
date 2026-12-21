// avatarlabs-js-query: HTTP is mocked, no real network.
// The lib does `require('request-promise')` (CJS), which vi.mock cannot intercept, so the
// require cache entry is replaced with a fake before the query module (and AvatarWeb) load.
import { describe, it, expect, beforeAll, beforeEach, afterAll, vi } from 'vitest'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)

const HOST = 'https://test-node.avatarlabs.si'
const rp = vi.fn()
const rpPath = require.resolve('request-promise')
const queryPath = require.resolve('avatarlabs-js-query')
const webPath = require.resolve('../src')
let saved, AvatarWeb, web, Query

beforeAll(() => {
  saved = { rp: require.cache[rpPath], query: require.cache[queryPath], web: require.cache[webPath] }
  require.cache[rpPath] = { id: rpPath, filename: rpPath, loaded: true, exports: rp }
  delete require.cache[queryPath]
  delete require.cache[webPath]
  Query = require('avatarlabs-js-query')
  AvatarWeb = require('../src')
  web = new AvatarWeb({ host: HOST })
})

afterAll(() => {
  for (const [p, k] of [[rpPath, 'rp'], [queryPath, 'query'], [webPath, 'web']]) {
    if (saved[k]) require.cache[p] = saved[k]
    else delete require.cache[p]
  }
})

beforeEach(() => {
  rp.mockReset()
  rp.mockResolvedValue({ error_code: 0, result: {} })
})

const lastCall = () => rp.mock.calls.at(-1)[0]

describe('AVTRQuery (mocked HTTP)', () => {
  it('is the AvatarQuery class from avatarlabs-js-query and keeps the host', () => {
    expect(web.AVTRQuery).toBeInstanceOf(Query)
    expect(Query.name).toBe('AvatarQuery')
    expect(web.AVTRQuery.host).toBe(HOST)
    expect(new Query({ host: 'https://node.avatarlabs.si' }).host).toBe('https://node.avatarlabs.si')
  })

  it('getAccountInfo -> GET {host}/getAccount?address=', async () => {
    const out = await web.AVTRQuery.getAccountInfo('AVTRabc')
    expect(lastCall()).toEqual({ method: 'GET', uri: `${HOST}/getAccount?address=AVTRabc`, json: true })
    expect(out).toEqual({ error_code: 0, result: {} })
  })

  it('getBlockInfo -> GET {host}/getLedger?seq=', async () => {
    await web.AVTRQuery.getBlockInfo(7)
    expect(lastCall()).toMatchObject({ method: 'GET', uri: `${HOST}/getLedger?seq=7` })
  })

  it('getTransactionByHash and getLatestTxs -> getTransactionHistory', async () => {
    await web.AVTRQuery.getTransactionByHash('ab12')
    expect(lastCall().uri).toBe(`${HOST}/getTransactionHistory?hash=ab12`)
    await web.AVTRQuery.getLatestTxs(5)
    expect(lastCall().uri).toBe(`${HOST}/getTransactionHistory?limit=5`)
  })

  it('getModulesStatus and getTransactionFromBlob paths', async () => {
    await web.AVTRQuery.getModulesStatus()
    expect(lastCall().uri).toBe(`${HOST}/getModulesStatus?`)
    await web.AVTRQuery.getTransactionFromBlob('0a0b')
    expect(lastCall().uri).toBe(`${HOST}/getTransactionFromBlob?blob=0a0b`)
  })

  it('getHello keeps the quirk of an "undefined" query string', async () => {
    // known gap kept as-is: _get('hello') is called without params
    await web.AVTRQuery.getHello()
    expect(lastCall().uri).toBe(`${HOST}/hello?undefined`)
  })

  it('callContract and multiQuery -> POST with JSON body', async () => {
    const body = { contract_address: 'AVTRx', input: '{}' }
    await web.AVTRQuery.callContract(body)
    expect(lastCall()).toEqual({ method: 'POST', uri: `${HOST}/callContract`, body, json: true })
    await web.AVTRQuery.multiQuery(body)
    expect(lastCall()).toEqual({ method: 'POST', uri: `${HOST}/multiQuery`, body, json: true })
  })

  it('getNonceByAddress: nonce, missing nonce, and unactivated account (error_code 4)', async () => {
    rp.mockResolvedValueOnce({ error_code: 0, result: { nonce: 9 } })
    expect(await web.AVTRQuery.getNonceByAddress('AVTRa')).toBe(9)
    rp.mockResolvedValueOnce({ error_code: 0, result: {} })
    expect(await web.AVTRQuery.getNonceByAddress('AVTRa')).toBe(0)
    rp.mockResolvedValueOnce({ error_code: 4 })
    expect(await web.AVTRQuery.getNonceByAddress('AVTRa')).toBe(0)
    expect(lastCall().uri).toBe(`${HOST}/getAccount?address=AVTRa`)
  })

  it('estimateTxFee returns actual_fee, or throws on a non-zero error_code', async () => {
    rp.mockResolvedValueOnce({ error_code: 0, result: { txs: [{ actual_fee: '12345' }] } })
    expect(await web.AVTRQuery.estimateTxFee({ items: [] })).toBe('12345')
    expect(lastCall()).toMatchObject({ method: 'POST', uri: `${HOST}/testTransaction` })
    rp.mockResolvedValueOnce({ error_code: 1 })
    await expect(web.AVTRQuery.estimateTxFee({ items: [] })).rejects.toThrow('Estimate the fee failed')
  })

  it('propagates HTTP errors', async () => {
    rp.mockRejectedValueOnce(new Error('ECONNREFUSED'))
    await expect(web.AVTRQuery.getAccountInfo('AVTRa')).rejects.toThrow('ECONNREFUSED')
  })

  it('a transaction submit goes to {host}/submitTransaction (mocked, nothing is sent)', async () => {
    const tx = web.AVTRTransaction
    await tx.submitTrans('0a0b', [{ sign_data: 'aa', public_key: 'bb' }])
    expect(lastCall()).toEqual({
      method: 'POST',
      uri: `${HOST}/submitTransaction`,
      body: { items: [{ transaction_blob: '0a0b', signatures: [{ sign_data: 'aa', public_key: 'bb' }] }] },
      json: true
    })
  })
})
