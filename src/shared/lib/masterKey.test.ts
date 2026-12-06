import { createHmac, hkdfSync } from "node:crypto";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const master = Buffer.alloc(32, 7);
const salt = "rich-tour/users-production/v1";

function derive(info: string) {
  return Buffer.from(hkdfSync("sha256", master, salt, info, 32));
}

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("USER_DATA_MASTER_KEY", ` ${master.toString("base64")} `);
});

afterEach(() => vi.unstubAllEnvs());

it("keeps user key derivation and identity HMAC and derives a distinct journal key", async () => {
  const keys = await import("./server");
  const lookup = derive("identity-lookup");
  const identity = "fixture@example.invalid";
  const hmac = createHmac("sha256", lookup).update(identity).digest("hex");

  expect(keys.getUserPayloadKey()).toEqual(derive("payload-encryption"));
  expect(keys.getIdentityLookupKey()).toEqual(lookup);
  expect(keys.getUserIdentityLookup(" Fixture@EXAMPLE.INVALID ")).toBe(hmac);
  expect(keys.getJournalKey()).toEqual(derive("error-journal-encryption"));
  expect(keys.getJournalKey()).not.toEqual(keys.getUserPayloadKey());
  vi.stubEnv("USER_DATA_MASTER_KEY", "");
  expect(keys.getUserIdentityLookup(identity)).toBe(hmac);
});

it.each([
  ["", "USER_DATA_MASTER_KEY is required for encrypted user data"],
  ["AQ==", "USER_DATA_MASTER_KEY must be a base64-encoded 32-byte key"],
])("preserves validation failures for an invalid master key", async (value, message) => {
  vi.stubEnv("USER_DATA_MASTER_KEY", value);
  const { getUserPayloadKey } = await import("./server");
  expect(() => getUserPayloadKey()).toThrow(message);
});
