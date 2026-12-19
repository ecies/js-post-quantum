import { describe, expect, it } from "vitest";

import { Config, DEFAULT_CONFIG, decrypt, encrypt } from "../src";

const TEXT = "hello world🌍";
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const AAD = encoder.encode("entry-name");

describe("test encrypt and decrypt", () => {
  const msg = encoder.encode(TEXT);

  const run = (config: Config) => {
    const { secretKey, publicKey } = config.asymmetricModule.keygen();
    const encrypted = encrypt(publicKey, msg, config);
    const decrypted = decrypt(secretKey, encrypted, config);
    expect(decoder.decode(decrypted)).toBe(TEXT);

    const withAad = encrypt(publicKey, msg, config, AAD);
    expect(decrypt(secretKey, withAad, config, AAD)).toStrictEqual(msg);
    expect(() => decrypt(secretKey, withAad, config)).toThrow();
    expect(() =>
      decrypt(secretKey, withAad, config, encoder.encode("other-name"))
    ).toThrow();

    expect(withAad.length).toBe(encrypted.length);
    expect(() => decrypt(secretKey, encrypted, config, AAD)).toThrow();

    expect(decrypt(secretKey, encrypted, config, new Uint8Array())).toStrictEqual(msg);
    const withEmptyAad = encrypt(publicKey, msg, config, new Uint8Array());
    expect(decrypt(secretKey, withEmptyAad, config)).toStrictEqual(msg);

    const text = "entry-name" as unknown as Uint8Array;
    expect(() => encrypt(publicKey, msg, config, text)).toThrow();
    expect(() => decrypt(secretKey, withAad, config, text)).toThrow();
  };

  it("tests default", () => {
    const { secretKey, publicKey } = DEFAULT_CONFIG.asymmetricModule.keygen();
    expect(decrypt(secretKey, encrypt(publicKey, msg))).toStrictEqual(msg);
    run(DEFAULT_CONFIG);
  });

  it.each<[Config["asymmetricAlgorithm"], Config["symmetricAlgorithm"]]>([
    ["ml-kem-512", "aes-256-gcm"],
    ["ml-kem-512", "xchacha20"],
    ["ml-kem-768", "aes-256-gcm"],
    ["ml-kem-768", "xchacha20"],
    ["ml-kem-1024", "aes-256-gcm"],
    ["ml-kem-1024", "xchacha20"],
  ])("tests %s with %s", (asymmetricAlgorithm, symmetricAlgorithm) => {
    const config = new Config();
    config.asymmetricAlgorithm = asymmetricAlgorithm;
    config.symmetricAlgorithm = symmetricAlgorithm;
    run(config);
  });

  it.each<Config["symmetricAlgorithm"]>(["aes-256-gcm", "xchacha20"])(
    "tests error with %s",
    (symmetricAlgorithm) => {
      const config = new Config();
      config.symmetricAlgorithm = symmetricAlgorithm;
      const { secretKey: sk1 } = config.asymmetricModule.keygen();
      const { publicKey: pk2 } = config.asymmetricModule.keygen();
      const encrypted = encrypt(pk2, msg, config);

      const nodeCryptoError =
        "Unsupported state or unable to authenticate data|bad decrypt";
      // in browsers: noble's gcm, then its chacha20-poly1305
      const nobleCipherError = "aes/gcm: invalid ghash tag|invalid tag";
      const errorRegex = new RegExp(nodeCryptoError + "|" + nobleCipherError);
      expect(() => decrypt(sk1, encrypted, config)).toThrow(errorRegex);
    }
  );
});
