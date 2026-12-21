# avatarlabs-js-util

Small helpers for the AvatarLabs JS SDK. Version 0.0.1.
See `NOTICE` for the licence.

```js
const { bigNumberToString, hexToByteArray } = require('avatarlabs-js-util')

bigNumberToString({ a: new BigNumber('1234567'), b: [2] }) // { a: '1234567', b: ['2'] }
hexToByteArray('00ff10') // [0, 255, 16]
```

- `bigNumberToString(obj, base = 10)`: recursively turns BigNumbers and numbers into strings. Plain objects are mutated in place, arrays are copied.
- `hexToByteArray(hex)`: byte values of an even-length hex string, `null` for odd length.

## Known behaviours (pinned by tests)

`hexToByteArray` does not validate hex digits (`'zz'` gives `[NaN]`) and throws a `TypeError` for non-strings.

Tests: `npm test` (vitest).
