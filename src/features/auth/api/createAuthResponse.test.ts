import { createHmac } from "node:crypto";
import { decodeJwt } from "jose";
import type { NextResponse } from "next/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import type { AgencyUser, AgentUser } from "@/entities/user/server";

import { createAuthResponse } from "./createAuthResponse";

vi.mock("server-only", () => ({}));

const fixtureSecret = "fixture-session-key-for-security-tests-only";
const fingerprint = createHmac("sha256", fixtureSecret)
  .update("pwv:fixture-hash")
  .digest("base64url")
  .slice(0, 22);
beforeEach(() => vi.stubEnv("JWT_SECRET", fixtureSecret));
afterEach(() => vi.unstubAllEnvs());

const password = { plain: "fixture-password", hash: "fixture-hash" };
const agent: AgentUser = {
  _id: "agent.fixture",
  _rev: "fixture",
  email: "agent@example.invalid",
  crmId: 7,
  companyName: "Fixture",
  legalCompanyName: "Fixture",
  phone: "fixture-phone",
  edrpou: "fixture",
  city: "Fixture",
  taxForm: "fop",
  isApproved: true,
  password,
};
const agency: AgencyUser = {
  _id: "agency.fixture",
  _rev: "fixture",
  login: "fixture-agency",
  legalAgencyName: "Fixture",
  agencyEmail: "agency@example.invalid",
  agencyPhone: "fixture-phone",
  mainOfficeEmail: "office@example.invalid",
  password,
};

async function tokenClaims(response: NextResponse) {
  const { iat, exp, ...claims } = decodeJwt(response.cookies.get("auth_token")?.value ?? "");
  expect(typeof iat).toBe("number");
  expect(typeof exp).toBe("number");
  return { claims, body: (await response.json()) as unknown };
}

it("signs the agent payload with email and CRM id", async () => {
  const { claims, body } = await tokenClaims(
    await createAuthResponse({ role: "agent", user: agent }, false),
  );
  expect(claims).toEqual({
    sub: "agent.fixture",
    role: "agent",
    email: "agent@example.invalid",
    crmId: 7,
    pwv: fingerprint,
    rm: false,
  });
  expect(body).toEqual({ role: "agent" });
});

it("signs the agency payload with its login", async () => {
  const { claims, body } = await tokenClaims(
    await createAuthResponse({ role: "agency", user: agency }, true, { success: true }),
  );
  expect(claims).toEqual({
    sub: "agency.fixture",
    role: "agency",
    login: "fixture-agency",
    pwv: fingerprint,
    rm: true,
  });
  expect(body).toEqual({ success: true });
});
