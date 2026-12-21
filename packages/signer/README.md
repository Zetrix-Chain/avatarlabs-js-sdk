# avatarlabs-js-signer

Ed25519 sign / verify for the AvatarLabs chain. Version 0.0.1.
Uses `avatarlabs-js-account` and `avatarlabs-sjcl`, and a vendored TweetNaCl build (`lib/vendor/nacl.js`). See `NOTICE`.

```js
const account = require('avatarlabs-js-account')
const signer = require('avatarlabs-js-signer')

const { privateKey, publicKey } = account.generate()
const signature = signer.sign('0a1b2c', privateKey) // 128 hex chars
signer.verify('0a1b2c', signature, publicKey) // true
```

The message is a **hex string** (the lib does `Buffer.from(message, 'hex')`), typically a transaction blob.

## Known behaviours (pinned by tests)

- Non-hex or odd-length messages are silently truncated by `Buffer.from(.., 'hex')`: `'3'` signs the empty message and `'123'` signs the same bytes as `'12'`.
- A numeric message is stringified rather than rejected. An `undefined` message throws a raw Buffer `TypeError`.
- Private/public key formats come from `avatarlabs-js-account` (see that package).

Tests: `npm test` (vitest).
