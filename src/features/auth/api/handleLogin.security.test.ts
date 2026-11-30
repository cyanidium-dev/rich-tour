import { checkRateLimit } from "@vercel/firewall";
import bcrypt from "bcryptjs";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { verifySessionToken } from "@/lib/auth/session";
import { getUserIdentityLookup } from "@/lib/sanity/users/crypto";
import {
  getAgencyByLogin,
  getAgentByEmail,
  type AgencyUser,
  type AgentUser,
} from "@/lib/sanity/users/repository";

import { handleLogin } from "./handleLogin";

vi.mock("server-only", () => ({}));
vi.mock("@vercel/firewall", () => ({ checkRateLimit: vi.fn() }));
vi.mock("@/lib/sanity/users/repository", () => ({
  getAgentByEmail: vi.fn(),
  getAgencyByLogin: vi.fn(),
}));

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
  password: { plain: "fixture-password", hash: "fixture-stored-hash" },
  isApproved: true,
};
const agency: AgencyUser = {
  _id: "agency.fixture",
  _rev: "fixture",
  login: "fixture-agency",
  legalAgencyName: "Fixture",
  agencyEmail: "agency@example.invalid",
  agencyPhone: "fixture-phone",
  mainOfficeEmail: "office@example.invalid",
  password: agent.password,
};
const request = (body: object = { email: agent.email, password: "fixture-password" }) =>
  new Request("http://localhost/api/auth/login", { method: "POST", body: JSON.stringify(body) });
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("JWT_SECRET", "fixture-session-key-for-security-tests-only");
  vi.stubEnv("USER_DATA_MASTER_KEY", Buffer.alloc(32, 7).toString("base64"));
  vi.mocked(getAgentByEmail).mockResolvedValue(agent);
  vi.mocked(getAgencyByLogin).mockResolvedValue(null);
  vi.mocked(checkRateLimit).mockResolvedValue({ rateLimited: false });
  vi.spyOn(bcrypt, "compare").mockImplementation(async () => true);
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

it("keeps the agency session role when agency data contains an email key", async () => {
  vi.mocked(getAgentByEmail).mockResolvedValue(null);
  const withEmail = { ...agency, email: "fixture-extra@example.invalid" };
  vi.mocked(getAgencyByLogin).mockResolvedValue(withEmail);
  const response = await handleLogin(
    request({ email: agency.login, password: "fixture-password" }),
  );
  expect(await response.json()).toEqual({ role: "agency" });
  const session = await verifySessionToken(response.cookies.get("auth_token")!.value);
  expect(session).toMatchObject({ sub: agency._id, role: "agency", login: agency.login });
});

it.each([
  "unknown",
  "agent-without-hash",
  "agency-without-hash",
  "agent-wrong-password",
  "agency-wrong-password",
])("returns the same credentials error and performs bcrypt comparison for %s", async (kind) => {
  if (kind === "unknown" || kind.startsWith("agency"))
    vi.mocked(getAgentByEmail).mockResolvedValue(null);
  if (kind === "agent-without-hash")
    vi.mocked(getAgentByEmail).mockResolvedValue({ ...agent, password: { plain: "", hash: "" } });
  if (kind.startsWith("agency"))
    vi.mocked(getAgencyByLogin).mockResolvedValue({
      ...agency,
      password: kind.endsWith("without-hash") ? { plain: "", hash: "" } : agency.password,
    });
  vi.mocked(bcrypt.compare).mockImplementation(async () => false);
  const response = await handleLogin(request());
  expect(response.status).toBe(401);
  expect(await response.json()).toEqual({ error: "Невірний email або пароль." });
  expect(bcrypt.compare).toHaveBeenCalledOnce();
  if (kind === "unknown" || kind.endsWith("without-hash"))
    expect(vi.mocked(bcrypt.compare).mock.calls[0][1]).toMatch(/^\$2[aby]\$10\$/);
});
it.each([true, false])("checks approval only after password validity=%s", async (valid) => {
  vi.mocked(getAgentByEmail).mockResolvedValue({ ...agent, isApproved: false });
  vi.mocked(bcrypt.compare).mockImplementation(async () => valid);
  const response = await handleLogin(request());
  expect(response.status).toBe(valid ? 403 : 401);
  expect(await response.json()).toEqual({
    error: valid
      ? "Зверніться будь ласка до Rich tour щоб вони підтвердили ваш статус агента"
      : "Невірний email або пароль.",
  });
  expect(bcrypt.compare).toHaveBeenCalledOnce();
});
it("rejects rate-limited accounts before looking up or comparing passwords", async () => {
  vi.mocked(checkRateLimit).mockResolvedValue({ rateLimited: true });
  const response = await handleLogin(request());
  expect(response.status).toBe(429);
  expect(await response.json()).toEqual({
    error: "Забагато спроб входу. Спробуйте ще раз через 10 хвилин.",
  });
  expect(bcrypt.compare).not.toHaveBeenCalled();
  expect(getAgentByEmail).not.toHaveBeenCalled();
});
it("passes the HMAC lookup key and SDK timeout to the account limiter", async () => {
  const req = request();
  expect((await handleLogin(req)).status).toBe(200);
  expect(checkRateLimit).toHaveBeenCalledWith("login-account", {
    request: req,
    rateLimitKey: getUserIdentityLookup(agent.email),
    timeout: 1500,
  });
  expect(vi.mocked(checkRateLimit).mock.calls[0][1]?.rateLimitKey).not.toContain(agent.email);
});
it.each([new Error("fixture-sdk-error"), new DOMException("fixture-timeout", "TimeoutError")])(
  "fails open on limiter errors without logging identity",
  async (error) => {
    vi.mocked(checkRateLimit).mockRejectedValue(error);
    expect((await handleLogin(request())).status).toBe(200);
    expect(console.warn).toHaveBeenCalledOnce();
    expect(JSON.stringify(vi.mocked(console.warn).mock.calls)).not.toContain(agent.email);
  },
);
it("continues login when the SDK aborts a hanging limiter at its configured timeout", async () => {
  vi.useFakeTimers();
  vi.mocked(checkRateLimit).mockImplementation(
    (_id, options) =>
      new Promise((_resolve, reject) => {
        setTimeout(
          () => reject(new DOMException("fixture-timeout", "TimeoutError")),
          options?.timeout ?? 10000,
        );
      }),
  );
  const response = handleLogin(request());
  await vi.advanceTimersByTimeAsync(1501);
  expect((await response).status).toBe(200);
});
it("continues login when the firewall rule is not configured", async () => {
  vi.mocked(checkRateLimit).mockResolvedValue({ rateLimited: false, error: "not-found" });
  expect((await handleLogin(request())).status).toBe(200);
});
it.each([
  { email: "x".repeat(255), password: "fixture" },
  { email: agent.email, password: "x".repeat(201) },
])("rejects oversized credentials before calling external services", async (body) => {
  expect((await handleLogin(request(body))).status).toBe(400);
  expect(checkRateLimit).not.toHaveBeenCalled();
  expect(getAgentByEmail).not.toHaveBeenCalled();
});
