import { z } from "zod";

import { ScriptError } from "./lib/script-error.mts";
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
    throw new ScriptError("Unexpected user documents");
  }
  return value;
}

// Non-string envelopes are intentionally unreadable here: the site, Studio and scripts write
// strings, and Studio cannot decrypt byte arrays. The site's Buffer.from can still read them.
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
