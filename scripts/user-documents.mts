import { z } from "zod";

import type { EncryptedEnvelope } from "./lib/user-types.mts";

// A raw users-production document. Only the fields the scripts rely on are checked: the audit
// looks for fields the Studio schema does not allow, and the reset-flag backup writes documents
// exactly as stored.
const userDocumentSchema = z.looseObject({
  _id: z.string(),
  _type: z.enum(["agentUser", "agencyUser"]),
  _rev: z.string().optional(),
});
export type RawUserDocument = z.output<typeof userDocumentSchema>;

const isRawUserDocument = (value: unknown): value is RawUserDocument =>
  userDocumentSchema.safeParse(value).success;

/** Returns the fetched documents themselves, not parsed copies, once each has the checked fields. */
export function readUserDocuments(value: unknown): RawUserDocument[] {
  if (!Array.isArray(value) || !value.every(isRawUserDocument)) {
    throw new Error("Unexpected user documents");
  }
  return value;
}

// Only the fields decryptPayload reads. Another shape is passed on as missing, so decryption
// fails as it did when those fields were read directly.
const envelopeSchema = z.object({
  version: z.literal(1),
  iv: z.string(),
  tag: z.string(),
  ciphertext: z.string(),
});

export function readEnvelope(value: unknown): EncryptedEnvelope | undefined {
  const parsed = envelopeSchema.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}

const crmSyncSchema = z.object({ lastErrorMessage: z.unknown().optional() });

export function hasOpenCrmErrorMessage(document: RawUserDocument): boolean {
  const crmSync = crmSyncSchema.safeParse(document.crmSync);
  return crmSync.success && crmSync.data.lastErrorMessage !== undefined;
}
