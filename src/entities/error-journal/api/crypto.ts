import "server-only";

import { createCipheriv, randomBytes } from "node:crypto";

import type { EncryptedJournalPayload } from "@/shared/api";
import { getJournalKey } from "@/shared/lib/server";

import { truncateJournalDetails } from "../lib/truncate";

export function encryptJournalPayload(entryId: string, payload: object): EncryptedJournalPayload {
  const key = getJournalKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(`rich-tour-journal:1:${entryId}`, "utf8"));
  const ciphertext = Buffer.concat([
    cipher.update(truncateJournalDetails(payload), "utf8"),
    cipher.final(),
  ]);
  return {
    _type: "encryptedJournalPayload",
    version: 1,
    iv: iv.toString("base64"),
    ciphertext: ciphertext.toString("base64"),
    tag: cipher.getAuthTag().toString("base64"),
  };
}
