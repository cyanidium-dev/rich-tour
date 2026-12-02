import { randomBytes } from "node:crypto";
import { beforeAll, expect, it, vi } from "vitest";

import { decryptUserPayload, encryptUserPayload } from "./crypto";

vi.mock("server-only", () => ({}));

beforeAll(() => {
  vi.stubEnv("USER_DATA_MASTER_KEY", randomBytes(32).toString("base64"));
});

const payload = { login: "agency.fixture", password: { plain: "secret", hash: "hash" } };

it("decrypts what it encrypted for the same document", () => {
  const envelope = encryptUserPayload("agency.fixture", "agencyUser", payload);
  expect(decryptUserPayload("drafts.agency.fixture", "agencyUser", envelope)).toEqual(payload);
});

it.each(["iv", "tag", "ciphertext"] as const)(
  "throws a TypeError when the stored envelope has no %s, as Buffer.from did",
  (part) => {
    const { [part]: _missing, ...envelope } = encryptUserPayload(
      "agency.fixture",
      "agencyUser",
      payload,
    );
    expect(() => decryptUserPayload("agency.fixture", "agencyUser", envelope)).toThrow(TypeError);
  },
);

it("rejects an unknown payload version before reading the envelope", () => {
  expect(() =>
    decryptUserPayload("agency.fixture", "agencyUser", { _type: "encryptedUserPayload" }),
  ).toThrow("Unsupported encrypted user payload version: undefined");
});
