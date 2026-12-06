import "server-only";

import { randomUUID } from "node:crypto";
import { setTimeout } from "node:timers/promises";
import { z } from "zod";

import type { ErrorJournalDay, ErrorJournalEntry } from "@/shared/api";
import { bookingRequestIdSchema } from "@/shared/lib";
import { getUserIdentityLookup, MissingMasterKeyError } from "@/shared/lib/server";

import { kyivDay } from "../lib/kyivDay";
import { readHttpStatus, readProperty } from "../lib/readProperty";
import { snapshotJournalDetails } from "../lib/snapshot";
import type { JournalCategory, JournalEvent } from "../model/events";
import { journalCategory, journalGroup, journalLimits } from "../model/events";
import { encryptJournalPayload } from "./crypto";

type FailureReason =
  | "timeout"
  | `http_${number}`
  | "network"
  | "key_missing"
  | "encrypt_failed"
  | "invalid_event"
  | "unknown";
type FailureFields = { category?: JournalCategory; code?: string; requestId?: string };
type WritableJournalEntry = Omit<ErrorJournalEntry, "_createdAt" | "_updatedAt" | "_rev">;
type WritableJournalDay = Omit<ErrorJournalDay, "_createdAt" | "_updatedAt" | "_rev">;

const networkCodes: ReadonlySet<string> = new Set([
  "ECONNREFUSED",
  "ECONNRESET",
  "ENOTFOUND",
  "EAI_AGAIN",
  "ENETUNREACH",
  "EHOSTUNREACH",
  "EPIPE",
  "UND_ERR_SOCKET",
  "ERR_TLS_CERT_ALTNAME_INVALID",
  "UNABLE_TO_VERIFY_LEAF_SIGNATURE",
]);
const timeoutCodes: ReadonlySet<string> = new Set([
  "ECONNABORTED",
  "ETIMEDOUT",
  "ESOCKETTIMEDOUT",
  "UND_ERR_CONNECT_TIMEOUT",
  "UND_ERR_HEADERS_TIMEOUT",
  "UND_ERR_BODY_TIMEOUT",
]);
const identitiesSchema = z.array(z.string());
const counterSchema = z.object({
  _id: z.string(),
  count: z.number().int().min(1),
  limit: z.number().int().nonnegative(),
});

function classifyFailure(error: unknown): FailureReason {
  const response = readProperty(error, "response");
  const status =
    readHttpStatus(readProperty(error, "statusCode")) ??
    readHttpStatus(readProperty(response, "statusCode")) ??
    readHttpStatus(readProperty(response, "status"));
  if (status !== undefined) return `http_${status}`;

  const code = readProperty(error, "code");
  const causeCode = readProperty(readProperty(error, "cause"), "code");
  const name = readProperty(error, "name");
  if (
    name === "TimeoutError" ||
    [code, causeCode].some((value) => typeof value === "string" && timeoutCodes.has(value))
  )
    return "timeout";
  if (
    name === "NetworkError" ||
    [code, causeCode].some((value) => typeof value === "string" && networkCodes.has(value))
  )
    return "network";
  return "unknown";
}

function logFailure(fields: FailureFields, reason: FailureReason) {
  try {
    console.error(`Error journal write failed ${JSON.stringify({ ...fields, reason })}`);
  } catch {
    // Logging is best effort even if the console is unavailable.
  }
}

function isMissingMasterKey(error: unknown) {
  try {
    return error instanceof MissingMasterKeyError;
  } catch {
    return false;
  }
}

export async function writeJournalEvent(
  event: JournalEvent,
  occurredAt = new Date(),
): Promise<void> {
  const log: FailureFields = {};
  let phase: "validate" | "encrypt" | "write" = "validate";
  try {
    const category = journalCategory(readProperty(event, "category"));
    if (category) log.category = category;
    const code = readProperty(event, "code");
    const details = snapshotJournalDetails(readProperty(event, "details"));
    const stage = readProperty(details, "stage");
    const group = category && journalGroup(category, code, stage);
    if (group && typeof code === "string") log.code = code;
    const rawId = readProperty(event, "requestId");
    const requestId = category === "booking" ? bookingRequestIdSchema.safeParse(rawId) : undefined;
    if (requestId?.success) log.requestId = requestId.data;
    if (
      !category ||
      !group ||
      typeof code !== "string" ||
      (rawId !== undefined && !requestId?.success) ||
      !details ||
      (category === "webhook" && stage !== "beforeSignature" && stage !== "afterSignature")
    ) {
      logFailure(log, "invalid_event");
      return;
    }
    const identities = identitiesSchema.parse(readProperty(event, "emailIdentities") ?? []);

    phase = "encrypt";
    const _id = `errorJournal.${randomUUID()}`;
    const emailLookups = [
      ...new Set(identities.filter((identity) => identity.trim()).map(getUserIdentityLookup)),
    ];
    const entry: WritableJournalEntry = {
      _id,
      _type: "errorJournalEntry",
      category,
      code,
      occurredAt: occurredAt.toISOString(),
      details: encryptJournalPayload(_id, details),
      ...(log.requestId ? { requestId: log.requestId } : {}),
      ...(emailLookups.length ? { emailLookups } : {}),
    };

    phase = "write";
    const { getJournalClient } = await import("./client");
    const client = getJournalClient();
    const day = kyivDay(occurredAt);
    const dayId = `errorJournalDay.${day}.${group}`;
    const counter: WritableJournalDay = {
      _id: dayId,
      _type: "errorJournalDay",
      day,
      group,
      limit: journalLimits[group],
      count: 0,
    };
    const result: unknown = await client
      .transaction()
      .createIfNotExists(counter)
      .patch(dayId, (patch) => patch.inc({ count: 1 }))
      .commit({ returnDocuments: true });
    const updated = counterSchema.safeParse(Array.isArray(result) ? result.at(-1) : undefined);
    if (!updated.success || updated.data._id !== dayId) {
      logFailure(log, "unknown");
      return;
    }
    const { count, limit } = updated.data;
    if (count > limit) {
      if (count === limit + 1) console.warn(`Error journal daily limit reached: ${group}`);
      return;
    }
    try {
      await client.createIfNotExists(entry, { returnDocuments: false });
    } catch {
      await setTimeout(1000);
      await client.createIfNotExists(entry, { returnDocuments: false });
    }
  } catch (error) {
    if (phase === "validate") logFailure(log, "invalid_event");
    else if (phase === "encrypt")
      logFailure(log, isMissingMasterKey(error) ? "key_missing" : "encrypt_failed");
    else logFailure(log, classifyFailure(error));
  }
}
