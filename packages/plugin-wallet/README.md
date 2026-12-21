# avatarlabs-js-plugin-wallet

Browser bridge to the wallet browser extension, for the AvatarLabs chain. Version 0.0.1.
See `NOTICE` for the licence files.

```js
const PlugInWalletSDK = require('avatarlabs-js-plugin-wallet')
const wallet = new PlugInWalletSDK()
wallet.connect({ message: 'Sign in to my dapp', icon: 'https://example.com/icon.png' })
wallet.on('connected', (e) => console.log(e))
wallet.signTransaction({ to, from, amount, gasFee, nonce })
```

## Extension global: `window.bew`

The library talks to the wallet extension through the global **`window.bew`**. The extension must expose its provider under that name. The package polls for it for 11 seconds, then throws `Unable to load PlugInWalletSDK, please check network`.

## Known behaviours (pinned by tests)

- Needs a browser `window`; constructing it in Node throws a `ReferenceError`. The "give up" error is thrown from a timer callback, so it cannot be caught.
- `on()` adds a window `message` listener every call and cannot remove it; `init()` ignores its argument.
- The empty-`nonce` message says `{gasFee}`; the `gasFee` regex has an unescaped dot; `signTransaction` mutates the passed object.
- Licence: `package.json` declares ISC, while `LICENSE.upstream` contains the GPL-3 text (see `NOTICE`). Both are kept as in the original package.

Tests: `npm test` (vitest, with a fake `window`).
