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

## OPEN QUESTION: the extension global `window.bew`

The library talks to the extension through the global **`window.bew`**. The name used by the Avatar wallet extension is
**still to be confirmed**. If the extension exposes a different global, this package will not find it (it polls for 11 seconds,
then throws `Unable to load PlugInWalletSDK, please check network`). Check which global the extension you target exposes; the fix is a
small rename in `lib/index.js` (the `window.bew` and bare `bew` references) plus the test constants.

## Known behaviours (pinned by tests)

- Needs a browser `window`; constructing it in Node throws a `ReferenceError`. The "give up" error is thrown from a timer callback, so it cannot be caught.
- `on()` adds a window `message` listener every call and cannot remove it; `init()` ignores its argument.
- The empty-`nonce` message says `{gasFee}`; the `gasFee` regex has an unescaped dot; `signTransaction` mutates the passed object.
- Licence: `package.json` declares ISC, while `LICENSE.upstream` contains the GPL-3 text (see `NOTICE`). Needs a decision from the package owner.

Tests: `npm test` (vitest, with a fake `window`).
