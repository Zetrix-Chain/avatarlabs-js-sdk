'use strict'
const rp = require('request-promise')
const account = require('avatarlabs-js-account')
const signer = require('avatarlabs-js-signer')
const long = require('long')
const protoChain = require('./protobuf/chain_pb')
const operations = require('./operations')
const util = require('avatarlabs-js-util')
const crypto = require('crypto')

class Transaction {
  constructor (options = {}) {
    this.host = options.host
    this.operations = []
    this.blob = ''
    this.hash = ''
    this.signatures = []
  }

  /**
   * Add operation
   *
   * @param {String} type
   * @param {Object} options
   */
  addOperation (type, option = {}) {
    switch (type) {
      case 'payCoin':
        this.operations.push(operations.payCoin(option))
        break
      case 'payAsset':
        this.operations.push(operations.payAsset(option))
        break
      case 'issueAsset':
        this.operations.push(operations.issueAsset(option))
        break
      case 'setMetadata':
        this.operations.push(operations.setMetadata(option))
        break
      case 'activateAccount':
        this.operations.push(operations.activateAccount(option))
        break
      case 'createContract':
        this.operations.push(operations.createContract(option))
        break
      default:
        throw new Error('unknown operation')
    }
  }

  /**
   * Build transaction
   *
   * @param {Object} args
   * @param {String} args.sourceAddress
   * @param {String} args.nonce
   * @param {String} [args.feeLimit]
   * @param {String} [args.gasPrice]
   * @param {String} [args.seq]
   * @param {String} [args.metadata]
   * @returns {string}
   */
  buildTransaction (args = {}) {
    if (this.operations.length === 0) {
      throw new Error('must add operation first')
    }
    const {
      sourceAddress,
      nonce,
      feeLimit,
      gasPrice,
      seqOffset,
      metadata
    } = args
    const tx = new protoChain.Transaction()
    tx.setSourceAddress(sourceAddress)
    tx.setNonce(long.fromValue(nonce))
    tx.setFeeLimit(long.fromValue(feeLimit || '300000'))
    tx.setGasPrice(long.fromValue(gasPrice || '1000'))

    if (seqOffset) {
      tx.setCeilLedgerSeq(long.fromValue(seqOffset))
    }

    if (metadata) {
      tx.setMetadata(Uint8Array.from(Buffer.from(metadata, 'utf8')))
    }
    tx.setOperationsList(this.operations)

    const blob = Buffer.from(tx.serializeBinary()).toString('hex')

    this.blob = blob
    this.hash = crypto.createHash('sha256')
        .update(
            new Buffer(blob, 'hex'))
        .digest('hex')
  }

  /**
   * Sign transaction
   *
   * @param {Array} privateKeys
   */
  signTransaction (privateKeys) {
    this.signatures = this.signTransBlob(privateKeys, this.blob)
  }
  signTransBlob (privateKeys, transBlob){
    if (!Array.isArray(privateKeys)) {
      throw new Error('privateKeys must be an array')
    }

    if (transBlob.length === 0) {
      throw new Error('blob is required')
    }

    const signatures = []
    privateKeys.forEach(privateKey => {
      if (!account.isPrivateKey(privateKey)) {
        throw new Error(`'${privateKey}' is not privateKey`)
      }
      signatures.push({
        sign_data: signer.sign(transBlob, privateKey),
        public_key: account.privateToPublic(privateKey)
      })
    })
    return signatures
  }

  /**
   * Get signed transaction information
   *
   * @returns {Object}
   * @public
   */
  getSignedTransactionInfo () {
    if (this.blob.length === 0) {
      throw new Error('blob is required')
    }

    if (this.signatures.length === 0) {
      throw new Error('signatures is required')
    }

    const blob = this.blob
    const signatures = this.signatures
    let postData = {
      items: [{
        transaction_blob: blob,
        signatures: signatures
      }]
    }
    return postData
  }

  async submitTransaction(){
    return this.submitTrans(this.blob, this.signatures)
  }

  async submitTrans(txBlob, signatures){
    const blob = txBlob
    let postData = {
      items: [{
        transaction_blob: blob,
        signatures: signatures
      }]
    }
    const options = {
      method: 'POST',
      uri: `${this.host}/submitTransaction`,
      body: postData,
      json: true
    }
    return rp(options)
  }

  parseTransactionBlob(txBlob) {
    if (txBlob.length === 0) {
      throw new Error('blob is required')
    }
    const txBlobArr = util.hexToByteArray(txBlob)
    var trans = new protoChain.Transaction.deserializeBinary(txBlobArr)
    console.log(trans.getSourceAddress())
    if (trans.hasOwnProperty('sourceAddress')) {
      console.log('0000')
    }
    console.log(trans)

  }

}

module.exports = Transaction
