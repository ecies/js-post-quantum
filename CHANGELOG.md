# Changelog

## 0.0.4

- Bump dependencies
- Wipe the ML-KEM shared secret in `encrypt` and `decrypt` once it's used, best effort, including when decryption fails. The shared secret is the symmetric key, so it opens the payload without the receiver's secret key
- Use `sealPayload` and `openPayload` from `@ecies/ciphers` 0.2.8. The payload format doesn't change
  - With `aes-256-gcm`, `encrypt` and `decrypt` now refuse a `symmetricNonceLength` other than 12, 16 or 24. The type allows only 12 and 16, but a JavaScript caller could set any length

## 0.0.3

- Bump dependencies
- Add optional additional authenticated data (AAD) support to `encrypt` and `decrypt`

## 0.0.2

- Bump dependencies
- Bump emitted JavaScript target to ES2021

## 0.0.1

- First alpha release
