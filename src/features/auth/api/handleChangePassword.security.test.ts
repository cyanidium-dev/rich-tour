import { checkRateLimit } from "@vercel/firewall";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { getAuthUser } from "@/entities/session/server";
import { createSessionToken, verifySessionToken } from "@/entities/session/token";
import { getUserIdentityLookup } from "@/lib/sanity/users/crypto";
import {
  getAgencyById,
  getAgentById,
  updateAgencyUser,
  updateAgentUser,
  type AgencyUser,
  type AgentUser,
} from "@/lib/sanity/users/repository";

import { handleChangePassword } from "./handleChangePassword";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: vi.fn() }));
vi.mock("@vercel/firewall", () => ({ checkRateLimit: vi.fn() }));
vi.mock("@/lib/sanity/users/repository", () => ({
  getAgentById: vi.fn(),
  getAgencyById: vi.fn(),
  updateAgentUser: vi.fn(),
  updateAgencyUser: vi.fn(),
}));

const password = { plain: "fixture-current", hash: bcrypt.hashSync("fixture-current", 10) };
const agentFixture: AgentUser = {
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
  password,
};
const agencyFixture: AgencyUser = {
  _id: "agency.fixture",
  _rev: "fixture",
  login: "fixture-agency",
  legalAgencyName: "Fixture",
  agencyEmail: "agency@example.invalid",
  agencyPhone: "fixture-phone",
  mainOfficeEmail: "office@example.invalid",
  password,
};
let agent = agentFixture;
let agency = agencyFixture;
let cookie = "";
async function signIn(role: "agent" | "agency", rm = false) {
  cookie = await createSessionToken(
    { sub: role === "agent" ? agent._id : agency._id, role },
    password.hash,
    rm,
  );
  return cookie;
}
const request = (
  body: object = { currentPassword: password.plain, password: "fixture-new-password" },
) =>
  new Request("http://localhost/api/auth/change-password", {
    method: "POST",
    body: JSON.stringify(body),
  });
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("JWT_SECRET", "fixture-session-key-for-security-tests-only");
  vi.stubEnv("USER_DATA_MASTER_KEY", Buffer.alloc(32, 7).toString("base64"));
  agent = { ...agentFixture };
  agency = { ...agencyFixture };
  vi.mocked(cookies).mockResolvedValue({ get: () => ({ value: cookie }) } as unknown as Awaited<
    ReturnType<typeof cookies>
  >);
  vi.mocked(getAgentById).mockImplementation(async () => agent);
  vi.mocked(getAgencyById).mockImplementation(async () => agency);
  vi.mocked(updateAgentUser).mockImplementation(async (_id, update) => {
    agent = { ...agent, ...update(agent) };
    return agent;
  });
  vi.mocked(updateAgencyUser).mockImplementation(async (_id, update) => {
    agency = { ...agency, ...update(agency) };
    return agency;
  });
  vi.mocked(checkRateLimit).mockResolvedValue({ rateLimited: false });
});
afterEach(() => vi.unstubAllEnvs());
it("preserves agency role and login limiter identity when agency data contains an email key", async () => {
  agency = { ...agency, ...{ email: "fixture-extra@example.invalid" } };
  await signIn("agency");
  const response = await handleChangePassword(request());
  expect(response.status).toBe(200);
  const session = await verifySessionToken(response.cookies.get("auth_token")!.value);
  expect(session).toMatchObject({ sub: agency._id, role: "agency", login: agency.login });
  expect(vi.mocked(checkRateLimit).mock.calls[0][1]?.rateLimitKey).toBe(
    getUserIdentityLookup(agency.login),
  );
});
it.each(["agent", "agency"] as const)(
  "does not change the %s password when the current password is wrong",
  async (role) => {
    await signIn(role);
    const response = await handleChangePassword(
      request({ currentPassword: "fixture-wrong", password: "fixture-new-password" }),
    );
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Невірний поточний пароль" });
    expect(updateAgentUser).not.toHaveBeenCalled();
    expect(updateAgencyUser).not.toHaveBeenCalled();
  },
);
it.each(["short", "x".repeat(73), "я".repeat(36) + "x"])(
  "rejects invalid new-password length without persisting",
  async (next) => {
    await signIn("agent");
    expect(
      (await handleChangePassword(request({ currentPassword: password.plain, password: next })))
        .status,
    ).toBe(400);
    expect(updateAgentUser).not.toHaveBeenCalled();
  },
);
it.each(["agent", "agency"] as const)("rate-limits password changes for %s", async (role) => {
  await signIn(role);
  vi.mocked(checkRateLimit).mockResolvedValue({ rateLimited: true });
  const req = request();
  const response = await handleChangePassword(req);
  expect(response.status).toBe(429);
  expect(await response.json()).toEqual({
    error: "Забагато спроб входу. Спробуйте ще раз через 10 хвилин.",
  });
  expect(checkRateLimit).toHaveBeenCalledWith("login-account", {
    request: req,
    timeout: 1500,
    rateLimitKey: getUserIdentityLookup(role === "agent" ? agent.email : agency.login),
  });
  expect(updateAgentUser).not.toHaveBeenCalled();
  expect(updateAgencyUser).not.toHaveBeenCalled();
});
it.each([
  ["agent", true],
  ["agent", false],
  ["agency", true],
  ["agency", false],
] as const)(
  "rotates the %s session preserving remember=%s and invalidates the old token",
  async (role, rm) => {
    const oldToken = await signIn(role, rm);
    const response = await handleChangePassword(request());
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ success: true });
    const nextCookie = response.cookies.get("auth_token")?.value;
    expect(nextCookie).toBeTruthy();
    expect(nextCookie).not.toBe(oldToken);
    expect((await verifySessionToken(nextCookie!))?.rm).toBe(rm);
    expect(response.headers.get("set-cookie")?.includes("Max-Age=604800")).toBe(rm);
    expect(await getAuthUser()).toBeNull();
    cookie = nextCookie!;
    expect((await getAuthUser())?.sub).toBe(role === "agent" ? agent._id : agency._id);
    const stored = role === "agent" ? agent.password : agency.password;
    expect(role === "agent" ? agent : agency).not.toHaveProperty("passwordResetRequired");
    expect(stored.plain).toBe("fixture-new-password");
    expect(await bcrypt.compare(stored.plain, stored.hash)).toBe(true);
  },
);
