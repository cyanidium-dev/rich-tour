import { expect, it } from "vitest";

import type { JournalCategory, JournalGroup } from "./events";
import { journalCategory, journalGroup, journalLimits } from "./events";

const expected = {
  login: {
    external: [
      "LOGIN_WRONG_PASSWORD",
      "LOGIN_UNKNOWN_USER",
      "LOGIN_NO_PASSWORD",
      "LOGIN_NOT_APPROVED",
      "LOGIN_RATE_LIMITED",
    ],
    process: ["LOGIN_SERVER_ERROR"],
  },
  signup: {
    external: ["SIGNUP_VALIDATION_FAILED", "SIGNUP_USER_EXISTS"],
    process: ["SIGNUP_SERVER_ERROR"],
  },
  password: {
    external: [
      "PASSWORD_WRONG_CURRENT",
      "PASSWORD_RATE_LIMITED",
      "PASSWORD_INVALID_NEW",
      "PASSWORD_ACCOUNT_NOT_FOUND",
    ],
    process: ["PASSWORD_SERVER_ERROR"],
  },
  booking: {
    external: ["BOOKING_VALIDATION_FAILED", "BOOKING_DEPARTURE_UNAVAILABLE"],
    process: [
      "BOOKING_DEPARTURE_CHECK_FAILED",
      "BOOKING_AUTH_FAILED",
      "BOOKING_CRM_FAILED",
      "BOOKING_SERVER_ERROR",
      "BOOKING_CREATED",
    ],
  },
  agentSync: { external: [], process: ["AGENT_SYNC_FAILED", "AGENT_SYNC_MANUAL_REVIEW"] },
  cron: { external: ["CRON_UNAUTHORIZED"], process: ["CRON_FAILED", "CRON_DEFERRED"] },
  webhook: {
    external: ["WEBHOOK_BAD_SIGNATURE"],
    process: ["WEBHOOK_NOT_CONFIGURED", "WEBHOOK_WRONG_DATASET", "WEBHOOK_INVALID_PAYLOAD"],
  },
  callback: { external: [], process: ["CALLBACK_UNAVAILABLE", "CALLBACK_SEND_FAILED"] },
} satisfies Record<JournalCategory, Record<JournalGroup, string[]>>;

const rows = Object.entries(expected).flatMap(([category, { external, process }]) => [
  ...external.map((code) => ({ category, code, group: "external" })),
  ...process.map((code) => ({ category, code, group: "process" })),
]);

it.each(rows)("assigns $category/$code to $group", ({ category, code, group }) => {
  const entry = journalCategory(category);
  expect(entry).toBe(category);
  expect(journalGroup(entry!, code, "afterSignature")).toBe(group);
});

it("puts payload errors before signature checks in external and rejects unknown categories and codes", () => {
  expect(journalGroup("webhook", "WEBHOOK_INVALID_PAYLOAD", "beforeSignature")).toBe("external");
  expect(journalGroup("login", "BOOKING_CREATED", undefined)).toBeUndefined();
  expect(journalGroup("login", "toString", undefined)).toBeUndefined();
  expect(journalCategory("constructor")).toBeUndefined();
  expect(journalCategory(["login"])).toBeUndefined();
  expect(journalLimits).toEqual({ external: 100, process: 50 });
});
