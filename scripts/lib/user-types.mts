import type { EncryptedUserPayload as EncryptedPayload } from "../../src/shared/lib/user-encryption.ts";

export type { EncryptedUserPayload as EncryptedPayload } from "../../src/shared/lib/user-encryption.ts";

// The decrypted payload type is shared with the site; other profile fields are copied verbatim.
export type { StoredUserPayload as UserPayload } from "../../src/entities/user/model/payload.ts";

// The envelope fields decryption reads.
export type EncryptedEnvelope = Pick<EncryptedPayload, "version" | "iv" | "tag" | "ciphertext">;

// Raw dataset documents: the scripts check only the fields they rely on (scripts/user-documents.mts);
// any other stored field is read as unknown.
export type UserDocument = {
  _id: string;
  _rev?: string | undefined;
  _type: string;
  [key: string]: unknown;
};
