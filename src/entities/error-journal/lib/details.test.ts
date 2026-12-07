import { afterEach, expect, it, vi } from "vitest";

import { journalErrorDetails } from "./journalErrorDetails";
import { requestContext } from "./requestContext";
import { truncateJournalDetails } from "./truncate";

vi.mock("server-only", () => ({}));

afterEach(() => vi.unstubAllEnvs());

it("keeps CRM response data and strips sensitive fields, URL credentials, and secret values", () => {
  vi.stubEnv("JOURNAL_FIXTURE_API_KEY", "env-fixture-value");
  const response = {
    email: "fixture@example.invalid",
    passport: "fixture-passport",
    nested: [{ apiKey: "nested-token-fixture" }],
    echoes: [
      "header-token-fixture",
      "nested-token-fixture",
      "env-fixture-value",
      "url-user-fixture",
      "url-pass-fixture",
    ],
    config: "config-fixture",
    headers: "headers-fixture",
    request: "request-fixture",
  };
  const actual = journalErrorDetails({
    isAxiosError: true,
    name: "FixtureError",
    code: "HTTP_ERROR",
    message: "CRM echoed header-token-fixture",
    config: {
      url: "https://url-user-fixture:url-pass-fixture@example.invalid/order/set/?secret=query-fixture#fragment-fixture",
      headers: { token: "header-token-fixture" },
    },
    response: { status: 422, data: response },
  });
  expect(actual).toEqual({
    name: "FixtureError",
    code: "HTTP_ERROR",
    message: "CRM echoed [приховано]",
    httpStatus: 422,
    endpoint: "https://example.invalid/order/set/",
    response: {
      email: "fixture@example.invalid",
      passport: "fixture-passport",
      nested: [{ apiKey: "[приховано]" }],
      echoes: Array(5).fill("[приховано]"),
    },
  });

  const cause = {
    endpoint: "order/set/",
    response: { errorArray: ["fixture@example.invalid"], currentPassword: "auth-marker-fixture" },
  };
  expect(journalErrorDetails(new Error("CRM refused the order", { cause })).cause).toEqual({
    endpoint: "order/set/",
    response: { errorArray: ["fixture@example.invalid"], currentPassword: "[приховано]" },
  });
});

it("handles cycles, deeply nested values, invalid statuses and throwing getters", () => {
  const body: Record<string, unknown> = {
    get inaccessible() {
      throw new Error("fixture-inaccessible");
    },
  };
  body.cycle = body;
  let node: unknown = "too deep";
  for (let index = 0; index < 12; index++) node = { node };
  body.deep = node;
  const input = {
    get name(): string {
      throw new Error("fixture-error-name");
    },
    isAxiosError: true,
    response: { status: "422", data: body },
  };
  const value = journalErrorDetails(input);
  expect(value.name).toBe("[не прочитано]");
  expect(value.httpStatus).toBeUndefined();
  expect(value.response).toMatchObject({
    inaccessible: "[не прочитано]",
    cycle: "[повторне посилання]",
  });
  expect(JSON.stringify(value)).toContain("[вкладені дані скорочено]");
  expect(JSON.stringify(value)).not.toContain("too deep");
});

it("uses x-real-ip, falls back to the first forwarded address, and bounds the browser details", () => {
  const request = (headers: HeadersInit) => new Request("https://example.invalid", { headers });
  expect(
    requestContext(
      request({
        "x-real-ip": "198.51.100.10",
        "x-forwarded-for": "192.0.2.1, 192.0.2.2",
        "user-agent": "Fixture browser",
      }),
    ),
  ).toEqual({ ip: "198.51.100.10", userAgent: "Fixture browser" });
  expect(requestContext(request({ "x-forwarded-for": "192.0.2.1, 192.0.2.2" }))).toEqual({
    ip: "192.0.2.1",
  });
  expect(requestContext(request({}))).toEqual({});
  expect(
    requestContext(request({ "x-real-ip": "x".repeat(65), "user-agent": "y".repeat(301) })),
  ).toEqual({ ip: "x".repeat(64), userAgent: "y".repeat(300) });
});

