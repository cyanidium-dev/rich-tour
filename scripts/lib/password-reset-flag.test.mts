import { expect, it, vi } from "vitest";

import {
  applyResetFlagRemoval,
  hasLegacyPasswordResetFlag,
  prepareResetFlagRemoval,
  resetFlagConfirmation,
  summarizeResetFlagRemoval,
} from "./password-reset-flag.mts";
import type { UserDocument, UserPayload } from "./user-types.mts";

const document: UserDocument = {
  _id: "agent.fixture",
  _type: "agentUser",
  _rev: "fixture-revision",
};
it.each([true, false, null, 0, "", undefined, { fixture: true }])(
  "removes a legacy flag with any value while preserving all other fields",
  (value) => {
    const payload: UserPayload = {
      passwordResetRequired: value,
      email: "fixture@example.invalid",
      password: { plain: "fixture-password", hash: "fixture-hash" },
      nested: { fixture: [1, 2] },
    };
    const plan = prepareResetFlagRemoval([document], () => payload);
    expect(hasLegacyPasswordResetFlag(payload)).toBe(true);
    expect(plan).toEqual([
      {
        document,
        payload: { email: payload.email, password: payload.password, nested: payload.nested },
      },
    ]);
    expect(hasLegacyPasswordResetFlag(plan[0]!.payload)).toBe(false);
    expect(Object.hasOwn(payload, "passwordResetRequired")).toBe(true);
  },
);
it("reads every document and reports type counts, drafts and ids without payloads", () => {
  const documents = [
    document,
    { ...document, _id: "agency.fixture", _type: "agencyUser" },
    { ...document, _id: "drafts.agent.fixture" },
    { ...document, _id: "agent.clean" },
  ];
  const decrypt = vi.fn((doc: UserDocument) =>
    doc._id === "agent.clean" ? {} : { passwordResetRequired: false },
  );
  const summary = summarizeResetFlagRemoval(prepareResetFlagRemoval(documents, decrypt));
  expect(decrypt).toHaveBeenCalledTimes(4);
  expect(summary).toEqual({
    total: 3,
    agentUser: 2,
    agencyUser: 1,
    drafts: 1,
    ids: ["agent.fixture", "agency.fixture", "drafts.agent.fixture"],
  });
});
it("rejects count mismatch before backup or writes", async () => {
  const backup = vi.fn();
  const patch = vi.fn();
  const plan = prepareResetFlagRemoval([document], () => ({ passwordResetRequired: true }));
  await expect(applyResetFlagRemoval(plan, 13, backup, patch)).rejects.toThrow(/count/);
  expect(backup).not.toHaveBeenCalled();
  expect(patch).not.toHaveBeenCalled();
});
it("requires revisions and completes backup before any write", async () => {
  const backup = vi.fn(async () => {});
  const patch = vi.fn(async () => {});
  const plan = prepareResetFlagRemoval([document], () => ({ passwordResetRequired: true }));
  await applyResetFlagRemoval(plan, 1, backup, patch);
  expect(backup).toHaveBeenCalledWith([document]);
  expect(patch).toHaveBeenCalledWith(plan[0]);
  expect(backup.mock.invocationCallOrder[0]).toBeLessThan(patch.mock.invocationCallOrder[0]!);
  backup.mockClear();
  patch.mockClear();
  await expect(
    applyResetFlagRemoval(
      [{ ...plan[0]!, document: { ...document, _rev: undefined } }],
      1,
      backup,
      patch,
    ),
  ).rejects.toThrow(/revision/);
  expect(backup).not.toHaveBeenCalled();
  expect(patch).not.toHaveBeenCalled();
});
it("uses plan mode by default and accepts only an explicit exact-count confirmation", () => {
  expect(resetFlagConfirmation([])).toBeUndefined();
  expect(resetFlagConfirmation(["--confirm-remove-13"])).toBe(13);
  for (const args of [
    ["--apply"],
    ["--confirm-remove--1"],
    ["--confirm-remove-13", "extra"],
    ["--confirm-remove-9007199254740992"],
  ]) {
    expect(() => resetFlagConfirmation(args)).toThrow();
  }
});
