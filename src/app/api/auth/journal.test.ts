import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { getUserIdentityLookup } from "@/shared/lib/server";
import { getAuthUser } from "@/entities/session/server";
import {
  createAgentUser,
  getAgencyByLogin,
  getAgentByEmail,
  getAgentById,
  identityExists,
  updateAgentUser,
} from "@/entities/user/server";

import { POST as password } from "./change-password/route";
import { POST as login } from "./login/route";
import { POST as signup } from "./sign-up/route";

const spies = vi.hoisted(() => ({ record: vi.fn(), compare: vi.fn(), rateLimit: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/entities/error-journal/api/record", () => ({ recordJournalEvent: spies.record }));
vi.mock("@/entities/session/api/getAuthUser", () => ({ getAuthUser: vi.fn() }));
vi.mock("@/entities/user/api/repository", () => ({
  createAgentUser: vi.fn(),
  getAgencyById: vi.fn(),
  getAgencyByLogin: vi.fn(),
  getAgentByEmail: vi.fn(),
  getAgentById: vi.fn(),
  identityExists: vi.fn(),
  updateAgencyUser: vi.fn(),
  updateAgentUser: vi.fn(),
}));
vi.mock("@/features/auth/api/accountRateLimit", () => ({
  LOGIN_RATE_LIMIT_MESSAGE: "rate-limit-fixture",
  isAccountRateLimited: spies.rateLimit,
}));
vi.mock("bcryptjs", () => ({
  default: {
    compare: spies.compare,
    hash: vi.fn(() => "fixture-hash"),
    hashSync: vi.fn(() => "dummy-hash"),
  },
}));

const loginPassword = "fixture-login-marker-6208";
const signupPassword = "fixture-signup-marker-1712";
const currentPassword = "fixture-current-marker-1523";
const newPassword = "fixture-new-marker-9812";
const invalidNew = "NEW!";
const email = "agent@example.com";
const form = {
  email,
  companyName: "Fixture Touring",
  legalCompanyName: "Fixture Touring LLC",
  phone: "+38 (066) 123-45-67",
  edrpou: "12345678",
  city: "Київ",
  taxForm: "fop" as const,
};
const agent = {
  ...form,
  _id: "agent.fixture",
  _rev: "1",
  password: { plain: "fixture-stored", hash: "fixture-hash" },
  isApproved: true,
};
const role = { sub: agent._id, role: "agent" as const, email };
const signupForm = { ...form, password: signupPassword };
const passwordForm = { currentPassword, password: newPassword };
const browser = { ip: "192.0.2.1", userAgent: "fixture browser" };

function send(body: unknown, origin?: string) {
  return new Request("https://example.invalid/api", {
    method: "POST",
    body: JSON.stringify(body),
    headers: {
      "x-real-ip": browser.ip,
      "user-agent": browser.userAgent,
      ...(origin ? { origin } : {}),
    },
  });
}

async function check(pending: Promise<Response>, status: number, error: string) {
  const response = await pending;
  expect(response.status).toBe(status);
  expect(await response.json()).toEqual({ error });
}

function recorded(category: string, code: string, details: object, identity = email) {
  expect(spies.record).toHaveBeenCalledTimes(1);
  expect(spies.record).toHaveBeenCalledWith({
    category,
    code,
    emailIdentities: [identity],
    details: { ...details, request: browser },
  });
  const first: unknown = spies.record.mock.calls[0]?.[0];
  if (!first || typeof first !== "object" || !("emailIdentities" in first))
    throw new Error("Missing event identity");
  expect(first.emailIdentities).toEqual([identity]);
  expect(getUserIdentityLookup(identity)).toMatch(/^[a-f0-9]{64}$/);
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("USER_DATA_MASTER_KEY", Buffer.alloc(32, 7).toString("base64"));
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "debug").mockImplementation(() => {});
});

afterEach(() => {
  const logged = JSON.stringify([
    spies.record.mock.calls,
    ...[console.error, console.warn, console.info, console.log, console.debug].map(
      (fn) => vi.mocked(fn).mock.calls,
    ),
  ]);
  for (const password of [loginPassword, signupPassword, currentPassword, newPassword, invalidNew])
    expect(logged).not.toContain(password);
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

it.each([
  {
    code: "LOGIN_UNKNOWN_USER",
    stored: null,
    match: false,
    limited: false,
    status: 401,
    error: "Невірний email або пароль.",
  },
  {
    code: "LOGIN_NO_PASSWORD",
    stored: { ...agent, password: { plain: "", hash: "" } },
    match: false,
    limited: false,
    status: 401,
    error: "Невірний email або пароль.",
  },
  {
    code: "LOGIN_WRONG_PASSWORD",
    stored: agent,
    match: false,
    limited: false,
    status: 401,
    error: "Невірний email або пароль.",
  },
  {
    code: "LOGIN_NOT_APPROVED",
    stored: { ...agent, isApproved: false },
    match: true,
    limited: false,
    status: 403,
    error: "Зверніться будь ласка до Rich tour щоб вони підтвердили ваш статус агента",
  },
  {
    code: "LOGIN_RATE_LIMITED",
    stored: null,
    match: false,
    limited: true,
    status: 429,
    error: "rate-limit-fixture",
  },
])(
  "records $code and preserves the login response",
  async ({ code, stored, match, limited, status, error }) => {
    vi.mocked(getAgentByEmail).mockResolvedValue(stored);
    vi.mocked(getAgencyByLogin).mockResolvedValue(null);
    spies.rateLimit.mockResolvedValue(limited);
    spies.compare.mockResolvedValue(match);
    await check(
      login(send({ email: ` ${email.toUpperCase()} `, password: loginPassword })),
      status,
      error,
    );
    recorded("login", code, {
      identity: email,
      ...(stored
        ? { accountType: "agent", userId: stored._id, isApproved: stored.isApproved }
        : {}),
    });
  },
);

it("records an agency without a password with its login and ID", async () => {
  vi.mocked(getAgentByEmail).mockResolvedValue(null);
  vi.mocked(getAgencyByLogin).mockResolvedValue({
    _id: "agency.fixture",
    _rev: "1",
    login: "agency-fixture",
    legalAgencyName: "Fixture Agency",
    agencyEmail: email,
    agencyPhone: form.phone,
    mainOfficeEmail: email,
    password: { plain: "", hash: "" },
  });
  await check(
    login(send({ email: "agency-fixture", password: loginPassword })),
    401,
    "Невірний email або пароль.",
  );
  recorded(
    "login",
    "LOGIN_NO_PASSWORD",
    { identity: "agency-fixture", accountType: "agency", userId: "agency.fixture" },
    "agency-fixture",
  );
});

it.each([
  {
    body: { ...signupForm, phone: "invalid-fixture-phone", injected: signupPassword },
    error: "VALIDATION_FAILED",
    fields: { phone: "invalid-fixture-phone", fields: ["phone"] },
  },
  {
    body: { ...signupForm, companyName: "  " },
    error: "MISSING_FIELDS",
    fields: { companyName: "  ", fields: ["companyName"] },
  },
])(
  "records $error signup details with only the allowed form fields",
  async ({ body, error, fields }) => {
    await check(signup(send(body)), 400, error);
    recorded("signup", "SIGNUP_VALIDATION_FAILED", { ...form, ...fields });
  },
);

it("leaves a signup email that contains the password without a search index", async () => {
  const leaked = `${signupPassword}@example.com`;
  await check(
    signup(send({ ...signupForm, email: leaked, phone: "invalid-fixture-phone" })),
    400,
    "VALIDATION_FAILED",
  );
  expect(spies.record).toHaveBeenCalledExactlyOnceWith({
    category: "signup",
    code: "SIGNUP_VALIDATION_FAILED",
    details: {
      ...form,
      email: "[приховано]@example.com",
      phone: "invalid-fixture-phone",
      fields: ["phone"],
      request: browser,
    },
  });
});

it.each([
  { label: "a lone UTF-16 surrogate", typed: `\uD800${signupPassword}`, fields: ["phone"] },
  {
    label: "100 000 Cyrillic letters",
    typed: `${signupPassword}${"ї".repeat(100_000)}`,
    fields: ["phone", "city", "password"],
  },
])("keeps the signup validation answer for a password with $label", async ({ typed, fields }) => {
  await check(
    signup(
      send({
        ...signupForm,
        password: typed,
        city: `Київ ${typed}`,
        phone: "invalid-fixture-phone",
      }),
    ),
    400,
    "VALIDATION_FAILED",
  );
  recorded("signup", "SIGNUP_VALIDATION_FAILED", {
    ...form,
    city: "Київ [приховано]",
    phone: "invalid-fixture-phone",
    fields,
  });
});

it("hides a signup password in a field that carries it URL-encoded in another letter case", async () => {
  const typed = `Пароль-${signupPassword}`;
  await check(
    signup(
      send({
        ...signupForm,
        password: typed,
        site: `https://example.invalid/?p=${encodeURIComponent(typed.toUpperCase())}`,
        phone: "invalid-fixture-phone",
      }),
    ),
    400,
    "VALIDATION_FAILED",
  );
  recorded("signup", "SIGNUP_VALIDATION_FAILED", {
    ...form,
    site: "https://example.invalid/?p=[приховано]",
    phone: "invalid-fixture-phone",
    fields: ["phone"],
  });
});

it.each([
  {
    label: "a short password with a URL form over 256 characters, lower-case hex",
    typed: `${"п".repeat(50)}${signupPassword}`,
    leak: (typed: string) => encodeURIComponent(typed).toLowerCase(),
  },
  {
    label: "a password over 256 characters in another letter case",
    typed: `${"Пароль".repeat(50)}${signupPassword}`,
    leak: (typed: string) =>
      [...typed]
        .map((letter) =>
          letter === letter.toUpperCase() ? letter.toLowerCase() : letter.toUpperCase(),
        )
        .join(""),
  },
])("hides $label in a signup field", async ({ typed, leak }) => {
  const leaked = leak(typed);
  await check(
    signup(send({ ...signupForm, password: typed, city: leaked, phone: "invalid-fixture-phone" })),
    400,
    "VALIDATION_FAILED",
  );
  const event = JSON.stringify(spies.record.mock.calls).toLowerCase();
  expect(event).not.toContain(leaked.toLowerCase());
  expect(event).not.toContain(signupPassword);
});

it("hides a whole signup password that contains a URL with credentials", async () => {
  const typed = `${signupPassword}-https://url-user:url-pass@crm.example.invalid/x`;
  await check(
    signup(send({ ...signupForm, password: typed, city: typed, phone: "invalid-fixture-phone" })),
    400,
    "VALIDATION_FAILED",
  );
  recorded("signup", "SIGNUP_VALIDATION_FAILED", {
    ...form,
    city: "[приховано]",
    phone: "invalid-fixture-phone",
    fields: ["phone", "password"],
  });
});

it("hides an exact long signup password ending in a Greek sigma when a letter follows it", async () => {
  const typed = `${signupPassword}${"α".repeat(300)}Σ`;
  await check(
    signup(
      send({ ...signupForm, password: typed, city: `${typed}β`, phone: "invalid-fixture-phone" }),
    ),
    400,
    "VALIDATION_FAILED",
  );
  expect(JSON.stringify(spies.record.mock.calls)).not.toContain(signupPassword);
});

it("hides a private setting in the User-Agent of a login event", async () => {
  vi.stubEnv("CRM_FIXTURE_TOKEN", "env-fixture-crm-value");
  vi.mocked(getAgentByEmail).mockResolvedValue(null);
  vi.mocked(getAgencyByLogin).mockResolvedValue(null);
  spies.rateLimit.mockResolvedValue(false);
  spies.compare.mockResolvedValue(false);
  const request = new Request("https://example.invalid/api", {
    method: "POST",
    body: JSON.stringify({ email, password: loginPassword }),
    headers: { "x-real-ip": browser.ip, "user-agent": "fixture browser env-fixture-crm-value" },
  });
  await check(login(request), 401, "Невірний email або пароль.");
  expect(spies.record).toHaveBeenCalledWith(
    expect.objectContaining({
      code: "LOGIN_UNKNOWN_USER",
      details: {
        identity: email,
        request: { ...browser, userAgent: "fixture browser [приховано]" },
      },
    }),
  );
});

it("omits a login account ID that equals the typed password", async () => {
  vi.mocked(getAgentByEmail).mockResolvedValue(agent);
  spies.rateLimit.mockResolvedValue(false);
  spies.compare.mockResolvedValue(false);
  await check(login(send({ email, password: agent._id })), 401, "Невірний email або пароль.");
  recorded("login", "LOGIN_WRONG_PASSWORD", {
    accountType: "agent",
    isApproved: true,
    identity: email,
  });
});

it.each([
  { field: "currentPassword", body: { ...passwordForm, currentPassword: agent._id } },
  { field: "password", body: { ...passwordForm, password: agent._id } },
])("omits a password-change account ID that equals the typed $field", async ({ body }) => {
  vi.mocked(getAuthUser).mockResolvedValue(role);
  vi.mocked(getAgentById).mockResolvedValue(agent);
  spies.rateLimit.mockResolvedValue(false);
  spies.compare.mockResolvedValue(false);
  await check(password(send(body)), 400, "Невірний поточний пароль");
  recorded("password", "PASSWORD_WRONG_CURRENT", { identity: email, role: "agent" });
});

it.each([true, false])("records duplicate signup for pre-check=%s", async (existing) => {
  vi.mocked(identityExists).mockResolvedValue(existing);
  vi.mocked(createAgentUser).mockRejectedValue({ statusCode: 409 });
  await check(signup(send(signupForm)), 409, "USER_ALREADY_EXISTS");
  recorded("signup", "SIGNUP_USER_EXISTS", form);
});

it.each([
  {
    code: "PASSWORD_INVALID_NEW",
    body: { ...passwordForm, password: invalidNew },
    status: 400,
    error: "MISSING_PASSWORD",
    stored: agent,
    fields: ["password"],
  },
  {
    code: "PASSWORD_ACCOUNT_NOT_FOUND",
    body: passwordForm,
    status: 404,
    error: "NOT_FOUND",
    stored: null,
  },
  {
    code: "PASSWORD_RATE_LIMITED",
    body: passwordForm,
    status: 429,
    error: "rate-limit-fixture",
    stored: agent,
  },
  {
    code: "PASSWORD_WRONG_CURRENT",
    body: passwordForm,
    status: 400,
    error: "Невірний поточний пароль",
    stored: agent,
  },
  {
    code: "PASSWORD_ACCOUNT_NOT_FOUND",
    body: passwordForm,
    status: 404,
    error: "NOT_FOUND",
    stored: agent,
  },
])(
  "records $code without retaining either password",
  async ({ code, body, status, error, stored, fields }) => {
    vi.mocked(getAuthUser).mockResolvedValue(role);
    vi.mocked(getAgentById).mockResolvedValue(stored);
    spies.rateLimit.mockResolvedValue(status === 429);
    vi.mocked(updateAgentUser).mockResolvedValue(null);
    spies.compare.mockResolvedValue(status === 404);
    await check(password(send(body)), status, error);
    recorded("password", code, {
      identity: email,
      role: "agent",
      userId: agent._id,
      ...(fields ? { fields } : {}),
    });
  },
);

it.each([
  {
    route: login,
    method: getAgentByEmail,
    body: { email, password: loginPassword },
    category: "login",
    code: "LOGIN_SERVER_ERROR",
    marker: loginPassword,
  },
  {
    route: signup,
    method: identityExists,
    body: signupForm,
    category: "signup",
    code: "SIGNUP_SERVER_ERROR",
    marker: signupPassword,
  },
  {
    route: password,
    method: getAgentById,
    body: passwordForm,
    category: "password",
    code: "PASSWORD_SERVER_ERROR",
    marker: currentPassword,
  },
])(
  "records $code and gives Next a new error carrying only the code",
  async ({ route, method, body, category, code, marker }) => {
    const error = new Error(`repository error ${marker}`);
    vi.mocked(getAuthUser).mockResolvedValue(role);
    vi.mocked(method).mockRejectedValue(error);
    const thrown: unknown = await route(send(body)).catch((failure: unknown) => failure);
    expect(thrown).toBeInstanceOf(Error);
    expect(thrown).not.toBe(error);
    expect(thrown).toHaveProperty("message", code);
    expect(thrown).not.toHaveProperty("cause");
    recorded(category, code, { error: { name: "Error", message: "repository error [приховано]" } });
  },
);

it("keeps Origin, honeypot, invalid body and missing session guards without writing events", async () => {
  await check(
    login(send({ email, password: loginPassword }, "https://different.invalid")),
    403,
    "FORBIDDEN_ORIGIN",
  );
  const honeypot = await signup(send({ ...signupForm, website: "fixture-honeypot" }));
  expect(honeypot.status).toBe(201);
  expect(await honeypot.json()).toEqual({ success: true });
  for (const route of [login, signup]) {
    await check(
      route(new Request("https://example.invalid/api", { method: "POST", body: "{" })),
      400,
      "INVALID_BODY",
    );
  }
  vi.mocked(getAuthUser).mockResolvedValue(null);
  await check(password(send(passwordForm)), 401, "UNAUTHORIZED");
  vi.mocked(getAuthUser).mockResolvedValue(role);
  await check(
    password(new Request("https://example.invalid/api", { method: "POST", body: "{" })),
    400,
    "INVALID_BODY",
  );
  expect(spies.record).not.toHaveBeenCalled();
});