it("trims large details deterministically to valid JSON of at most 200,000 characters", () => {
  const details = {
    form: { message: '"'.repeat(220_000) },
    error: { response: "ї".repeat(200_001) },
    id: "fixture",
  };
  const serialized = truncateJournalDetails(details);
  expect(serialized).toBe(truncateJournalDetails(details));
  expect(serialized.length).toBeLessThanOrEqual(200_000);
  const payload = JSON.parse(serialized) as {
    form: { message: string };
    error: { response: string };
    id: string;
  };
  expect(payload.form.message).toMatch(/\[скорочено\]$/);
  expect(payload.error.response).toMatch(/\[скорочено\]$/);
  expect(payload.id).toBe("fixture");
  expect(truncateJournalDetails({ id: "fixture" })).toBe('{"id":"fixture"}');
});

it("hides a protected value in any case, JSON-escaped or URL-encoded, and URL credentials in text", () => {
  const secret = 'Fixture "Pass" word/ї';
  const json = JSON.stringify(secret).slice(1, -1);
  const encoded = encodeURIComponent(secret);
  const message = [
    'echoed fixture "pASS" WORD/Ї',
    json,
    encoded.toLowerCase(),
    encoded.replace(/%20/g, "+"),
    "https://url-user:url-pass@example.invalid/path",
  ].join(" | ");
  const actual = journalErrorDetails({ name: "FixtureError", message }, [secret]);
  expect(actual.message).toBe(
    "echoed [приховано] | [приховано] | [приховано] | [приховано] | https://example.invalid/path",
  );
  expect(JSON.stringify(actual)).not.toMatch(/pass|url-user/i);
});

it("hides a protected value in browser headers regardless of case", () => {
  const request = new Request("https://example.invalid", {
    headers: { "user-agent": "Fixture FIXTURE-PASSWORD browser", "x-real-ip": "198.51.100.10" },
  });
  expect(requestContext(request, ["fixture-password"])).toEqual({
    ip: "198.51.100.10",
    userAgent: "Fixture [приховано] browser",
  });
});

it("drops URL credentials up to the host separator, also with several @ and without a scheme", () => {
  const message = [
    "https://url-user:url@pass@example.invalid/path",
    "//url-user:url-pass@example.invalid/path",
    "mailto:fixture@example.invalid",
    "https://example.invalid/?email=fixture@example.invalid",
  ].join(" | ");
  expect(journalErrorDetails({ message }).message).toBe(
    [
      "https://example.invalid/path",
      "//example.invalid/path",
      "mailto:fixture@example.invalid",
      "https://example.invalid/?email=fixture@example.invalid",
    ].join(" | "),
  );
});

it("collects every string under a secret key, however deeply it is nested", () => {
  const actual = journalErrorDetails({
    message: "outer",
    cause: {
      message: "CRM echoed nested-secret-fixture",
      endpoint: "https://crm.example.invalid/api",
      httpStatus: 400,
      response: { token: { value: ["nested-secret-fixture"] }, note: "nested-secret-fixture" },
    },
  });
  expect(JSON.stringify(actual)).not.toContain("nested-secret-fixture");
  expect(actual.cause).toMatchObject({
    message: "CRM echoed [приховано]",
    response: { token: "[приховано]", note: "[приховано]" },
  });
});

it.each([
  { label: "a lone UTF-16 surrogate", secret: "\uD800fixture-secret" },
  { label: "a 100 000-letter value", secret: `fixture-secret${"ї".repeat(100_000)}` },
  { label: "10 000 values", secret: "fixture-secret", extra: 10_000 },
])("never throws for $label and still hides it", ({ secret, extra = 0 }) => {
  const others = Array.from({ length: extra }, (_, index) => `fixture-other-${index}`);
  const actual = journalErrorDetails({ message: `echo ${secret} ${secret.toUpperCase()}` }, [
    secret,
    ...others,
  ]);
  expect(actual.message).toBe("echo [приховано] [приховано]");
});

