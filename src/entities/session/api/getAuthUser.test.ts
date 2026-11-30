import { createHmac } from "node:crypto";
import { SignJWT } from "jose";
import { cookies } from "next/headers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  getAgencyById,
  getAgentById,
  type AgencyUser,
  type AgentUser,
} from "../../../lib/sanity/users/repository";
import { getAuthUser } from "./getAuthUser";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: vi.fn() }));
vi.mock("../../../lib/sanity/users/repository", () => ({
  getAgentById: vi.fn(),
  getAgencyById: vi.fn(),
}));

const fixtureSecret = "fixture-session-key-for-security-tests-only";
const fixtureHash = "fixture-bcrypt-hash";
const agent: AgentUser = {
  _id: "agent.fixture",
  _rev: "fixture",
  email: "agent@example.invalid",
  companyName: "Fixture",
  legalCompanyName: "Fixture",
  phone: "fixture-phone",
  edrpou: "fixture",
  city: "Fixture",
  taxForm: "fop",
  isApproved: true,
  crmId: "database-crm",
  password: { plain: "fixture-password", hash: fixtureHash },
};
const agency: AgencyUser = {
  _id: "agency.fixture",
  _rev: "fixture",
  login: "database-login",
  legalAgencyName: "Fixture",
  agencyEmail: "agency@example.invalid",
  agencyPhone: "fixture-phone",
  mainOfficeEmail: "office@example.invalid",
  password: agent.password,
};
async function setToken(role: "agent" | "agency" = "agent") {
  const token = await new SignJWT({
    sub: role === "agent" ? agent._id : agency._id,
    role,
    crmId: "stale-crm",
    email: "stale@example.invalid",
    login: "stale-login",
    rm: true,
    pwv: createHmac("sha256", fixtureSecret)
      .update(`pwv:${fixtureHash}`)
      .digest("base64url")
      .slice(0, 22),
  })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("1h")
    .sign(new TextEncoder().encode(fixtureSecret));
  vi.mocked(cookies).mockResolvedValue({ get: () => ({ value: token }) } as unknown as Awaited<
    ReturnType<typeof cookies>
  >);
}
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("JWT_SECRET", fixtureSecret);
  vi.mocked(getAgentById).mockResolvedValue(agent);
  vi.mocked(getAgencyById).mockResolvedValue(agency);
});
afterEach(() => vi.unstubAllEnvs());

describe("database-backed authentication", () => {
  it("rejects a deleted agent", async () => {
    await setToken();
    vi.mocked(getAgentById).mockResolvedValue(null);
    expect(await getAuthUser()).toBeNull();
  });
  it.each([false, undefined])("rejects an agent with approval=%s", async (isApproved) => {
    await setToken();
    vi.mocked(getAgentById).mockResolvedValue({ ...agent, isApproved });
    expect(await getAuthUser()).toBeNull();
  });
  it("rejects a deleted agency", async () => {
    await setToken("agency");
    vi.mocked(getAgencyById).mockResolvedValue(null);
    expect(await getAuthUser()).toBeNull();
  });
  it.each(["agent", "agency"] as const)(
    "invalidates old %s sessions after password changes",
    async (role) => {
      await setToken(role);
      const password = { plain: "fixture-new-password", hash: "fixture-new-hash" };
      vi.mocked(getAgentById).mockResolvedValue({ ...agent, password });
      vi.mocked(getAgencyById).mockResolvedValue({ ...agency, password });
      expect(await getAuthUser()).toBeNull();
    },
  );
  it("uses agent identity and CRM id from the database", async () => {
    await setToken();
    expect(await getAuthUser()).toEqual({
      sub: agent._id,
      role: "agent",
      email: agent.email,
      crmId: agent.crmId,
      rm: true,
    });
    expect(getAgentById).toHaveBeenCalledWith(agent._id);
  });
  it("uses agency login from the database", async () => {
    await setToken("agency");
    expect(await getAuthUser()).toEqual({
      sub: agency._id,
      role: "agency",
      login: agency.login,
      rm: true,
    });
    expect(getAgencyById).toHaveBeenCalledWith(agency._id);
  });
});
