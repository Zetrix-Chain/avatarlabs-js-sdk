# AvatarLabs JS SDK

npm-workspaces monorepo for the AvatarLabs chain (native coin AVTR). Version 0.0.1.
JavaScript SDK packages for accounts, signing, transactions, queries and wallet integration on the AvatarLabs chain.

| Package | Directory | Purpose |
| --- | --- | --- |
| `avatarlabs-sjcl` | `packages/sjcl` | Crypto library (AES, SHA-256, base58, ...) |
| `avatarlabs-js-account` | `packages/account` | Key pairs, addresses, keystores, mnemonics |
| `avatarlabs-js-util` | `packages/util` | Small helpers |
| `avatarlabs-js-signer` | `packages/signer` | Ed25519 sign / verify |
| `avatarlabs-js-transaction` | `packages/transaction` | Build, sign and submit transactions |
| `avatarlabs-js-query` | `packages/query` | Node HTTP queries (`AvatarQuery`) |
| `avatarlabs-js-unit` | `packages/unit` | Unit conversion helpers |
| `avatarlabs-js-plugin-wallet` | `packages/plugin-wallet` | Browser bridge to the wallet extension |
| `avatarlabs-js-web` | `packages/web` | All-in-one entry point (`AvatarWeb`) |

**Notes**
- Addresses are `AVTR3...` (38 chars); head bytes `0F E8 C7` + version `60`.
- The public key prefix (`b001...`) and the address derivation are verified against the live Avatar testnet (`AVATAR_LIVE=1`, see `packages/account/test/live-testnet.test.js`). The private key keeps the `priv...` format by decision.
- `packages/sjcl/sjcl.js` is shipped as-is and must not be rebuilt (its base58 alphabet differs from the one in the `core/` sources).
- Nodes: testnet https://test-node.avatarlabs.si, mainnet https://node.avatarlabs.si.
- `avatarlabs-js-plugin-wallet` talks to the extension global `window.bew`; the name used by the Avatar wallet extension is still to be confirmed, see its README.
- The packages are not yet published to the npm registry; until then, install from this repository.

## Development

```
npm ci
npm test              # root naming-consistency test, then every workspace
npm test -ws          # workspaces only
AVATAR_LIVE=1 npm test -w avatarlabs-js-web   # adds the live testnet smoke test (read-only calls)
AVATAR_LIVE=1 npm test -w avatarlabs-js-account # checks on-chain public keys and addresses against the testnet (read-only calls)
npm run test:coverage # v8 coverage for every package except sjcl (text + lcov in packages/*/coverage)
```

Test layout: `packages/account/test` (addresses, characterization, edge cases, opt-in live testnet check), `packages/{util,signer,transaction,query,unit,plugin-wallet}/test` (characterization tests, offline: HTTP mocked, fake `window`), `packages/web/test` (AvatarWeb wiring, signer, offline transaction build/sign, query with mocked HTTP), `packages/sjcl/test` (SJCL suite against the shipped build, base58). Coverage excludes the vendored `sjcl.js` and `nacl` and the generated `lib/protobuf`; the `test:coverage` run enforces a floor ~5 points below the measured values (see each `vitest.config.mjs`).

Running the tests requires Node 22.12 or newer (vitest 5); CI runs Node 22 and 24.
