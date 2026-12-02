import type { StoredUserPayload as UserPayload } from "../../src/entities/user/model/payload.ts";
import type { EncryptedUserPayload as EncryptedPayload } from "../../src/shared/lib/user-encryption.ts";

export type { EncryptedUserPayload as EncryptedPayload } from "../../src/shared/lib/user-encryption.ts";

// The decrypted payload type is shared with the site; other profile fields are copied verbatim.
export type { StoredUserPayload as UserPayload } from "../../src/entities/user/model/payload.ts";

// Raw dataset documents: the audit looks for fields the schema does not allow, so this is not the
// generated document type.
export type CrmSync = { lastErrorMessage?: unknown; [key: string]: unknown };
export type UserDocument = UserPayload & {
  _id: string;
  _rev?: string;
  _type: string;
  passwordHash?: string;
  encryptedPayload?: EncryptedPayload;
  identityLookup?: string;
  displayName?: string;
  displayIdentity?: string;
  isApproved?: boolean;
  agency?: unknown;
  crmLinked?: boolean;
  crmSync?: CrmSync;
};
