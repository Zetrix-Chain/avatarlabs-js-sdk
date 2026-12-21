# avatarlabs-sjcl

Stanford Javascript Crypto Library (SJCL) for the AvatarLabs SDK. Version 0.0.1.
Contains [bitwiseshiftleft/sjcl](https://github.com/bitwiseshiftleft/sjcl) (BSD-2-Clause OR GPL-2.0-only); see `NOTICE`.

```js
const sjcl = require('avatarlabs-sjcl')
sjcl.codec.base58.encode([0x0f, 0xe8, 0xc7, 0x60])
```

## `sjcl.js` is shipped as-is. Do not rebuild it.

`sjcl.js` is a pre-built bundle (a test pins its SHA-256).
**Do not run `make`/`configure` to regenerate it.** The SJCL source `core/codecBase58.js`
uses a different base58 alphabet (`123456789AbCDEFGHJKLMNPQRSTuVWXYZaBcdefghijkmnopqrstUvwxyz`) than
the shipped build (the standard Bitcoin alphabet `123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz`).
Addresses and private keys are base58 strings, so a rebuilt `sjcl.js` would encode and decode them differently.
The `core/` sources, `Makefile`, demo, bower and travis files are therefore not included in this package.

The shipped build contains only: `aes`, `bitArray`, `ccm`, `ocb2`, `gcm`, `hmac`, `pbkdf2`, `scrypt`, `sha256`,
`json` and the `hex`, `bytes`, `base32`, `base58`, `base64`, `utf8String` codecs. There is no `bn`, `ecc`, `sha1`,
`sha512`, `ripemd160` or `srp`.

## Tests

`npm test` (vitest) runs the SJCL suite (`test/run_tests_node.js`) against the shipped `sjcl.js`, one
module group at a time (aes, bitArray, ccm, ocb2, gcm, hmac, pbkdf2, scrypt, sha256 including long and huge messages,
json), plus a base58 golden test and a byte-identity check. Tests for modules that are not in the shipped
build are deliberately not vendored.

## License

`(BSD-2-Clause OR GPL-2.0-only)`, see `LICENSE.txt`. Author: bitwiseshiftleft.
