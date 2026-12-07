import assert from "node:assert/strict";

import { applyResetFlagRemoval, resetFlagConfirmation } from "./password-reset-flag.mts";
import { ScriptError, scriptFailure } from "./script-error.mts";

// The repository suite uses Vitest; this file also runs with node --test.
const test: (name: string, run: () => void | Promise<void>) => unknown = process.env.VITEST
  ? (await import("vitest")).test
  : (await import("node:test")).test;

void test("prints the fixed message of a script error", () => {
  assert.equal(
    scriptFailure(new ScriptError("Document revision is required")),
    "Document revision is required",
  );
});

void test("omits the SDK message and response body", () => {
  const error = Object.assign(new Error("token-fixture in https://example.invalid/body-fixture"), {
    name: "ClientError",
    statusCode: 401,
    response: { body: "response-fixture" },
  });
  assert.equal(scriptFailure(error), "ClientError (HTTP 401)");
});

void test("includes a conventional error code", () => {
  assert.equal(
    scriptFailure(Object.assign(new Error("fixture"), { code: "ECONNRESET" })),
    "Error (ECONNRESET)",
  );
});

void test("omits invalid diagnostic metadata", () => {
  const error = Object.assign(new Error("fixture"), {
    name: "unexpected error name",
    statusCode: 400.5,
    code: "lower_case",
  });
  assert.equal(scriptFailure(error), "Error");
});

void test("uses a fixed diagnostic for a thrown non-Error value", () => {
  assert.equal(scriptFailure({ message: "fixture" }), "unknown error");
});

void test("uses ScriptError for invalid confirmation and mismatched counts", async () => {
  assert.throws(() => resetFlagConfirmation(["--invalid"]), ScriptError);
  await assert.rejects(
    applyResetFlagRemoval(
      [],
      1,
      async () => {},
      async () => {},
    ),
    ScriptError,
  );
});
