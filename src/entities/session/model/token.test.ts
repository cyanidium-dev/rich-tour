import { createHmac } from "node:crypto";
import { decodeJwt, SignJWT } from "jose";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createSessionToken, verifySessionToken } from "./token";

vi.mock("server-only", () => ({}));

const fixtureSecret = "fixture-session-key-for-security-tests-only";
const fixtureHash = "fixture-bcrypt-hash";
beforeEach(() => vi.stubEnv("JWT_SECRET", fixtureSecret));
afterEach(() => vi.unstubAllEnvs());

describe("session security", () => {
  it.each([true, false])("sets password fingerprint and lifetime for remember=%s", async (rm) => {
    const token = await createSessionToken(
      { sub: "agent.fixture", role: "agent" },
      fixtureHash,
      rm,
    );
    const payload = decodeJwt(token);
    expect(payload.exp! - payload.iat!).toBe(rm ? 604800 : 43200);
    expect(payload.rm).toBe(rm);
    expect(payload.pwv).toBe(
      createHmac("sha256", fixtureSecret)
        .update(`pwv:${fixtureHash}`)
        .digest("base64url")
        .slice(0, 22),
    );
    expect(JSON.stringify(payload)).not.toContain(fixtureHash);
    expect(await verifySessionToken(token)).toMatchObject({
      sub: "agent.fixture",
      role: "agent",
      rm,
    });
  });

  it.each(["HS384", "HS512"])("rejects %s tokens", async (alg) => {
    const token = await new SignJWT({
      sub: "agent.fixture",
      role: "agent",
      pwv: "fixture",
      rm: true,
    })
      .setProtectedHeader({ alg })
      .setExpirationTime("1h")
      .sign(new TextEncoder().encode(fixtureSecret));
    expect(await verifySessionToken(token)).toBeNull();
  });

  it("rejects legacy tokens without a password fingerprint", async () => {
    const token = await new SignJWT({ sub: "agent.fixture", role: "agent" })
      .setProtectedHeader({ alg: "HS256" })
      .setExpirationTime("1h")
      .sign(new TextEncoder().encode(fixtureSecret));
    expect(await verifySessionToken(token)).toBeNull();
  });

  it("returns the verified payload with its standard JWT fields", async () => {
    const token = await createSessionToken(
      { sub: "agency.fixture", role: "agency", login: "fixture" },
      fixtureHash,
      false,
    );
    expect(await verifySessionToken(token)).toEqual(decodeJwt(token));
    expect(await verifySessionToken(token)).toHaveProperty("exp");
  });

  it.each([
    { role: "agent", pwv: "fixture", rm: true },
    { sub: "agent.fixture", role: "admin", pwv: "fixture", rm: true },
    { sub: "agent.fixture", role: "agent", pwv: "", rm: true },
    { sub: "agent.fixture", role: "agent", pwv: 1, rm: true },
    { sub: "agent.fixture", role: "agent", pwv: "fixture", rm: "true" },
  ])("rejects a payload with a wrong field: %j", async (claims) => {
    const token = await new SignJWT(claims)
      .setProtectedHeader({ alg: "HS256" })
      .setExpirationTime("1h")
      .sign(new TextEncoder().encode(fixtureSecret));
    expect(await verifySessionToken(token)).toBeNull();
  });

  it("rejects a 31-character JWT_SECRET", async () => {
    vi.stubEnv("JWT_SECRET", "x".repeat(31));
    await expect(
      createSessionToken({ sub: "agent.fixture", role: "agent" }, fixtureHash, false),
    ).rejects.toThrow("JWT_SECRET must be at least 32 characters");
  });
});
