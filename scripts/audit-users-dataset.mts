import { createClient } from "@sanity/client";

import { getUserDisplayFields } from "../src/shared/lib/user-display.ts";
import { hasLegacyPasswordResetFlag } from "./lib/password-reset-flag.mts";
import { decryptPayload, getIdentityLookup } from "./lib/user-crypto.mts";
import {
  hasOpenCrmErrorMessage,
  readEnvelope,
  readUserDocuments,
  type RawUserDocument,
} from "./user-documents.mts";

const projectId = process.env.SANITY_PROJECT_ID;
const dataset = process.env.SANITY_USERS_DATASET || "users-production";
const token = process.env.SANITY_API_TOKEN;
if (!projectId || !token) {
  throw new Error("SANITY_PROJECT_ID and SANITY_API_TOKEN are required");
}

const client = createClient({
  projectId,
  dataset,
  apiVersion: process.env.SANITY_API_VERSION || "2025-04-26",
  token,
  useCdn: false,
  perspective: "raw" as const,
});
let documents: RawUserDocument[];
try {
  // A response of another shape takes the same path as a failed request.
  documents = readUserDocuments(
    await client.fetch<unknown>('*[_type in ["agentUser", "agencyUser"]]'),
  );
} catch {
  throw new Error(
    "Sanity user dataset audit could not fetch documents; check connection and credentials.",
  );
}
const forbiddenOpenFields = [
  "login",
  "password",
  "passwordHash",
  "agencyCrmId",
  "crmId",
  "legalAgencyName",
  "marketingAgencyName",
  "agencyEdrpou",
  "agencyCity",
  "agencyLegalAddress",
  "agencyEmail",
  "agencyPhone",
  "mainOfficeEmail",
];
const agentOpenFields = [
  "email",
  "companyName",
  "legalCompanyName",
  "phone",
  "edrpou",
  "city",
  "site",
  "taxForm",
];

const report = {
  dataset,
  totalDocuments: documents.length,
  agentDocuments: 0,
  agencyDocuments: 0,
  readableEncryptedPayloads: 0,
  unreadableEncryptedPayloads: 0,
  invalidIdentityLookups: 0,
  missingPasswordPairs: 0,
  invalidBcryptFormats: 0,
  legacyPasswordResetFlags: 0,
  missingDisplayFields: 0,
  mismatchedDisplayFields: 0,
  invalidDisplaySources: 0,
  documentsWithOpenSensitiveFields: 0,
  agentsMissingOpenEmail: 0,
  agentsMissingOpenCompanyName: 0,
  agentsWithLegacyDisplayFields: 0,
  documentsWithOpenCrmErrorMessage: 0,
};

for (const document of documents) {
  if (document._type === "agentUser") report.agentDocuments += 1;
  if (document._type === "agencyUser") report.agencyDocuments += 1;
  if (
    forbiddenOpenFields.some((field) => document[field] !== undefined) ||
    (document._type !== "agentUser" &&
      agentOpenFields.some((field) => document[field] !== undefined))
  ) {
    report.documentsWithOpenSensitiveFields += 1;
  }
  if (document._type === "agentUser") {
    if (typeof document.email !== "string" || !document.email.trim())
      report.agentsMissingOpenEmail += 1;
    if (typeof document.companyName !== "string" || !document.companyName.trim())
      report.agentsMissingOpenCompanyName += 1;
    if (document.displayName !== undefined || document.displayIdentity !== undefined)
      report.agentsWithLegacyDisplayFields += 1;
  }
  if (hasOpenCrmErrorMessage(document)) {
    report.documentsWithOpenCrmErrorMessage += 1;
  }

  try {
    const payload = decryptPayload(
      document._id,
      document._type,
      readEnvelope(document.encryptedPayload),
    );
    report.readableEncryptedPayloads += 1;
    const identity =
      document._type === "agentUser" && typeof document.email === "string"
        ? document.email
        : document._type === "agentUser"
          ? payload.email
          : payload.login;
    if (
      typeof identity !== "string" ||
      ((document._type !== "agentUser" || !document.email) &&
        document.identityLookup !== getIdentityLookup(identity))
    ) {
      report.invalidIdentityLookups += 1;
    }
    try {
      const expected = getUserDisplayFields(
        document._type,
        document._type === "agentUser"
          ? {
              ...payload,
              ...Object.fromEntries(
                agentOpenFields
                  .filter((field) => document[field] !== undefined)
                  .map((field) => [field, document[field]]),
              ),
            }
          : payload,
      );
      if (document._type !== "agentUser" && (!document.displayName || !document.displayIdentity)) {
        report.missingDisplayFields += 1;
      } else if (
        document._type !== "agentUser" &&
        (document.displayName !== expected.displayName ||
          document.displayIdentity !== expected.displayIdentity)
      ) {
        report.mismatchedDisplayFields += 1;
      }
    } catch {
      report.invalidDisplaySources += 1;
    }
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- The audit counts older decrypted records with a missing password pair.
    if (!payload.password?.plain || !payload.password?.hash) {
      report.missingPasswordPairs += 1;
    } else if (!/^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(payload.password.hash)) {
      report.invalidBcryptFormats += 1;
    }
    if (hasLegacyPasswordResetFlag(payload)) report.legacyPasswordResetFlags += 1;
  } catch {
    report.unreadableEncryptedPayloads += 1;
  }
}

console.log(JSON.stringify(report, null, 2));

const failed =
  report.totalDocuments === 0 ||
  report.unreadableEncryptedPayloads > 0 ||
  report.invalidIdentityLookups > 0 ||
  report.missingPasswordPairs > 0 ||
  report.invalidBcryptFormats > 0 ||
  report.missingDisplayFields > 0 ||
  report.mismatchedDisplayFields > 0 ||
  report.invalidDisplaySources > 0 ||
  report.documentsWithOpenSensitiveFields > 0 ||
  report.agentsMissingOpenEmail > 0 ||
  report.agentsMissingOpenCompanyName > 0 ||
  report.documentsWithOpenCrmErrorMessage > 0;

if (failed) throw new Error("Encrypted user dataset audit failed");
console.log("Encrypted user dataset audit passed without exposing user data.");
