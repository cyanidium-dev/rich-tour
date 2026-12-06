import "server-only";

import { createHmac, hkdfSync } from "node:crypto";

const KEY_LENGTH = 32;
const KEY_SALT = Buffer.from("rich-tour/users-production/v1", "utf8");

let cachedKeys: { encryption: Buffer; lookup: Buffer; journal: Buffer } | undefined;

export class MissingMasterKeyError extends Error {}

function readMasterKey() {
  const encoded = process.env.USER_DATA_MASTER_KEY?.trim();
  if (!encoded) {
    throw new MissingMasterKeyError("USER_DATA_MASTER_KEY is required for encrypted user data");
  }

  const key = Buffer.from(encoded, "base64");
  if (key.length !== KEY_LENGTH) {
    throw new Error("USER_DATA_MASTER_KEY must be a base64-encoded 32-byte key");
  }

  return key;
}

function getKeys() {
  if (cachedKeys) return cachedKeys;

  const master = readMasterKey();
  const derive = (info: string) =>
    Buffer.from(hkdfSync("sha256", master, KEY_SALT, info, KEY_LENGTH));
  cachedKeys = {
    encryption: derive("payload-encryption"),
    lookup: derive("identity-lookup"),
    journal: derive("error-journal-encryption"),
  };

  return cachedKeys;
}

export function getUserPayloadKey() {
  return getKeys().encryption;
}

export function getIdentityLookupKey() {
  return getKeys().lookup;
}

export function getJournalKey() {
  return getKeys().journal;
}

export function normalizeUserIdentity(value: string) {
  return value.trim().toLowerCase();
}

export function getUserIdentityLookup(identity: string) {
  return createHmac("sha256", getIdentityLookupKey())
    .update(normalizeUserIdentity(identity), "utf8")
    .digest("hex");
}
