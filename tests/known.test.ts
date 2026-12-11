import { concatBytes, hexToBytes } from "@noble/hashes/utils.js";
import { describe, expect, it } from "vitest";

import { Config, decrypt } from "../src";

const TEXT = new TextEncoder().encode("hello world🌍");
const AAD = new TextEncoder().encode("entry-name");
const KEY_SEED = new Uint8Array(64).fill(0x44);
const KEM_CIPHER_TEXT = hexToBytes(
  "93ddd467a5a2772eeec540d2bd0e9bde63998bb16b2911cf65d30d5d33bcc3c3" +
    "cfbc243b662cc47c635b07dfeb9899ea2cc006eb92b75c4b4068f706a0f16bad" +
    "6a9e4f6c3d6aa0a713f077111f601b81636e621e91bc7ce53a23ed1e49539331" +
    "734aa5616a55252260499f740f7445166575c233ddb51b8acf0aa2a456884260" +
    "c6b9b31915a7f388ff1708733a4176a9a915ee9c31855d7dcfc6218c394dbb39" +
    "859b0a0d85307ff1f3462b15aa1692e8a1312df8eb5008653b65f594787600ec" +
    "78f66c1311173882b4839c289d144d2aff751cbc019f0454fca3e953a98974cf" +
    "b4d44be8a1a09d21e5b8c732df41ff233976beb7a9165eaaa31037099d3f1082" +
    "0a853d109dbe93a3a29b3f5f89673583762fd7445f9adea794b37916e38067a4" +
    "a133bd923433338d49e5b101e216f30c712a008e1e9a390c3a2a115a82a08259" +
    "02ba8b5428f8bc92c67f12b7a6b2ed93fa7c6e1b7f1fc9a0f552072ccf9b9eac" +
    "cc0d93f6c0fa9544f545f5960439fc042a9b5f3563ae370834e2dacc76d43f33" +
    "47d52753b760021e6b5a3bffe47fc471f35df4ebf24787c97230efcdc4d74e71" +
    "cf5317211824347b5acdcc2da16c65e37f9a6d6e8c35286ed918566ad18e46bf" +
    "43219484e0814f24c2ca5a02ea551ec6461db9059a72c6505ca11300071a2354" +
    "7df93614bcd85c5c164e48a2229c7523d5d0f34750f65021dc54a5327d2303db" +
    "5c8f8814498db26c15a5afffb41f81c8487faeb90e1ddfd8efd94d29afe3488c" +
    "134e98c4dc6bf3d222387dc3d34ae9673e8106fcbbb680fd9243de129371a6db" +
    "fed5b77c806360c99562c304bbe0f54c2f48c10f89ef30a03fa7a4f63c011c0e" +
    "620c0985f63694e39c24d5bc216bccf5b649ab786184c30ccd6c0e5b6e0ce39a" +
    "4ac93e5516351ef2ffff4fcd638cc5671f267d2c6c5e6c121bd445d4ce98cae8" +
    "c5f35e9bb599585cc06be9b652fa4f516e3c91345f0a2f30942bf211b0a0f100" +
    "540a1eaf0883275b6a05ee55753e3b3be938f8e9f2b5e8fda71fe04468192e13" +
    "41ec821fa47ed4bf13d39957f030e3c1f45e5b4037981f89f11b074c65011139" +
    "2afecededb8421419e249da5fb2b510e2f5caefcabf73b456781e53c1eb429c2" +
    "b73e8ad426578d0f91e7cbb445d1d113106f1e7a9c51fc8388148705124e4281" +
    "2649b0b5a4547ec1d12f915f363bf3095b602d8b8dea85f81eb7b57324b7d8d7" +
    "9b87962f52218b1319c7df6e53e9ffdd731fcc25352154dac6cbe57bd44f166f" +
    "2492c9bb2a1fa3c8d5f6b8e07af14b2bf2aee9f8ea42881cacea1410deb9f78c" +
    "5cc5702e6585a74d27943c043d3dc4c002966df7a92f0a74e53dbd792d946830" +
    "9e01cc5ea497da1aa835ff839e123fb7d3d952842a8e1cb94ad6a4a9284016ac" +
    "44ec79ca1714911c9a615c5bf7e7b349e44376e43a1ab8dbf8f5a35ece3f4b82" +
    "31dd306bfb6125fc4b96341b01b2d7daa971974e5b1777217141a3d65a2b2a4e" +
    "57208d4d1c358e47682ee871d6c01c033cb196f331a4c5e0ac27d0ba7eac1d2b"
);

interface TestVector {
  name: string;
  algorithm: "aes-256-gcm" | "xchacha20";
  nonceLength: 12 | 16;
  symmetric: string;
}

const vectors: TestVector[] = [
  {
    name: "aes-256-gcm (16-byte nonce)",
    algorithm: "aes-256-gcm",
    nonceLength: 16,
    symmetric:
      "6464646464646464646464646464646415bf68e193c60583a4a121998106b5d718e7078b29d271a1ccff18ffba5542",
  },
  {
    name: "aes-256-gcm (12-byte nonce)",
    algorithm: "aes-256-gcm",
    nonceLength: 12,
    symmetric:
      "7474747474747474747474746247948b0c2d2ac3bda8e785dab3a6aafba778aaf8c4f8f6bdc6e9a83dcb21",
  },
  {
    name: "xchacha20",
    algorithm: "xchacha20",
    nonceLength: 16,
    symmetric:
      "8484848484848484848484848484848484848484848484840e3324d977a0dff2180e3cd4f7bf33c7196ba8763351481470c9a31d88061d",
  },
];

describe.each(vectors)("test known payload with AAD: $name", (vector) => {
  it("decrypts", () => {
    const config = new Config();
    config.symmetricAlgorithm = vector.algorithm;
    config.symmetricNonceLength = vector.nonceLength;
    const { secretKey } = config.asymmetricModule.keygen(KEY_SEED);
    const encrypted = concatBytes(KEM_CIPHER_TEXT, hexToBytes(vector.symmetric));

    expect(decrypt(secretKey, encrypted, config, AAD)).toStrictEqual(TEXT);
    expect(() => decrypt(secretKey, encrypted, config)).toThrow();
    expect(() =>
      decrypt(secretKey, encrypted, config, new TextEncoder().encode("other-name"))
    ).toThrow();
  });
});
