# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [0.0.2] - 2026-12-30

### Security
- Key generation now always uses the platform's cryptographically secure random generator, and throws if none is available (`avatarlabs-js-account`, `avatarlabs-js-signer`). Upgrading to 0.0.2 is recommended.
- `avatarlabs-js-account` and `avatarlabs-js-signer` declare `"browser": { "crypto": false }`, so browser bundlers do not need a Node `crypto` polyfill for the vendored `nacl`.

## [0.0.1] - 2026-12-21

Initial release of the AvatarLabs JS SDK for the AvatarLabs chain (native coin AVTR).

### Added
- npm-workspaces monorepo (private root) with nine packages, all at 0.0.1: `avatarlabs-sjcl`, `avatarlabs-js-account`, `avatarlabs-js-util`, `avatarlabs-js-signer`, `avatarlabs-js-transaction`, `avatarlabs-js-query` (class `AvatarQuery`), `avatarlabs-js-unit`, `avatarlabs-js-plugin-wallet` and `avatarlabs-js-web` (class `AvatarWeb`, with `AVTRAccount`, `AVTRSigner`, `AVTRQuery`, `AVTRTransaction`, `AVTRPlugInWallet`, `AVTRUnit`).
- Addresses are `AVTR3...` (38 characters): head bytes `0F E8 C7` + version `60`, as decoded from live AVTR addresses, used by both address creation and `isAddress`. Addresses with any other head are rejected.
- Public key prefix (`b001...`) and address derivation are verified against the live Avatar testnet: signature public keys of on-chain transactions are valid and derive the transaction `source_address` (opt-in test, `AVATAR_LIVE=1`). The private key uses the `priv...` format (bytes `DA 37 9F` + version).
- `avatarlabs-sjcl` ships `sjcl.js` as-is (a test pins its SHA-256); it must not be rebuilt, because the base58 alphabet in the `core/` sources differs from the one in the shipped build. Credit and licence (BSD-2-Clause OR GPL-2.0-only) in `NOTICE` and `LICENSE.txt`.
- Test suites: SJCL suite against the shipped build, base58 golden test, characterization tests for every package (offline, HTTP mocked at `fetch`, fake `window`), address and account edge-case tests, keystore golden vectors, offline `AvatarWeb` tests, a live testnet smoke test and on-chain key/address check (only with `AVATAR_LIVE=1`), a root naming-consistency test over `npm pack` contents and the installed production tree, and a dependency-hygiene test.
- `npm run test:coverage` (root and per workspace) with v8 coverage and a floor about 5 points under the measured values.
- Tests run with vitest (Node 22.12 or newer).

### Dependencies
- `crypto-js` is 4.2.0 and is declared only by `avatarlabs-js-account`. Keystores are byte-compatible with those produced by crypto-js 3.3.0: fixed-vector tests (`packages/account/test/keystore-golden.test.js`) pass unchanged.
- `avatarlabs-js-query` and `avatarlabs-js-transaction` make HTTP calls with native `fetch` (Node >= 18, declared in `engines`); the deprecated `request` / `request-promise` client is not used. A non-2xx response rejects with `StatusCodeError` (`statusCode`, and `error` holding the parsed body, or the text if it is not JSON). A 2xx response whose body is not valid JSON rejects with `SyntaxError`.
- `avatarlabs-js-transaction` declares no unused dependencies (hashing uses `node:crypto`).

### Known advisories
- `npm audit --omit=dev` reports 3 low-severity findings and nothing moderate or higher: `bip32`, `tiny-secp256k1` and `elliptic` (through `avatarlabs-js-account`). No non-breaking fix exists; a fix requires a breaking upgrade of `bip32`.

### Known behaviours (pinned by tests, not changed)
- `payAsset` with a non-zero amount and an asset code throws (`setAmount is not a function`); `payCoin`/`buildTransaction` without amount/nonce throw raw `TypeError`s; a garbage `feeLimit` is encoded as 0; `parseTransactionBlob` only `console.log`s; `submitTransaction` does not check that a blob and signatures exist.
- The signer hex-decodes messages leniently (`'3'` signs the empty message) and stringifies numbers.
- Unit helpers return `false` for gas-shaped string amounts.
- A wrong keystore password does not throw: `importAccountKeystore` returns `null` (AES-CTR is unauthenticated). `privateKeyFromMnemonicCode` does not validate the mnemonic. `isAddress` checks head and checksum but not length.
- `AVTRQuery.getHello()` requests `/hello?undefined`; query parameters are not URL-encoded.
- `new AvatarWeb()` without options throws a `TypeError`.

### Notes
- `avatarlabs-js-plugin-wallet` uses the extension global `window.bew`.
- `avatarlabs-js-plugin-wallet` declares ISC in `package.json` and also contains a GPL-3 licence text file (`LICENSE.gpl3`); see its `NOTICE`.