it("keeps a URL path with // and an email, and still drops credentials of a standalone address", () => {
  const message = [
    "https://example.invalid/archive//fixture@example.invalid/file",
    "see //url-user:url-pass@example.invalid/path",
    'href="//url-user:url-pass@example.invalid"',
  ].join(" | ");
  expect(journalErrorDetails({ message }).message).toBe(
    [
      "https://example.invalid/archive//fixture@example.invalid/file",
      "see //example.invalid/path",
      'href="//example.invalid"',
    ].join(" | "),
  );
});

it("finds a value under a secret key when an ordinary key reached the same object first", () => {
  const shared = { value: "alias-secret-fixture" };
  const actual = journalErrorDetails({
    isAxiosError: true,
    message: "CRM echoed alias-secret-fixture",
    response: { status: 400, data: { ordinary: shared, token: shared } },
  });
  expect(JSON.stringify(actual)).not.toContain("alias-secret-fixture");
});

it("finds values below the shown depth: in response data and in a deep cause", () => {
  let data: object = { apiKey: "deep-data-fixture" };
  for (let level = 0; level < 12; level += 1) data = { level: data };
  let cause: object = {
    isAxiosError: true,
    message: "deepest",
    config: { headers: { Authorization: "Bearer deep-header-fixture" } },
  };
  for (let level = 0; level < 12; level += 1) cause = { message: `level ${level}`, cause };
  const actual = journalErrorDetails({
    isAxiosError: true,
    message: "echo deep-data-fixture and deep-header-fixture",
    response: { status: 400, data },
    cause,
  });
  expect(actual.message).toBe("echo [приховано] and [приховано]");
  expect(JSON.stringify(actual)).not.toMatch(/deep-(data|header)-fixture/);
});

it("collects string values of an array-valued protected header", () => {
  const actual = journalErrorDetails({
    isAxiosError: true,
    message: "echo array-token-fixture",
    config: { headers: { Authorization: ["Bearer array-token-fixture"] } },
  });
  expect(actual.message).toBe("echo [приховано]");
});

it("keeps no details when the search for protected values does not finish in its budget", () => {
  const data = Array.from({ length: 60_000 }, (_, index) => ({ index }));
  expect(
    journalErrorDetails({
      isAxiosError: true,
      message: "fixture",
      response: { status: 400, data },
    }),
  ).toEqual({ message: "[не прочитано]" });
});

it("finds a long value ending in a Greek sigma when a letter follows it in the text", () => {
  const secret = `${"α".repeat(300)}Σ`;
  const actual = journalErrorDetails({ message: `echo ${secret}β and ${secret.toLowerCase()}` }, [
    secret,
  ]);
  expect(actual.message).toBe("echo [приховано]β and [приховано]");
});

it("keeps no details when a chain of causes is deeper than the discovery limit", () => {
  let error: object = { message: "deepest" };
  for (let level = 0; level < 70; level += 1) error = { message: `level ${level}`, cause: error };
  expect(journalErrorDetails(error)).toEqual({ message: "[не прочитано]" });
});

it("drops credentials of a URL percent-encoded in a query parameter and keeps other values", () => {
  const nested = encodeURIComponent("https://url-user:url-pass@crm.example.invalid/x?y=1");
  const message = [
    `https://example.invalid/login?next=${nested}&email=fixture%40example.invalid`,
    "https://example.invalid/?u=%2F%2Furl-user%3Aurl-pass%40crm.example.invalid%2Fx",
    "https://example.invalid/?q=fixture%40example.invalid%2Fx",
  ].join(" | ");
  expect(journalErrorDetails({ message }).message).toBe(
    [
      `https://example.invalid/login?next=https%3A%2F%2Fcrm.example.invalid%2Fx%3Fy%3D1&email=fixture%40example.invalid`,
      "https://example.invalid/?u=%2F%2Fcrm.example.invalid%2Fx",
      "https://example.invalid/?q=fixture%40example.invalid%2Fx",
    ].join(" | "),
  );
});

