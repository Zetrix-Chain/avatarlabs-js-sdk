'use strict'

const account = require('avatarlabs-js-account')

const nacl = require('./vendor/nacl')
const sjcl = require('avatarlabs-sjcl')

/**
 * Generate the signature
 *
 * @param {String} message
 * @param {String} privateKey
 * @returns {String}
 */
function sign (message, privateKey) {
  if( typeof message === 'number'){
    message = message +''
  }
  const buffer = Buffer.from(message, 'hex');
  const rawPrivateKey = account.parsePrivateKey(privateKey)
  let keyPair = nacl.sign.keyPair.fromSeed(rawPrivateKey)
  let signBytes = nacl.sign.detached(buffer, keyPair.secretKey)
  return sjcl.codec.hex.fromBits(sjcl.codec.bytes.toBits(signBytes))
}

/**
 * Verify the signature
 *
 * @param  {String} message
 * @param  {String} signature
 * @param  {String} publicKey
 * @returns {Boolean}
 */
function verify (message, signature, publicKey) {
  if( typeof message === 'number'){
    message = message +''
  }
  if (typeof signature !== 'string') {
    throw new TypeError('signature must be a string')
  }

  const rawPublicKey = account.parsePublicKey(publicKey)
  const signatureBytes = sjcl.codec.bytes.fromBits(
    sjcl.codec.hex.toBits(signature)
  )
  const buffer = Buffer.from(message, 'hex');
  return nacl.sign.detached.verify(
      buffer,
    signatureBytes,
    rawPublicKey
  )
}

module.exports = {
  sign,
  verify
}
