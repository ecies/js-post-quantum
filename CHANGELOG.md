# Changelog

## 0.0.4

- Wipe the ML-KEM shared secret in `encrypt` and `decrypt` once it's used, best effort, including when decryption fails. The shared secret is the symmetric key, so it opens the payload without the receiver's secret key

## 0.0.3

- Bump dependencies
- Add optional additional authenticated data (AAD) support to `encrypt` and `decrypt`

## 0.0.2

- Bump dependencies
- Bump emitted JavaScript target to ES2021

## 0.0.1

- First alpha release
