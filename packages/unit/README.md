# avatarlabs-js-unit

Unit conversion helpers for the AvatarLabs chain. Version 0.0.1.
See `NOTICE` for the licence.

```js
const unit = require('avatarlabs-js-unit')
unit.gasToUGas('1.5')   // '1500000'  (x 10^6, up to 6 decimals)
unit.uGasToGas('123')   // '0.000123'
unit.unitWithDecimals(1, 6)    // '1000000'
unit.unitUnWithDecimals(123, 2) // '1.23'
```

## Known behaviours (pinned by tests)

- `unitWithDecimals` / `unitUnWithDecimals` return `false` for any **string** amount that looks like a valid gas value (e.g. `'100'`); numbers work. Invalid input gives `'NaN'` or `false`, not an error.
- Scaling is 10^6 for the gas helpers and `unitWithDecimals(100.002, 5)` is `'10000200'`; the tests pin these values.

Tests: `npm test` (vitest).
