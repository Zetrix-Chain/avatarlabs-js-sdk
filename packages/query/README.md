# avatarlabs-js-query

Node (HTTP) queries for the AvatarLabs chain. Version 0.0.1.
The class is `AvatarQuery`. See `NOTICE`.

```js
const AvatarQuery = require('avatarlabs-js-query')
const query = new AvatarQuery({ host: 'https://test-node.avatarlabs.si' })
const info = await query.getAccountInfo(address)
```

Methods: `getBlockInfo(seq)`, `getAccountInfo(address)`, `getTransactionByHash(hash)`, `getLatestTxs(limit)`,
`getNonceByAddress(address)` (0 for an unactivated account), `getModulesStatus()`, `getHello()`, `getTransactionFromBlob(blob)`,
`callContract(json)`, `multiQuery(json)`, `estimateTxFee(json)` (throws `Estimate the fee failed` when `error_code` is not 0).

Nodes: testnet `https://test-node.avatarlabs.si`, mainnet `https://node.avatarlabs.si`.

## Known behaviours (pinned by tests)

- There is no `getMetadata`, `getBalance`, `getNonce`, `getLatestInfo`, `getValidators` or `sendTransaction` method and no `timeout` option.
- `getHello()` requests `/hello?undefined`. Parameters are not URL-encoded. Without `host` the URL is `undefined/...`.
- Uses native `fetch` (Node >= 18). A non-2xx response rejects with `StatusCodeError` (`statusCode`, `error`); a 2xx response with invalid JSON rejects with `SyntaxError`.

Tests: `npm test` (vitest, HTTP mocked).
