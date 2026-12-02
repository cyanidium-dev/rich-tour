import { afterEach, expect, it, vi } from "vitest";

import { hasOpenCrmErrorMessage, readEnvelope, readUserDocuments } from "./user-documents.mts";

const agent = { _id: "agent.fixture", _type: "agentUser", _rev: "fixture" };

afterEach(() => vi.unstubAllEnvs());

it("returns the fetched documents themselves with every stored field in order", () => {
  const stored = {
    _id: "agency.fixture",
    passwordHash: "legacy",
    _type: "agencyUser",
    crmSync: { lastErrorMessage: null },
  };
  const documents = readUserDocuments([agent, stored]);
  expect(documents[0]).toBe(agent);
  expect(documents[1]).toBe(stored);
  expect(JSON.stringify(documents[1])).toBe(JSON.stringify(stored));
  expect(readUserDocuments([{ _id: "agent.draft", _type: "agentUser" }])).toHaveLength(1);
});

it.each([
  null,
  { ...agent },
  [null],
  [{ _type: "agentUser" }],
  [{ ...agent, _id: 1 }],
  [{ ...agent, _type: "tour" }],
  [{ ...agent, _rev: 1 }],
])("rejects an unexpected response: %j", (value) => {
  expect(() => readUserDocuments(value)).toThrow("Unexpected user documents");
});

it("passes on only envelopes with the fields decryption reads", () => {
  const envelope = {
    _type: "encryptedUserPayload",
    version: 1,
    iv: "a",
    tag: "b",
    ciphertext: "c",
  };
  expect(readEnvelope(envelope)).toEqual({ version: 1, iv: "a", tag: "b", ciphertext: "c" });
  expect(readEnvelope({ version: 1, iv: "a", tag: "b", ciphertext: "c" })).toBeDefined();
  for (const value of [
    undefined,
    null,
    { ...envelope, version: 2 },
    { ...envelope, version: "1" },
    { ...envelope, iv: undefined },
    { ...envelope, tag: 1 },
  ])
    expect(readEnvelope(value)).toBeUndefined();
});

it.each([
  ["iv", [1, 2, 3]],
  ["tag", [1, 2, 3]],
  ["ciphertext", [1, 2, 3]],
  ["iv", { type: "Buffer", data: [1, 2, 3] }],
  ["tag", { type: "Buffer", data: [1, 2, 3] }],
  ["ciphertext", { type: "Buffer", data: [1, 2, 3] }],
])("treats a non-string %s (%j) as an unreadable envelope", (field, value) => {
  expect(
    readEnvelope({ version: 1, iv: "a", tag: "b", ciphertext: "c", [field]: value }),
  ).toBeUndefined();
});

it("decrypts string envelopes and rejects the same encrypted bytes in arrays", async () => {
  vi.stubEnv("USER_DATA_MASTER_KEY", Buffer.alloc(32, 7).toString("base64"));
  vi.resetModules();
  const { decryptPayload, encryptPayload } = await import("./lib/user-crypto.mts");
  const payload = {
    email: "fixture@example.invalid",
    password: { plain: "fixture-password", hash: "fixture-hash" },
  };
  const envelope = encryptPayload(agent._id, agent._type, payload);
  expect(decryptPayload(agent._id, agent._type, readEnvelope(envelope))).toEqual(payload);

  const bytes = {
    ...envelope,
    iv: Array.from(Buffer.from(envelope.iv, "base64")),
    tag: Array.from(Buffer.from(envelope.tag, "base64")),
    ciphertext: Array.from(Buffer.from(envelope.ciphertext, "base64")),
  };
  expect(readEnvelope(bytes)).toBeUndefined();
  expect(() => decryptPayload(agent._id, agent._type, readEnvelope(bytes))).toThrow(
    "Unsupported encrypted user payload version",
  );
});

it.each([
  [{ lastErrorMessage: "CRM error" }, true],
  [{ lastErrorMessage: null }, true],
  [{ status: "failed" }, false],
  [null, false],
  ["CRM error", false],
  [undefined, false],
])("reports an open CRM error message for crmSync %j: %s", (crmSync, expected) => {
  expect(hasOpenCrmErrorMessage({ ...agent, _type: "agentUser", crmSync })).toBe(expected);
});
