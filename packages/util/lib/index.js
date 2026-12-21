'use strict'

const BigNumber = require('bignumber.js')

/**
 * Convert obj to string
 *
 * @param {*} obj
 * @param {number} [base]
 * @returns {*}
 * @public
 */
function bigNumberToString (obj, base) {
  // setup base
  base = base || 10

  // check if obj is type object, not an array and is not BigNumber
  if (typeof obj === 'object' && obj !== null && !Array.isArray(obj) && !(BigNumber.isBigNumber(obj))) {
    Object.keys(obj).forEach(function (key) {
      obj[key] = bigNumberToString(obj[key], base)
    })
  }

  // obj is an array
  if (Array.isArray(obj)) {
    // convert items in array
    obj = obj.map(function (item) {
      // convert item to a string if bignumber
      return bigNumberToString(item, base)
    })
  }

  // if obj is number, convert to string
  if (typeof obj === 'number') return obj + ''

  // if not an object bypass
  if (typeof obj !== 'object' || obj === null) return obj

  // if the object is not BigNumber, bypass
  if (!(BigNumber.isBigNumber(obj))) return obj

  // if object is bignumber, convert to string with base
  return obj.toString(base)
}

/**
 * 十六进制转换成byte数组
 * @param hexStr
 * @returns {any[]|null}
 */
function hexToByteArray (hexStr) {
  let pos = 0
  let len = hexStr.length
  if (len % 2 !== 0) {
    return null
  }
  len /= 2
  // eslint-disable-next-line no-array-constructor
  let hexArr = new Array()
  for (let i = 0; i < len; i++) {
    let s = hexStr.substr(pos, 2)
    let v = parseInt(s, 16)
    hexArr.push(v)
    pos += 2
  }
  return hexArr
}
module.exports = {
  bigNumberToString,
  hexToByteArray
}
