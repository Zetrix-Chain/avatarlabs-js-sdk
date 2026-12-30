'use strict'

// Child process for generate-random.test.js: fix Math.random and Date to the same state in every
// run before the library loads, then print one generated private key.
let state = 0x1234abcd
Math.random = function seededRandom () {
  state ^= state << 13; state >>>= 0
  state ^= state >>> 17
  state ^= state << 5; state >>>= 0
  return state / 4294967296
}

const FIXED_EPOCH = 1700000000000
const RealDate = Date
function PinnedDate (...args) {
  return args.length ? new RealDate(...args) : new RealDate(FIXED_EPOCH)
}
PinnedDate.now = () => FIXED_EPOCH
PinnedDate.prototype = RealDate.prototype
global.Date = PinnedDate

const account = require('../../lib')
process.stdout.write(JSON.stringify({ privateKey: account.generate().privateKey }))