it("drops credentials of a URL whose scheme follows a percent-encoded character", () => {
  const message = [
    "https://example.invalid/?next=%20https%3A%2F%2Furl-user%3Aurl-pass%40crm.example.invalid%2Fx",
    "https://example.invalid/?next=%20https://url-user:url-pass@crm.example.invalid/x",
  ].join(" | ");
  expect(journalErrorDetails({ message }).message).toBe(
    [
      "https://example.invalid/?next=%20https%3A%2F%2Fcrm.example.invalid%2Fx",
      "https://example.invalid/?next=%20https://crm.example.invalid/x",
    ].join(" | "),
  );
});

it.each([
  {
    label: "a URL with credentials",
    value: "fixture-prefix-https://url-user:url-pass@crm.example.invalid",
  },
  {
    label: "a scheme-relative URL",
    value: "fixture-prefix //url-user:url-pass@crm.example.invalid",
  },
  { label: "an '@' and a ':'", value: "fixture-prefix https://a:b@c" },
])("hides a whole protected value that contains $label", ({ value }) => {
  const actual = journalErrorDetails({ message: `before ${value}/x after` }, [value]).message;
  expect(actual).toBe("before [приховано]/x after");
});

it("hides a protected value that crosses URL credentials and still drops the rest of them", () => {
  const actual = journalErrorDetails(
    { message: "https://url-user:fixture-crossing-value@crm.example.invalid/x" },
    ["fixture-crossing-value@crm"],
  ).message;
  expect(actual).toBe("https://[приховано].example.invalid/x");
});

it("drops credentials of a nested URL after a leading space written as '+' or '%20'", () => {
  const message = [
    "https://example.invalid/?next=+https%3A%2F%2Furl-user%3Aurl-pass%40crm.example.invalid%2Fx",
    "https://example.invalid/?next=+https://url-user:url-pass@crm.example.invalid/x",
    "https://example.invalid/?next=+%2F%2Furl-user%3Aurl-pass%40crm.example.invalid%2Fx",
    "https://example.invalid/?next=%20%2F%2Furl-user%3Aurl-pass%40crm.example.invalid%2Fx",
    "https://example.invalid/?next=+//url-user:url-pass@crm.example.invalid/x",
    "https://example.invalid/?next=%20//url-user:url-pass@crm.example.invalid/x",
    "svn+ssh://url-user@crm.example.invalid/x",
  ].join(" | ");
  expect(journalErrorDetails({ message }).message).toBe(
    [
      "https://example.invalid/?next=+https%3A%2F%2Fcrm.example.invalid%2Fx",
      "https://example.invalid/?next=+https://crm.example.invalid/x",
      "https://example.invalid/?next=+%2F%2Fcrm.example.invalid%2Fx",
      "https://example.invalid/?next=%20%2F%2Fcrm.example.invalid%2Fx",
      "https://example.invalid/?next=+//crm.example.invalid/x",
      "https://example.invalid/?next=%20//crm.example.invalid/x",
      "svn+ssh://crm.example.invalid/x",
    ].join(" | "),
  );
});

it("keeps ordinary values next to '+' and '//'", () => {
  const message = [
    "fixture+tag@example.invalid",
    "https://example.invalid/a+b//c@d",
    "https://example.invalid/?q=a+b%40c&r=1+%2F%2Fpath",
    "C++ //comment",
  ].join(" | ");
  expect(journalErrorDetails({ message }).message).toBe(message);
});

it("drops URL credentials before a hidden value can break the URL apart", () => {
  const actual = journalErrorDetails(
    {
      message: [
        "https://url-user:url-pass@crm.example.invalid/x",
        `https://example.invalid/?u=${encodeURIComponent("https://url-user:url-pass@crm.example.invalid")}`,
      ].join(" | "),
    },
    ["https"],
  );
  expect(actual.message).not.toMatch(/url-user|url-pass/);
});
