import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

import { Config, decrypt, encrypt } from "../src";
import type { AsymmetricAlgorithm } from "../src/config";

const isWiped = (bytes: Uint8Array) => bytes.every((b) => b === 0);

// The ML-KEM shared secret is the symmetric key: with it, the payload opens without the
// receiver's secret key, so encrypt and decrypt must wipe it once they've used it
describe.each<AsymmetricAlgorithm>(["ml-kem-512", "ml-kem-768", "ml-kem-1024"])(
  "encrypt and decrypt wipe the shared secret on %s",
  (algorithm) => {
    const config = new Config();
    config.asymmetricAlgorithm = algorithm;
    const kem = config.asymmetricModule;
    const encapsulate = vi.spyOn(kem, "encapsulate");
    const decapsulate = vi.spyOn(kem, "decapsulate");
    const message = new TextEncoder().encode("hello world🌍");

    afterAll(() => {
      encapsulate.mockRestore();
      decapsulate.mockRestore();
    });

    beforeEach(() => {
      vi.clearAllMocks();
    });

    it("encrypt wipes the shared secret", () => {
      const { publicKey, secretKey } = kem.keygen();
      const publicKeyBefore = Uint8Array.from(publicKey);

      const payload = encrypt(publicKey, message, config);

      expect(encapsulate.mock.results).toHaveLength(1);
      expect(isWiped(encapsulate.mock.results[0].value.sharedSecret)).toBe(true);
      expect(publicKey).toStrictEqual(publicKeyBefore);
      expect(decrypt(secretKey, payload, config)).toStrictEqual(message);
    });

    it("decrypt wipes the shared secret and keeps the caller's key and payload", () => {
      const { publicKey, secretKey } = kem.keygen();
      const payload = encrypt(publicKey, message, config);
      const secretKeyBefore = Uint8Array.from(secretKey);
      const payloadBefore = Uint8Array.from(payload);
      vi.clearAllMocks();

      expect(decrypt(secretKey, payload, config)).toStrictEqual(message);

      expect(decapsulate.mock.results).toHaveLength(1);
      expect(isWiped(decapsulate.mock.results[0].value)).toBe(true);
      expect(secretKey).toStrictEqual(secretKeyBefore);
      expect(payload).toStrictEqual(payloadBefore);
    });

    it("decrypt wipes the shared secret even if the tag check fails", () => {
      const { publicKey, secretKey } = kem.keygen();
      const payload = encrypt(publicKey, message, config);
      payload[payload.length - 1] ^= 1;
      vi.clearAllMocks();

      expect(() => decrypt(secretKey, payload, config)).toThrow();

      expect(decapsulate.mock.results).toHaveLength(1);
      expect(isWiped(decapsulate.mock.results[0].value)).toBe(true);
    });
  }
);
