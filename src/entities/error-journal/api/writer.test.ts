import { createDecipheriv, hkdfSync } from "node:crypto";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import type { EncryptedJournalPayload } from "@/shared/api";
import { getUserIdentityLookup } from "@/shared/lib/server";

import type { JournalEvent } from "../model/events";
import type * as CryptoModule from "./crypto";
import { encryptJournalPayload } from "./crypto";
import { writeJournalEvent } from "./writer";

const mocks = vi.hoisted(() => ({
  transaction: vi.fn(),
  createCounter: vi.fn(),
  patch: vi.fn(),
  inc: vi.fn(),
  commit: vi.fn(),
  createEntry: vi.fn(),
  wait: vi.fn(),
  encrypt: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("node:timers/promises", () => ({ setTimeout: mocks.wait }));
vi.mock("./client", () => ({
  getJournalClient: () => ({
    transaction: mocks.transaction,
    createIfNotExists: mocks.createEntry,
  }),
}));
vi.mock(import("./crypto"), async (original) => ({
  ...(await original()),
  encryptJournalPayload: mocks.encrypt,
}));

const master = Buffer.alloc(32, 7);
const happenedAt = new Date("2026-12-06T23:30:00Z");
const requestId = "00000000-0000-4000-8000-000000000001";
const dayId = "errorJournalDay.2026-12-07.process";
const details = {
  request: {},
  form: {
    email: "fixture@example.invalid",
    phone: "fixture-phone",
    passport: "fixture-passport",
    password: "fixture-password",
  },
  crmOrderId: 123,
};
const event: JournalEvent<"booking"> = {
  category: "booking",
  code: "BOOKING_CREATED",
  requestId,
  emailIdentities: [" Fixture@EXAMPLE.INVALID ", "fixture@example.invalid", " "],
  details,
};

const referenceJournalKey = Buffer.from(
  hkdfSync("sha256", master, "rich-tour/users-production/v1", "error-journal-encryption", 32),
);

function decipher(
  id: string,
  envelope: EncryptedJournalPayload,
  key: Buffer = referenceJournalKey,
) {
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(envelope.iv, "base64"));
  decipher.setAAD(Buffer.from(`rich-tour-journal:1:${id}`, "utf8"));
  decipher.setAuthTag(Buffer.from(envelope.tag, "base64"));
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(envelope.ciphertext, "base64")),
    decipher.final(),
  ]).toString("utf8");
  const parsed: unknown = JSON.parse(plaintext);
  return parsed;
}

function counter(count: number, limit = 50) {
  mocks.commit.mockResolvedValue([
    { _id: dayId, count: 0, limit },
    { _id: dayId, count, limit },
  ]);
}

function logFailure(reason: string) {
  expect(console.error).toHaveBeenCalledExactlyOnceWith(
    `Error journal write failed ${JSON.stringify({ category: "booking", code: "BOOKING_CREATED", requestId, reason })}`,
  );
}

