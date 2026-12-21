# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [0.0.1] - 2026-12-21

Initial release of the AvatarLabs JS SDK for the AvatarLabs chain (native coin AVTR).

### Added
- npm-workspaces monorepo (private root) with nine packages, all at 0.0.1: `avatarlabs-sjcl`, `avatarlabs-js-account`, `avatarlabs-js-util`, `avatarlabs-js-signer`, `avatarlabs-js-transaction`, `avatarlabs-js-query` (class `AvatarQuery`), `avatarlabs-js-unit`, `avatarlabs-js-plugin-wallet` and `avatarlabs-js-web` (class `AvatarWeb`, with `AVTRAccount`, `AVTRSigner`, `AVTRQuery`, `AVTRTransaction`, `AVTRPlugInWallet`, `AVTRUnit`).
- Addresses are `AVTR3...` (38 characters): head bytes `0F E8 C7` + version `60`, as decoded from live AVTR addresses, used by both address creation and `isAddress`. Addresses with any other head are rejected.
- Public key prefix (`b001...`) and address derivation are verified against the live Avatar testnet: signature public keys of on-chain transactions are valid and derive the transaction `source_address` (opt-in test, `AVATAR_LIVE=1`). The private key uses the `priv...` format (bytes `DA 37 9F` + version) by decision.
- `avatarlabs-sjcl` ships `sjcl.js` as-is (a test pins its SHA-256); it must not be rebuilt, because the base58 alphabet in the `core/` sources differs from the one in the shipped build. Credit and licence (BSD-2-Clause OR GPL-2.0-only) in `NOTICE` and `LICENSE.txt`.
- Test suites: SJCL suite against the shipped build, base58 golden test, characterization tests for every package (offline, HTTP mocked, fake `window`), address and account edge-case tests, offline `AvatarWeb` tests, a live testnet smoke test and on-chain key/address check (only with `AVATAR_LIVE=1`), and a root naming-consistency test over `npm pack` contents and the installed production tree.
- `npm run test:coverage` (root and per workspace) with v8 coverage and a floor about 5 points under the measured values.
- Tests run with vitest (Node 22.12 or newer).

### Known behaviours (pinned by tests, not changed)
- `payAsset` with a non-zero amount and an asset code throws (`setAmount is not a function`); `payCoin`/`buildTransaction` without amount/nonce throw raw `TypeError`s; a garbage `feeLimit` is encoded as 0; `parseTransactionBlob` only `console.log`s; `submitTransaction` does not check that a blob and signatures exist.
- The signer hex-decodes messages leniently (`'3'` signs the empty message) and stringifies numbers.
- Unit helpers return `false` for gas-shaped string amounts.
- A wrong keystore password does not throw: `importAccountKeystore` returns `null` (AES-CTR is unauthenticated). `privateKeyFromMnemonicCode` does not validate the mnemonic. `isAddress` checks head and checksum but not length.
- `AVTRQuery.getHello()` requests `/hello?undefined`; query parameters are not URL-encoded.
- `new AvatarWeb()` without options throws a `TypeError`.

### Open questions
- `avatarlabs-js-plugin-wallet` uses the extension global `window.bew`; the name used by the Avatar wallet extension is still to be confirmed.
- `avatarlabs-js-plugin-wallet` declares ISC in `package.json` but includes a GPL-3 licence text (`LICENSE.upstream`); which applies is still to be decided by the package owner.

### Not yet done
- Not published to an npm registry yet; install from this repository.
