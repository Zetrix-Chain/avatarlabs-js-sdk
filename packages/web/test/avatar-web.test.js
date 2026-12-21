// AvatarWeb: wiring and shape. No ZTX alias.
import { describe, it, expect } from 'vitest'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const AvatarWeb = require('../src')

describe('AvatarWeb', () => {
  const HOST = 'https://test-node.avatarlabs.si'
  const web = new AvatarWeb({ host: HOST })

  it('is the module export and a class named AvatarWeb', () => {
    expect(typeof AvatarWeb).toBe('function')
    expect(AvatarWeb.name).toBe('AvatarWeb')
  })

  it('exposes exactly the AVTR* property set (no ZTX alias)', () => {
    expect(Object.keys(web)).toEqual(
      ['options', 'AVTRAccount', 'AVTRSigner', 'AVTRQuery', 'AVTRTransaction', 'AVTRPlugInWallet', 'AVTRUnit']
    )
    for (const legacy of ['ZTXAccount', 'ZTXSigner', 'ZTXQuery', 'ZTXTransaction', 'ZTXPlugInWallet', 'ZTXUnit']) {
      expect(web[legacy]).toBeUndefined()
    }
  })

  it('passes the host through to query and transaction', () => {
    expect(web.options).toEqual({ host: HOST })
    expect(web.AVTRQuery.host).toBe(HOST)
    expect(web.AVTRTransaction.host).toBe(HOST)
  })

  it('wires avatarlabs-js-account (a ZTX-headed address is never generated)', () => {
    expect(web.AVTRAccount).toBe(require('avatarlabs-js-account'))
    expect(web.AVTRAccount.generate().address).not.toMatch(/^ZTX/)
  })

  it('generates AVTR addresses through AVTRAccount', () => {
    const acc = web.AVTRAccount.generate()
    expect(acc.address.startsWith('AVTR')).toBe(true)
    expect(web.AVTRAccount.isAddress(acc.address)).toBe(true)
  })

  it('wires signer, plugin-wallet and unit modules', () => {
    expect(web.AVTRSigner).toBe(require('avatarlabs-js-signer'))
    expect(web.AVTRPlugInWallet).toBe(require('avatarlabs-js-plugin-wallet'))
    expect(web.AVTRUnit).toBe(require('avatarlabs-js-unit'))
  })

  it('known gap kept as-is: constructing without options throws', () => {
    expect(() => new AvatarWeb()).toThrow(TypeError)
  })
})

describe.runIf(process.env.AVATAR_LIVE === '1')('live smoke (AVATAR_LIVE=1)', () => {
  it('queries the AvatarLabs testnet node', async () => {
    const web = new AvatarWeb({ host: 'https://test-node.avatarlabs.si' })
    const info = await web.AVTRQuery.getBlockInfo(1)
    expect(info).toBeTypeOf('object')
    expect(info).not.toBeNull()
  })
})
