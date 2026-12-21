# avatarlabs-js-web

Light-weight JS utility for the AvatarLabs chain (native coin AVTR). Version 0.0.1.

```js
const AvatarWeb = require('avatarlabs-js-web')
const web = new AvatarWeb({ host: 'https://test-node.avatarlabs.si' })

const account = web.AVTRAccount.generate() // address starts with AVTR
const info = await web.AVTRQuery.getAccountInfo(account.address)
```

Nodes: testnet `https://test-node.avatarlabs.si`, mainnet `https://node.avatarlabs.si`. `host` is required and is passed to `AVTRQuery` and `AVTRTransaction`.

## Properties

| Property | Package |
| --- | --- |
| `AVTRAccount` | `avatarlabs-js-account` |
| `AVTRSigner` | `avatarlabs-js-signer` |
| `AVTRQuery` | `avatarlabs-js-query` |
| `AVTRTransaction` | `avatarlabs-js-transaction` |
| `AVTRPlugInWallet` | `avatarlabs-js-plugin-wallet` |
| `AVTRUnit` | `avatarlabs-js-unit` |

## Dependencies

`avatarlabs-js-web` is built on the sibling `avatarlabs-js-*` packages of this monorepo (`account`, `signer`, `transaction`,
`query`, `unit`, `plugin-wallet`).

## Known behaviours

`new AvatarWeb()` without options throws a `TypeError`. The private key keeps the `priv...` format; see `avatarlabs-js-account` for key and address details.

## Tests

`npm test` runs offline vitest tests (shape, wiring, host passthrough). A live smoke test against `https://test-node.avatarlabs.si` runs only with `AVATAR_LIVE=1`.