beforeEach(async () => {
  vi.resetAllMocks();
  vi.stubEnv("USER_DATA_MASTER_KEY", master.toString("base64"));
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  const original = await vi.importActual<typeof CryptoModule>("./crypto");
  mocks.encrypt.mockImplementation(original.encryptJournalPayload);
  mocks.transaction.mockReturnValue({
    createIfNotExists: mocks.createCounter,
    patch: mocks.patch,
    commit: mocks.commit,
  });
  mocks.createCounter.mockReturnValue({ patch: mocks.patch });
  mocks.patch.mockImplementation(
    (_id: string, build: (patch: { inc: typeof mocks.inc }) => unknown) => {
      build({ inc: mocks.inc });
      return { commit: mocks.commit };
    },
  );
  counter(50);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

it("updates the Kyiv counter atomically and persists only open fields and encrypted details", async () => {
  await writeJournalEvent(event, happenedAt);
  expect(mocks.createCounter).toHaveBeenCalledExactlyOnceWith({
    _id: dayId,
    _type: "errorJournalDay",
    day: "2026-12-07",
    group: "process",
    limit: 50,
    count: 0,
  });
  expect(mocks.patch).toHaveBeenCalledExactlyOnceWith(dayId, expect.any(Function));
  expect(mocks.inc).toHaveBeenCalledExactlyOnceWith({ count: 1 });
  expect(mocks.commit).toHaveBeenCalledExactlyOnceWith({ returnDocuments: true });
  const entry = mocks.createEntry.mock.calls[0]?.[0] as {
    _id: string;
    details: EncryptedJournalPayload;
  };
  expect(entry._id).toMatch(
    /^errorJournal\.[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
  );
  expect(mocks.createEntry).toHaveBeenCalledExactlyOnceWith(
    {
      _id: entry._id,
      _type: "errorJournalEntry",
      category: "booking",
      code: "BOOKING_CREATED",
      occurredAt: happenedAt.toISOString(),
      requestId,
      emailLookups: [getUserIdentityLookup("fixture@example.invalid")],
      details: entry.details,
    },
    { returnDocuments: false },
  );
  expect(decipher(entry._id, entry.details)).toEqual(details);
  expect(() => decipher(`${entry._id}2`, entry.details)).toThrow();
});

it.each([
  { count: 51, logs: 1 },
  { count: 52, logs: 0 },
])("skips a day over its limit, notifying once at $count", async ({ count, logs }) => {
  counter(count);
  await writeJournalEvent(event, happenedAt);
  expect(mocks.createEntry).not.toHaveBeenCalled();
  expect(console.warn).toHaveBeenCalledTimes(logs);
  if (logs) expect(console.warn).toHaveBeenCalledWith("Error journal daily limit reached: process");
});

it.each([
  { error: { name: "TimeoutError" }, reason: "timeout" },
  { error: { statusCode: 402 }, reason: "http_402" },
  { error: { response: { statusCode: 500 } }, reason: "http_500" },
  { error: { cause: { code: "ECONNRESET" } }, reason: "network" },
  { error: { statusCode: "402" }, reason: "unknown" },
  { error: { statusCode: NaN }, reason: "unknown" },
  { error: { statusCode: 1e3 }, reason: "unknown" },
  { error: { statusCode: 500.5 }, reason: "unknown" },
  {
    error: {
      get statusCode() {
        throw new Error("fixture-password");
      },
      get response() {
        throw new Error("fixture-phone");
      },
    },
    reason: "unknown",
  },
])(
  "reports a failed transaction as $reason without retrying the counter",
  async ({ error, reason }) => {
    mocks.commit.mockRejectedValue(error);
    await expect(writeJournalEvent(event, happenedAt)).resolves.toBeUndefined();
    expect(mocks.commit).toHaveBeenCalledTimes(1);
    expect(mocks.createEntry).not.toHaveBeenCalled();
    expect(mocks.wait).not.toHaveBeenCalled();
    logFailure(reason);
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toMatch(
      /fixture-(password|phone|passport)|example\.invalid/,
    );
  },
);

it.each([
  { count: "50", limit: 50 },
  { count: NaN, limit: 50 },
  {
    get count(): number {
      throw new Error("fixture-password");
    },
    limit: 50,
  },
])("rejects malformed counter results without throwing", async (fields) => {
  const result: unknown = Object.create(fields, { _id: { value: dayId, enumerable: true } });
  mocks.commit.mockResolvedValue([result]);
  await expect(writeJournalEvent(event, happenedAt)).resolves.toBeUndefined();
  logFailure("unknown");
  expect(mocks.createEntry).not.toHaveBeenCalled();
});

it.each([{ finalFailure: false }, { finalFailure: true }])(
  "retries only creation once, with the same ID ($finalFailure)",
  async ({ finalFailure }) => {
    mocks.createEntry.mockRejectedValueOnce({ statusCode: 500 });
    if (finalFailure) mocks.createEntry.mockRejectedValueOnce({ statusCode: 402 });
    await writeJournalEvent(event, happenedAt);
    expect(mocks.wait).toHaveBeenCalledExactlyOnceWith(1000);
    expect(mocks.createEntry).toHaveBeenCalledTimes(2);
    expect(mocks.createEntry.mock.calls[0]).toEqual(mocks.createEntry.mock.calls[1]);
    expect(mocks.commit).toHaveBeenCalledTimes(1);
    if (finalFailure) logFailure("http_402");
    else expect(console.error).not.toHaveBeenCalled();
  },
);

it("does not write or retry if encryption fails or the master key is missing", async () => {
  mocks.encrypt.mockImplementationOnce(() => {
    throw new Error("fixture-password");
  });
  const { MissingMasterKeyError } = await import("@/shared/lib/server");
  mocks.encrypt.mockImplementationOnce(() => {
    throw new MissingMasterKeyError("fixture-secret");
  });
  const withoutEmail = { ...event, emailIdentities: [] };
  await writeJournalEvent(withoutEmail, happenedAt);
  logFailure("encrypt_failed");
  vi.mocked(console.error).mockClear();
  await writeJournalEvent(withoutEmail, happenedAt);
  logFailure("key_missing");
  expect(mocks.wait).not.toHaveBeenCalled();
  expect(mocks.transaction).not.toHaveBeenCalled();
});

it("logs only the closed metadata when a category, code or request ID is malformed", async () => {
  await writeJournalEvent({ ...event, requestId: "fixture-passport" }, happenedAt);
  expect(console.error).toHaveBeenCalledExactlyOnceWith(
    'Error journal write failed {"category":"booking","code":"BOOKING_CREATED","reason":"invalid_event"}',
  );
  vi.mocked(console.error).mockClear();
  await writeJournalEvent(
    { ...event, category: "fixture-email", code: "fixture-phone" } as unknown as JournalEvent,
    happenedAt,
  );
  expect(console.error).toHaveBeenCalledExactlyOnceWith(
    'Error journal write failed {"reason":"invalid_event"}',
  );
  expect(mocks.transaction).not.toHaveBeenCalled();
});

it.each([
  { name: "a Date", value: new Date("2026-12-06T00:00:00Z") },
  { name: "an object with toJSON returning a string", value: { toJSON: () => "fixture" } },
  {
    name: "a cycle",
    value: (() => {
      const cycle: Record<string, unknown> = {};
      cycle.self = cycle;
      return cycle;
    })(),
  },
])(
  "rejects details that do not serialize to an object ($name) before the counter",
  async ({ value }) => {
    await writeJournalEvent({ ...event, details: value } as unknown as JournalEvent, happenedAt);
    logFailure("invalid_event");
    expect(mocks.encrypt).not.toHaveBeenCalled();
    expect(mocks.transaction).not.toHaveBeenCalled();
  },
);

it("reads computed details once, even when they are trimmed", async () => {
  const read = vi.fn(() => "ї".repeat(250_000));
  const computed = {
    ...details,
    get message() {
      return read();
    },
  };
  await writeJournalEvent({ ...event, details: computed }, happenedAt);
  expect(read).toHaveBeenCalledTimes(1);
  const entry = mocks.createEntry.mock.calls[0]?.[0] as {
    _id: string;
    details: EncryptedJournalPayload;
  };
  const payload = decipher(entry._id, entry.details);
  expect(payload).toHaveProperty("message");
  expect(JSON.stringify(payload)).toMatch(/\[скорочено\]"/);
  expect(JSON.stringify(payload).length).toBeLessThanOrEqual(200_000);
});

it("decrypts the same fixed compatibility vector as Studio using the site key", async () => {
  const vector = {
    entryId: "errorJournal.00000000-0000-4000-8000-000000000001",
    payload: { label: "journal-fixture", code: "BOOKING_CREATED" },
    envelope: {
      _type: "encryptedJournalPayload",
      version: 1,
      iv: "AAECAwQFBgcICQoL",
      ciphertext: "sDJKTfmwIwpdTEw7IAHlH0qsjd3uqdd+WQu3Hn9iQqLcUa08L6MrZ9kOASlAUJkZE+bwuQ==",
      tag: "lna5NQFnLHmrJ7iagZlLAw==",
    },
  } as const;
  const { getJournalKey } = await import("@/shared/lib/server");
  expect(getJournalKey()).toEqual(referenceJournalKey);
  expect(decipher(vector.entryId, vector.envelope, getJournalKey())).toEqual(vector.payload);
  expect(decipher(vector.entryId, encryptJournalPayload(vector.entryId, vector.payload))).toEqual(
    vector.payload,
  );
});
