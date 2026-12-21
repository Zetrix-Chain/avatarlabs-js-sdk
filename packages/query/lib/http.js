'use strict'

class StatusCodeError extends Error {
  constructor (statusCode, body) {
    super(`${statusCode} - ${typeof body === 'string' ? body : JSON.stringify(body)}`)
    this.name = 'StatusCodeError'
    this.statusCode = statusCode
    this.error = body
  }
}

async function requestJson (method, uri, body) {
  const headers = { accept: 'application/json' }
  const init = { method, headers }
  if (body !== undefined) {
    headers['content-type'] = 'application/json'
    init.body = JSON.stringify(body)
  }
  const res = await globalThis.fetch(uri, init) // looked up at call time, never cached
  const text = await res.text()
  let data
  try {
    data = text === '' ? undefined : JSON.parse(text)
  } catch (e) {
    if (res.ok) {
      throw new SyntaxError(`Invalid JSON from ${uri}`, { cause: e })
    }
    data = text
  }
  return res.ok ? data : Promise.reject(new StatusCodeError(res.status, data))
}

module.exports = { requestJson, StatusCodeError }
