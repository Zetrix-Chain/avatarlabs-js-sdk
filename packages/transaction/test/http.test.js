// HTTP behaviour of transaction submission on native fetch: success, error statuses, invalid JSON, network errors.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
const require = createRequire(import.meta.url)
const Transaction = require('../lib')
const { requestJson } = require('../lib/http')

const HOST = 'http://node.example.test:1234'
const fetchMock = vi.fn()
const tx = new Transaction({ host: HOST })
const sigs = [{ sign_data: 'aa', public_key: 'bb' }]
const submit = () => tx.submitTrans('0a0b', sigs)

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})
afterEach(() => {
  vi.unstubAllGlobals()
})

const reply = (text, status = 200) => fetchMock.mockImplementation(async () => new Response(text, { status }))
const lastCall = () => fetchMock.mock.calls.at(-1)

describe('requests', () => {
  it('POST: raw url, JSON body, content-type and accept headers', async () => {
    reply(JSON.stringify({ error_code: 0, results: [{ hash: 'h' }] }))
    expect(await submit()).toEqual({ error_code: 0, results: [{ hash: 'h' }] })
    const [url, init] = lastCall()
    expect(url).toBe(`${HOST}/submitTransaction`)
    expect(init.method).toBe('POST')
    expect(init.headers['content-type']).toBe('application/json')
    expect(init.headers.accept).toBe('application/json')
    expect(JSON.parse(init.body)).toEqual({ items: [{ transaction_blob: '0a0b', signatures: sigs }] })
  })

  it('url quirk is unchanged: without a host the url is "undefined/submitTransaction"', async () => {
    reply('{}')
    await new Transaction().submitTrans('00', [])
    expect(lastCall()[0]).toBe('undefined/submitTransaction')
  })

  it('an empty 200 body resolves to undefined', async () => {
    reply('')
    expect(await submit()).toBeUndefined()
  })
})

describe('requestJson', () => {
  it('without a body sends no body and no content-type', async () => {
    reply('{"a":1}')
    expect(await requestJson('GET', `${HOST}/x`)).toEqual({ a: 1 })
    const [url, init] = lastCall()
    expect(url).toBe(`${HOST}/x`)
    expect(init.method).toBe('GET')
    expect(init.body).toBeUndefined()
    expect(init.headers['content-type']).toBeUndefined()
  })
})

describe('errors', () => {
  it('404 with a JSON body rejects with StatusCodeError carrying the parsed body', async () => {
    reply(JSON.stringify({ error_code: 4, message: 'nope' }), 404)
    await expect(submit()).rejects.toMatchObject({
      name: 'StatusCodeError',
      statusCode: 404,
      error: { error_code: 4, message: 'nope' }
    })
  })

  it('StatusCodeError is an Error whose message starts with the status code', async () => {
    reply(JSON.stringify({ m: 1 }), 404)
    const err = await submit().catch((e) => e)
    expect(err).toBeInstanceOf(Error)
    expect(err.message).toBe('404 - {"m":1}')
  })

  it('500 with a text body puts the string in error', async () => {
    reply('Internal boom', 500)
    const err = await submit().catch((e) => e)
    expect(err).toMatchObject({ name: 'StatusCodeError', statusCode: 500, error: 'Internal boom' })
    expect(err.message).toBe('500 - Internal boom')
  })

  it('a non-2xx with an empty body has an undefined error', async () => {
    reply('', 502)
    await expect(submit()).rejects.toMatchObject({ statusCode: 502, error: undefined })
  })

  it('invalid JSON on a 200 rejects with SyntaxError', async () => {
    reply('<html>not json</html>')
    const err = await submit().catch((e) => e)
    expect(err).toBeInstanceOf(SyntaxError)
    expect(err.cause).toBeInstanceOf(SyntaxError)
  })

  it('a network TypeError propagates unchanged', async () => {
    const boom = new TypeError('fetch failed')
    fetchMock.mockRejectedValue(boom)
    await expect(submit()).rejects.toBe(boom)
  })

  it('looks up fetch at call time (a later stub is honoured)', async () => {
    const other = vi.fn(async () => new Response('{"late":true}'))
    vi.stubGlobal('fetch', other)
    expect(await submit()).toEqual({ late: true })
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('source', () => {
  it('does not reference request-promise', () => {
    expect(readFileSync(new URL('../lib/index.js', import.meta.url), 'utf8')).not.toMatch(/request-promise/)
  })
})
