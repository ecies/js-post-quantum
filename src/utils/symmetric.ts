import { aes256gcm } from "@ecies/ciphers/aes";
import { xchacha20 } from "@ecies/ciphers/chacha";
import { type AEAD, openPayload, sealPayload } from "@ecies/ciphers/payload";
import { randomBytes } from "@noble/hashes/utils.js";

import type { NonceLength, SymmetricAlgorithm } from "../config.js";
import { XCHACHA20_NONCE_LENGTH } from "../consts.js";

export const symEncrypt = (
  algorithm: SymmetricAlgorithm,
  nonceLength: NonceLength, // aes-256-gcm only
  key: Uint8Array,
  plainText: Uint8Array,
  AAD?: Uint8Array
): Uint8Array => {
  const [aead, length] = _cipher(algorithm, nonceLength);
  // our payload format: pke || nonce || tag || cipherText
  return sealPayload(aead, key, randomBytes(length), plainText, AAD);
};

export const symDecrypt = (
  algorithm: SymmetricAlgorithm,
  nonceLength: NonceLength, // aes-256-gcm only
  key: Uint8Array,
  cipherText: Uint8Array,
  AAD?: Uint8Array
): Uint8Array => {
  const [aead, length] = _cipher(algorithm, nonceLength);
  return openPayload(aead, key, length, cipherText, AAD);
};

function _cipher(
  algorithm: SymmetricAlgorithm,
  nonceLength: NonceLength // aes-256-gcm only
): [aead: AEAD, nonceLength: 12 | 16 | 24] {
  if (algorithm === "aes-256-gcm") {
    return [aes256gcm, nonceLength];
  } else if (algorithm === "xchacha20") {
    return [xchacha20, XCHACHA20_NONCE_LENGTH];
  } else {
    throw new Error(`Unsupported symmetric cipher: ${algorithm}`);
  }
}
