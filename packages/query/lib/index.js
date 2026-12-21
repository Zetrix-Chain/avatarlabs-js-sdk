'use strict'
const { requestJson } = require('./http')

class AvatarQuery {
  constructor (options = {}) {
    this.host = options.host
  }

  async _get (method, params) {
    return requestJson('GET', `${this.host}/${method}?${params}`)
  }

  async _post (method, paramsJson) {
    return requestJson('POST', `${this.host}/${method}`, paramsJson)
  }

  async getBlockInfo (blockNumber) {
    return await this._get('getLedger',`seq=${blockNumber}`)
  }

  async getAccountInfo (address) {
    return await this._get('getAccount',`address=${address}`)
  }

  async getTransactionByHash (hash) {
    return await this._get('getTransactionHistory',`hash=${hash}`)
  }

  async getNonceByAddress (address) {
    let respData = await this._get('getAccount',`address=${address}`)
    if(respData.error_code === 4) {
      return 0
    }
    if(!respData.result.nonce){
      return 0
    }
    return respData.result.nonce
  }

  async getModulesStatus () {
    return await this._get('getModulesStatus','')
  }

  async callContract (paramsJson) {
    return await this._post('callContract', paramsJson)
  }

  async getLatestTxs (limit) {
    return await this._get('getTransactionHistory',`limit=${limit}`)
  }

  async getHello () {
    return await this._get('hello')
  }

  async getTransactionFromBlob (blob) {
    return await this._get('getTransactionFromBlob', `blob=${blob}`)
  }

  async multiQuery (paramsJson) {
    return await this._post('multiQuery', paramsJson)
  }

  async estimateTxFee (paramsJson) {
    let resp = await this._post('testTransaction', paramsJson)
    if(resp.error_code === 0) {
      return resp.result.txs[0].actual_fee
    }
    throw new Error('Estimate the fee failed')
  }
}

module.exports = AvatarQuery
