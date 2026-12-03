import { afterEach, expect, it, vi } from "vitest";

const fixture = vi.hoisted<{ flag: unknown; hasFlag: boolean }>(() => ({
  flag: true,
  hasFlag: true,
}));
vi.mock("@sanity/client", () => ({
  createClient: () => ({
    fetch: async () => [
      {
        _id: "agency.fixture",
        _type: "agencyUser",
        identityLookup: "fixture-lookup",
        displayName: "Fixture agency",
        displayIdentity: "fixture-agency",
      },
    ],
  }),
}));
vi.mock("./lib/user-crypto.mts", () => ({
  getIdentityLookup: () => "fixture-lookup",
  decryptPayload: () => ({
    login: "fixture-agency",
    legalAgencyName: "Fixture agency",
    password: { plain: "fixture-password", hash: "$2b$10$" + "a".repeat(53) },
    ...(fixture.hasFlag ? { passwordResetRequired: fixture.flag } : {}),
  }),
}));
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});
it.each([true, false, null, undefined])(
  "counts legacy keys without making the audit fail or comparing temporary passwords",
  async (flag) => {
    vi.resetModules();
    fixture.flag = flag;
    fixture.hasFlag = true;
    vi.stubEnv("SANITY_PROJECT_ID", "fixture-project");
    vi.stubEnv("SANITY_API_TOKEN", "fixture-token");
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    await import("./audit-users-dataset.mts");
    const report = JSON.parse(log.mock.calls[0]![0] as string) as Record<string, unknown>;
    expect(report.legacyPasswordResetFlags).toBe(1);
    expect(report).not.toHaveProperty("temporaryPasswords");
    expect(report).not.toHaveProperty("temporaryPasswordHashMismatches");
    expect(log).toHaveBeenLastCalledWith(
      "Encrypted user dataset audit passed without exposing user data.",
    );
  },
);
it("reports zero legacy flags after cleanup", async () => {
  vi.resetModules();
  fixture.hasFlag = false;
  vi.stubEnv("SANITY_PROJECT_ID", "fixture-project");
  vi.stubEnv("SANITY_API_TOKEN", "fixture-token");
  const log = vi.spyOn(console, "log").mockImplementation(() => {});
  await import("./audit-users-dataset.mts");
  const report = JSON.parse(log.mock.calls[0]![0] as string) as Record<string, unknown>;
  expect(report.legacyPasswordResetFlags).toBe(0);
});
