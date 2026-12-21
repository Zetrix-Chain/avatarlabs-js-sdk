# avatarlabs-js-transaction

Build, sign and submit transactions for the AvatarLabs chain (native coin AVTR). Version 0.0.1.
Uses `avatarlabs-js-account`, `avatarlabs-js-signer` and `avatarlabs-js-util`; the protobuf files in `lib/protobuf/` are generated. See `NOTICE`.

```js
const Transaction = require('avatarlabs-js-transaction')
const tx = new Transaction({ host: 'https://test-node.avatarlabs.si' })
tx.addOperation('payCoin', { to: destAddress, amount: '1000000' })
tx.buildTransaction({ sourceAddress, nonce: '1' }) // sets tx.blob and tx.hash
tx.signTransaction([privateKey])                   // sets tx.signatures
await tx.submitTransaction()                       // POST {host}/submitTransaction
```

Operations: `payCoin`, `payAsset`, `issueAsset`, `setMetadata`, `activateAccount`, `createContract`.
Defaults: `feeLimit` 300000, `gasPrice` 1000.

## Known behaviours (pinned by tests)

- `payAsset` with a non-zero `amount` and an `assetCode` throws `payAsset.setAmount is not a function` (the generated message has no amount field). Only the zero-amount form builds.
- `payCoin` without `amount` throws a raw `TypeError`; a missing `nonce` does too. A garbage `feeLimit` is encoded as 0, a missing destination or source address is accepted.
- `submitTransaction` does not check that a blob and signatures exist.
- `parseTransactionBlob` is a debug helper: it only `console.log`s and returns `undefined`.
- Uses the deprecated `new Buffer()` (Node prints `DEP0005`).
- Address format is not checked here; it comes from `avatarlabs-js-account`.

Tests: `npm test` (vitest, offline; HTTP is mocked).
