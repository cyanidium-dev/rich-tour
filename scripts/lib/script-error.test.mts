import { expect, it } from "vitest";

import { applyResetFlagRemoval, resetFlagConfirmation } from "./password-reset-flag.mts";
import { ScriptError, scriptFailure } from "./script-error.mts";

it("prints the fixed message of a script error", () => {
  expect(scriptFailure(new ScriptError("Document revision is required"))).toBe(
    "Document revision is required",
  );
});

it("omits the SDK message and response body", () => {
  const error = Object.assign(new Error("token-fixture in https://example.invalid/body-fixture"), {
    name: "ClientError",
    statusCode: 401,
    response: { body: "response-fixture" },
  });
  expect(scriptFailure(error)).toBe("ClientError (HTTP 401)");
});

it("includes a conventional error code", () => {
  expect(scriptFailure(Object.assign(new Error("fixture"), { code: "ECONNRESET" }))).toBe(
    "Error (ECONNRESET)",
  );
});

it("omits invalid diagnostic metadata", () => {
  const error = Object.assign(new Error("fixture"), {
    name: "unexpected error name",
    statusCode: 400.5,
    code: "lower_case",
  });
  expect(scriptFailure(error)).toBe("Error");
});

it("uses a fixed diagnostic for a thrown non-Error value", () => {
  expect(scriptFailure({ message: "fixture" })).toBe("unknown error");
});

it("uses ScriptError for invalid confirmation and mismatched counts", async () => {
  expect(() => resetFlagConfirmation(["--invalid"])).toThrow(ScriptError);
  await expect(
    applyResetFlagRemoval(
      [],
      1,
      async () => {},
      async () => {},
    ),
  ).rejects.toThrow(ScriptError);
});
