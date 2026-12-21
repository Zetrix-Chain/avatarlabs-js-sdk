# avatarlabs-js-account

Account utilities (key pairs, addresses, keystores, mnemonics) for the AvatarLabs chain (native coin AVTR). Version 0.0.1.

```js
const account = require('avatarlabs-js-account')
const { address, privateKey, publicKey } = account.generate()
account.isAddress(address) // true
```

## Addresses

Addresses are `AVTR3...` (38 characters): base58 of `0F E8 C7` + version `60` + the last 20 bytes of
SHA-256(public key) + a 4-byte double-SHA-256 checksum. These bytes were decoded from live AVTR addresses
(e.g. `AVTR3RLchSsN7hAPsvDhxXXR52GrCwvjTaXyQZ`). Both `generate()`/`publicToAddress()` and `isAddress()` use them.
Addresses with any other head (for example `ZTX...`) are rejected.

## Key prefixes

The public key prefix (`b001...`) and the address derivation are verified against the live Avatar testnet: the signature
public keys of on-chain transactions are accepted by `isPublicKey` and derive the transaction's `source_address` through
`publicToAddress` (see `test/live-testnet.test.js`, run with `AVATAR_LIVE=1`). The private key keeps the `priv...` format
(bytes `DA 37 9F` + version) by decision.

## Notes

- Depends on `avatarlabs-sjcl` (this monorepo), which ships a fixed base58 alphabet; see its README.
- Known behaviours: `isAddress` checks the head and checksum but not the length; a wrong keystore password returns `null` rather than throwing.
- Tests: `npm test` (vitest).
