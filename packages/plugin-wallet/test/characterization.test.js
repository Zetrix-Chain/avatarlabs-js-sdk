// Characterization tests for the plug-in wallet source.
// The original test referenced an undefined global (`PlugInWalletSDK`) and could never run; it is replaced.
// The library talks to a browser-extension global `window.bew`, so a FAKE `window` is installed on globalThis
// (no jsdom needed). The bare identifier `bew` used by the polling path resolves through globalThis, which is
// window itself in a real browser, so the fake sets both.
// OPEN QUESTION (not decided here): the extension global is `window.bew`. The name used by the Avatar wallet
// extension is still to be confirmed, so the name is kept as is.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const SDK = require('../lib')

let listeners
const fakeBew = () => ({ connect: vi.fn(), transfer: vi.fn() })

function installWindow (bew) {
  listeners = []
  const win = {
    addEventListener: vi.fn((type, fn) => listeners.push({ type, fn }))
  }
  if (bew) win.bew = bew
  globalThis.window = win
  if (bew) globalThis.bew = bew
  return win
}

function post (data) {
  for (const l of listeners) if (l.type === 'message') l.fn({ data })
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  delete globalThis.window
  delete globalThis.bew
})

describe('construction and the window.bew global', () => {
  it('uses window.bew straight away when the extension is already injected', () => {
    const bew = fakeBew()
    installWindow(bew)
    expect(new SDK().bewFn).toBe(bew)
  })

  it('polls once a second and picks window.bew up when it appears later', () => {
    installWindow()
    const info = vi.spyOn(console, 'info').mockImplementation(() => {})
    const sdk = new SDK()
    expect(sdk.bewFn).toEqual({})
    vi.advanceTimersByTime(3000)
    expect(sdk.bewFn).toEqual({})
    const bew = fakeBew()
    window.bew = bew
    globalThis.bew = bew
    vi.advanceTimersByTime(1000)
    expect(sdk.bewFn).toBe(bew)
    expect(info).toHaveBeenCalledWith('PlugInWalletSDK SDK loaded successfully')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('gives up after 11 polls with an uncaught "Unable to load PlugInWalletSDK" error from the timer', () => {
    installWindow()
    new SDK() // eslint-disable-line no-new
    expect(() => vi.advanceTimersByTime(11000)).toThrow('Unable to load PlugInWalletSDK, please check network')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('quirk: without any window (Node, SSR) the constructor throws a ReferenceError', () => {
    expect(() => new SDK()).toThrow(ReferenceError)
  })

  it('init() re-reads window.bew', () => {
    installWindow(fakeBew())
    const sdk = new SDK()
    const next = fakeBew()
    window.bew = next
    sdk.init()
    expect(sdk.bewFn).toBe(next)
  })

  it('quirk: init() ignores its options argument and may set bewFn to undefined', () => {
    installWindow(fakeBew())
    const sdk = new SDK()
    delete window.bew
    sdk.init({ bew: {} })
    expect(sdk.bewFn).toBeUndefined()
  })
})

describe('connect', () => {
  let bew, sdk
  beforeEach(() => {
    bew = fakeBew()
    installWindow(bew)
    sdk = new SDK()
  })

  it('forwards valid data to window.bew.connect', () => {
    const data = { message: 'hello', icon: 'https://x/i.png' }
    sdk.connect(data)
    expect(bew.connect).toHaveBeenCalledWith(data)
  })

  it('requires a message, and message / icon must be strings', () => {
    expect(() => sdk.connect({})).toThrow("[PlugInWalletSDK] {message} Can't be empty")
    expect(() => sdk.connect({ message: 1 })).toThrow('[PlugInWalletSDK] message must be a string')
    expect(() => sdk.connect({ message: 'm', icon: 1 })).toThrow('[PlugInWalletSDK] icon must be a string')
    expect(bew.connect).not.toHaveBeenCalled()
  })

  it('quirk: a missing data argument throws a raw TypeError', () => {
    expect(() => sdk.connect()).toThrow(TypeError)
  })

  it('quirk: when the extension never loaded, connect fails with "not a function" (bewFn is an empty object)', () => {
    installWindow()
    vi.spyOn(console, 'info').mockImplementation(() => {})
    expect(() => new SDK().connect({ message: 'm' })).toThrow(TypeError)
  })
})

describe('signTransaction', () => {
  let bew, sdk, err
  const valid = () => ({ to: 'T', from: 'F', amount: '1', gasFee: '0.01', nonce: '5', chainId: '1', data: { a: 1 } })
  beforeEach(() => {
    bew = fakeBew()
    installWindow(bew)
    sdk = new SDK()
    err = vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('forwards a complete request to window.bew.transfer unchanged', () => {
    const data = valid()
    sdk.signTransaction(data)
    expect(bew.transfer).toHaveBeenCalledWith(valid())
    expect(err).not.toHaveBeenCalled()
  })

  it('requires to and from, as strings', () => {
    expect(() => sdk.signTransaction({ from: 'F' })).toThrow("[PlugInWalletSDK]{to} Can't be empty")
    expect(() => sdk.signTransaction({ to: 1, from: 'F' })).toThrow('[PlugInWalletSDK]{to} must be a string')
    expect(() => sdk.signTransaction({ to: 'T' })).toThrow("[PlugInWalletSDK]{from} Can't be empty")
    expect(() => sdk.signTransaction({ to: 'T', from: 1 })).toThrow('[PlugInWalletSDK]{from} must be a string')
    expect(bew.transfer).not.toHaveBeenCalled()
  })

  it('fills defaults: amount 0, gasFee "", nonce "", chainId "", data {}', () => {
    const data = { to: 'T', from: 'F' }
    sdk.signTransaction(data)
    expect(bew.transfer).toHaveBeenCalledWith({ to: 'T', from: 'F', amount: 0, gasFee: '', nonce: '', chainId: '', data: {} })
    expect(data.amount).toBe(0) // the caller's object is mutated
  })

  it('logs (does not throw) for an empty or malformed gasFee and an empty nonce', () => {
    sdk.signTransaction({ to: 'T', from: 'F', gasFee: 'abc', nonce: '1' })
    expect(err).toHaveBeenCalledWith('[PlugInWalletSDK]{gasFee} The parameter format is incorrect')
    err.mockClear()
    sdk.signTransaction({ to: 'T', from: 'F' })
    expect(err.mock.calls.map((c) => c[0])).toEqual([
      "[PlugInWalletSDK]{gasFee} Can't be empty or 0",
      "[PlugInWalletSDK]{gasFee} Can't be empty"
    ])
    expect(bew.transfer).toHaveBeenCalledTimes(2)
  })

  it('quirk: the empty-nonce message says {gasFee} (copy-paste slip)', () => {
    sdk.signTransaction({ to: 'T', from: 'F', gasFee: '1' })
    expect(err).toHaveBeenCalledWith("[PlugInWalletSDK]{gasFee} Can't be empty")
  })

  it('quirk: the gasFee regex has an unescaped dot, so "1x5" is accepted', () => {
    sdk.signTransaction({ to: 'T', from: 'F', gasFee: '1x5', nonce: '1' })
    expect(err).not.toHaveBeenCalled()
  })
})

describe('on', () => {
  beforeEach(() => installWindow(fakeBew()))

  it('requires a topic', () => {
    expect(() => new SDK().on('', () => {})).toThrow("[PlugInWalletSDK]{topic} Can't be empty")
    expect(() => new SDK().on()).toThrow("[PlugInWalletSDK]{topic} Can't be empty")
  })

  it('registers a window "message" listener that only calls back for the matching e.data.type', () => {
    const cb = vi.fn()
    new SDK().on('connected', cb)
    expect(window.addEventListener).toHaveBeenCalledWith('message', expect.any(Function))
    post({ type: 'other', x: 1 })
    expect(cb).not.toHaveBeenCalled()
    post({ type: 'connected', address: 'A' })
    expect(cb).toHaveBeenCalledWith({ type: 'connected', address: 'A' })
  })

  it('quirk: every on() adds another window listener, there is no way to remove it', () => {
    const sdk = new SDK()
    sdk.on('a', () => {})
    sdk.on('a', () => {})
    expect(listeners).toHaveLength(2)
  })

  it('quirk: a message without data throws inside the listener (e.data is read unguarded)', () => {
    new SDK().on('a', () => {})
    expect(() => listeners[0].fn({})).toThrow(TypeError)
  })
})

describe('module shape', () => {
  it('is a constructor function named PlugInWalletSDK with init/connect/signTransaction/on', () => {
    expect(SDK.name).toBe('PlugInWalletSDK')
    expect(Object.keys(SDK.prototype).sort()).toEqual(['connect', 'init', 'on', 'signTransaction'])
  })
})
