import "server-only";

import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

import type { EncryptedUserPayload as EncryptedUserPayloadDocument } from "@/shared/api";
import type { EncryptedUserPayload } from "@/shared/lib";
import { getUserPayloadKey } from "@/shared/lib/server";

export const USER_PAYLOAD_VERSION = 1 as const;

export type { EncryptedUserPayload } from "@/shared/lib";
export { getUserIdentityLookup, normalizeUserIdentity } from "@/shared/lib/server";

const IV_LENGTH = 12;

function publishedId(documentId: string) {
  return documentId.replace(/^drafts\./, "");
}

function getAdditionalData(documentId: string, documentType: string) {
  return Buffer.from(
    `rich-tour-user:${USER_PAYLOAD_VERSION}:${publishedId(documentId)}:${documentType}`,
    "utf8",
  );
}

export function encryptUserPayload<T extends object>(
  documentId: string,
  documentType: "agentUser" | "agencyUser",
  payload: T,
): EncryptedUserPayload {
  const encryption = getUserPayloadKey();
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv("aes-256-gcm", encryption, iv);
  cipher.setAAD(getAdditionalData(documentId, documentType));

  const ciphertext = Buffer.concat([
    cipher.update(JSON.stringify(payload), "utf8"),
    cipher.final(),
  ]);

  return {
    _type: "encryptedUserPayload",
    version: USER_PAYLOAD_VERSION,
    iv: iv.toString("base64"),
    ciphertext: ciphertext.toString("base64"),
    tag: cipher.getAuthTag().toString("base64"),
  };
}

export function decryptUserPayload<T extends object>(
  documentId: string,
  documentType: "agentUser" | "agencyUser",
  envelope: EncryptedUserPayloadDocument,
): T {
  if (envelope.version !== USER_PAYLOAD_VERSION) {
    throw new Error(`Unsupported encrypted user payload version: ${envelope.version}`);
  }

  const encryption = getUserPayloadKey();
  const { iv, tag, ciphertext } = envelope;
  // Buffer.from(undefined) threw a TypeError here before; the same error type, now with a clear message.
  if (iv === undefined || tag === undefined || ciphertext === undefined) {
    throw new TypeError("Encrypted user payload is incomplete");
  }
  const decipher = createDecipheriv("aes-256-gcm", encryption, Buffer.from(iv, "base64"));
  decipher.setAAD(getAdditionalData(documentId, documentType));
  decipher.setAuthTag(Buffer.from(tag, "base64"));

  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(ciphertext, "base64")),
    decipher.final(),
  ]).toString("utf8");

  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- данные прошли проверку тега AES-GCM; формат пишет только наш код
  return JSON.parse(plaintext) as T;
}
