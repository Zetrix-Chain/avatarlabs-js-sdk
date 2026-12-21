// HTTP behaviour of the query module on native fetch: success, error statuses, invalid JSON, network errors.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
const require = createRequire(import.meta.url)
const Query = require('../lib')

const HOST = 'http://node.example.test:1234'
const fetchMock = vi.fn()
const query = new Query({ host: HOST })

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
  it('GET: raw url, GET method, json accept header, no body, no content-type', async () => {
    reply(JSON.stringify({ error_code: 0, result: { a: 1 } }))
    expect(await query.getAccountInfo('ADDR')).toEqual({ error_code: 0, result: { a: 1 } })
    const [url, init] = lastCall()
    expect(url).toBe(`${HOST}/getAccount?address=ADDR`)
    expect(init.method).toBe('GET')
    expect(init.headers.accept).toBe('application/json')
    expect(init.headers['content-type']).toBeUndefined()
    expect(init.body).toBeUndefined()
  })

  it('POST: JSON body and content-type', async () => {
    reply(JSON.stringify({ error_code: 0 }))
    const body = { contract_address: 'C', input: '{"x":1}' }
    expect(await query.callContract(body)).toEqual({ error_code: 0 })
    const [url, init] = lastCall()
    expect(url).toBe(`${HOST}/callContract`)
    expect(init.method).toBe('POST')
    expect(init.headers['content-type']).toBe('application/json')
    expect(JSON.parse(init.body)).toEqual(body)
  })

  it('url quirks are unchanged: no encoding, /hello?undefined, undefined/ prefix without host', async () => {
    reply('{}')
    await query.getAccountInfo('a&b=c d')
    expect(lastCall()[0]).toBe(`${HOST}/getAccount?address=a&b=c d`)
    await query.getHello()
    expect(lastCall()[0]).toBe(`${HOST}/hello?undefined`)
    await new Query().getAccountInfo('x')
    expect(lastCall()[0]).toBe('undefined/getAccount?address=x')
  })

  it('an empty 200 body resolves to undefined', async () => {
    reply('')
    expect(await query.getModulesStatus()).toBeUndefined()
  })
})

describe('errors', () => {
  it('404 with a JSON body rejects with StatusCodeError carrying the parsed body', async () => {
    reply(JSON.stringify({ error_code: 4, message: 'nope' }), 404)
    await expect(query.getAccountInfo('A')).rejects.toMatchObject({
      name: 'StatusCodeError',
      statusCode: 404,
      error: { error_code: 4, message: 'nope' }
    })
  })

  it('StatusCodeError is an Error whose message starts with the status code', async () => {
    reply(JSON.stringify({ m: 1 }), 404)
    const err = await query.getAccountInfo('A').catch((e) => e)
    expect(err).toBeInstanceOf(Error)
    expect(err.message).toBe('404 - {"m":1}')
  })

  it('500 with a text body puts the string in error', async () => {
    reply('Internal boom', 500)
    const err = await query.getAccountInfo('A').catch((e) => e)
    expect(err).toMatchObject({ name: 'StatusCodeError', statusCode: 500, error: 'Internal boom' })
    expect(err.message).toBe('500 - Internal boom')
  })

  it('a non-2xx with an empty body has an undefined error', async () => {
    reply('', 502)
    await expect(query.getAccountInfo('A')).rejects.toMatchObject({ statusCode: 502, error: undefined })
  })

  it('invalid JSON on a 200 rejects with SyntaxError', async () => {
    reply('<html>not json</html>')
    const err = await query.getAccountInfo('A').catch((e) => e)
    expect(err).toBeInstanceOf(SyntaxError)
    expect(err.cause).toBeInstanceOf(SyntaxError)
  })

  it('a network TypeError propagates unchanged', async () => {
    const boom = new TypeError('fetch failed')
    fetchMock.mockRejectedValue(boom)
    await expect(query.getAccountInfo('A')).rejects.toBe(boom)
  })

  it('looks up fetch at call time (a later stub is honoured)', async () => {
    const other = vi.fn(async () => new Response('{"late":true}'))
    vi.stubGlobal('fetch', other)
    expect(await query.getAccountInfo('A')).toEqual({ late: true })
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('source', () => {
  it('does not reference request-promise', () => {
    expect(readFileSync(new URL('../lib/index.js', import.meta.url), 'utf8')).not.toMatch(/request-promise/)
  })
})
