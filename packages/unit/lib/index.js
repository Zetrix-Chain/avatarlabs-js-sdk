'use strict'

const BigNumber = require('bignumber.js')
const long = require('long')

/**
 * Converts any gas value into uGas
 *
 * @param  {String} gas
 * @return {String}
 */
function gasToUGas (gas) {
  if (!_isAvailableGas(gas)) {
    throw new Error('invalid gas value')
  }

  const oneUGas = Math.pow(10, 6)
  const uGas = new BigNumber(gas).times(oneUGas)
  return uGas.toString()
}

/**
 * Converts any uGas value into gas
 *
 * @param  {String} uGas
 * @return {String}
 */
function uGasToGas (uGas) {
  if (!_isAvailableUGas(uGas)) {
    throw new Error('invalid uGas value')
  }

  const oneUGas = Math.pow(10, 6)
  const gas = new BigNumber(uGas).dividedBy(oneUGas)
  return gas.toString()
}

function _isAvailableUGas (value) {
  const reg = /^(0|([1-9]\d*))$/
  return (
    (typeof value === 'string') &&
    reg.test(value) &&
    long.fromValue(value).greaterThanOrEqual(0) &&
    long.fromValue(value).lessThanOrEqual(long.MAX_VALUE)
  )
}

function _isAvailableGas (value) {
  const reg = /^(([1-9]\d*)+|0)(\.\d{1,6})?$/
  return (
    (typeof value === 'string') &&
    reg.test(value) &&
    long.fromValue(value).greaterThanOrEqual(0) &&
    long.fromValue(value).lessThanOrEqual(long.MAX_VALUE.divide(Math.pow(10, 6)))
  )
}

function unitWithDecimals (amount, decimals) {

  if (_isAvailableGas(amount)) {
    return false
  }

  const amountWithDecimals = new BigNumber(amount).times(Math.pow(10, decimals))

  if (amountWithDecimals.isGreaterThanOrEqualTo(0) && amountWithDecimals.isLessThanOrEqualTo(long.MAX_VALUE.toString())) {
    return amountWithDecimals.toString()
  }
  return false
}
function unitUnWithDecimals (amount, decimals) {
  if (_isAvailableGas(amount)) {
    return false
  }
  const oneUGas = Math.pow(10, decimals)
  const uGas = new BigNumber(amount).dividedBy(oneUGas)
  return uGas.toString()
}

module.exports = {
  gasToUGas: gasToUGas,
  uGasToGas: uGasToGas,
  unitWithDecimals,
  unitUnWithDecimals
}
