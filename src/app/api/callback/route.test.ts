import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { z } from "zod";

import { getSiteContacts } from "@/entities/site-content/server";

import { POST } from "./route";

vi.mock("server-only", () => ({}));
vi.mock("@/entities/site-content/server", () => ({ getSiteContacts: vi.fn() }));

const name = "Тестовий Клієнт";
const phone = "+38 (067) 123-45-67";
const message = "Вигадане повідомлення для тесту";
const apiKey = "re_fixture_private_key";
const recipient = "office@example.invalid";
const valid = { name, phone, message, website: "" };

const fetchMock = vi.fn<typeof fetch>();
const contacts = (email: string) => ({
  address: "Вигадана адреса",
  map: null,
  phone_1: "+380000000000",
  phone_2: null,
  phone_3: null,
  email,
  working: "Пн-Пт",
  weekend: null,
  instagram: null,
  facebook: null,
});
const request = (body: string, headers: Record<string, string> = {}) =>
  new Request("http://localhost:3000/api/callback", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body,
  });
const send = (value: unknown) => POST(request(JSON.stringify(value)));
const logged = (log: { mock: { calls: unknown[][] } }) =>
  log.mock.calls.map((call) => call.map(String).join(" ")).join("\n");

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("RESEND_API_KEY", apiKey);
  vi.stubEnv("CALLBACK_EMAIL_FROM", "Rich Tour <noreply@example.invalid>");
  vi.mocked(getSiteContacts).mockResolvedValue(contacts(` ${recipient} `));
  fetchMock.mockResolvedValue(new Response(JSON.stringify({ id: "email-1" }), { status: 200 }));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

it("rejects a body that is not JSON", async () => {
  const response = await POST(request("{"));
  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({ error: "INVALID_BODY" });
  expect(fetchMock).not.toHaveBeenCalled();
});

it("answers a filled honeypot like a success without sending an email", async () => {
  const response = await send({ ...valid, website: "fixture-bot" });
  expect(response.status).toBe(201);
  expect(await response.json()).toEqual({ ok: true });
  expect(fetchMock).not.toHaveBeenCalled();
  expect(getSiteContacts).not.toHaveBeenCalled();
});

it.each([
  { ...valid, name: "" },
  { ...valid, phone: "+38 (150) 123-45-67" },
  { ...valid, message: "x".repeat(201) },
  null,
  [],
])("rejects values the callback form would not send: %j", async (value) => {
  const response = await send(value);
  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({ error: "VALIDATION_FAILED" });
  expect(fetchMock).not.toHaveBeenCalled();
});

it.each([null, "", "   "])("is unavailable without a recipient email (%j)", async (email) => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(getSiteContacts).mockResolvedValue(email === null ? null : contacts(email));
  const response = await send(valid);
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ error: "CALLBACK_UNAVAILABLE" });
  expect(logged(log)).toBe("Callback email is not configured: recipient");
  expect(fetchMock).not.toHaveBeenCalled();
});

it("is unavailable when the recipient cannot be loaded", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(getSiteContacts).mockRejectedValue(new Error("Sanity unavailable"));
  const response = await send(valid);
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ error: "CALLBACK_UNAVAILABLE" });
  expect(logged(log)).toContain("Callback email is not configured: recipient");
  expect(fetchMock).not.toHaveBeenCalled();
});

it.each(["RESEND_API_KEY", "CALLBACK_EMAIL_FROM"])(
  "is unavailable without %s and logs only the variable name",
  async (variable) => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubEnv(variable, "");
    const response = await send(valid);
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: "CALLBACK_UNAVAILABLE" });
    expect(logged(log)).toBe(`Callback email is not configured: ${variable}`);
    expect(fetchMock).not.toHaveBeenCalled();
  },
);

it.each([
  [
    "an error response",
    () => fetchMock.mockResolvedValue(new Response(`bad ${phone}`, { status: 422 })),
    { reason: "response", status: 422 },
  ],
  [
    "a network error",
    () =>
      fetchMock.mockRejectedValue(
        new TypeError(`fetch failed for ${name}`, { cause: { code: "ECONNRESET" } }),
      ),
    { reason: "network", causeCode: "ECONNRESET" },
  ],
  [
    "a timeout",
    () => fetchMock.mockRejectedValue(new DOMException("The operation timed out.", "TimeoutError")),
    { reason: "timeout" },
  ],
])("reports a failed send after %s with fixed-format details only", async (_, fail, details) => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  fail();
  const response = await send(valid);
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ error: "CALLBACK_SEND_FAILED" });
  expect(log).toHaveBeenCalledOnce();
  expect(log.mock.calls[0]).toEqual(["Callback email failed:", JSON.stringify(details)]);
});

it("logs the Resend status and error code but not its message", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  fetchMock.mockResolvedValue(
    new Response('{"statusCode":403,"name":"validation_error","message":"domain not verified"}', {
      status: 403,
    }),
  );
  expect((await send(valid)).status).toBe(503);
  expect(logged(log)).toBe(
    'Callback email failed: {"reason":"response","status":403,"providerError":"validation_error"}',
  );
});

it("keeps short, trimmed and unmasked request values that Resend echoes out of the log", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const echoed = "Ія 380671234567 Тестове питання";
  fetchMock.mockResolvedValue(
    new Response(JSON.stringify({ name: "validation_error", message: echoed, detail: echoed }), {
      status: 422,
    }),
  );
  const response = await send({ ...valid, name: "Ія", message: "  Тестове питання  " });
  expect(response.status).toBe(503);
  const text = logged(log);
  for (const value of ["Ія", "380671234567", "Тестове питання", apiKey, recipient])
    expect(text).not.toContain(value);
});

// A request on the name "Olena" with the note "CALLBACKNOTE" (both fictional): values that fit
// the code fields by form must still stay out of the log.
const codeShaped = { ...valid, name: "Olena", message: "CALLBACKNOTE" };

it.each([
  ["a lowercase echo of the name", { name: "olena" }],
  ["the name as given", { name: "Olena" }],
  ["the note", { name: "CALLBACKNOTE" }],
  ["a code-like value outside the Resend list", { name: "olena_callbacknote" }],
])("does not log %s in the Resend error code", async (_, body) => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  fetchMock.mockResolvedValue(new Response(JSON.stringify(body), { status: 422 }));
  expect((await send(codeShaped)).status).toBe(503);
  expect(logged(log)).toBe('Callback email failed: {"reason":"response","status":422}');
});

it("does not log the exception name or a cause code outside the network list", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const error = new Error("CALLBACKNOTE Olena", { cause: { code: "CALLBACKNOTE" } });
  error.name = "Olena";
  fetchMock.mockRejectedValue(error);
  const response = await send(codeShaped);
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ error: "CALLBACK_SEND_FAILED" });
  expect(logged(log)).toBe('Callback email failed: {"reason":"network"}');
});

it.each([
  [
    "the cause",
    () => {
      const error = new TypeError("fetch failed");
      Object.defineProperty(error, "cause", {
        get() {
          throw new Error("unreadable cause");
        },
      });
      return error;
    },
  ],
  [
    "the name",
    () => {
      const error = new TypeError("fetch failed");
      Object.defineProperty(error, "name", {
        get() {
          throw new Error("unreadable name");
        },
      });
      return error;
    },
  ],
])("still answers 503 when %s of the exception cannot be read", async (_, make) => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  fetchMock.mockRejectedValue(make());
  const response = await send(valid);
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ error: "CALLBACK_SEND_FAILED" });
  expect(log.mock.calls).toEqual([["Callback email failed:", '{"reason":"network"}']]);
});

// A substituted response may report values of any type: they must not reach the log or pass
// for success.
function substitutedResponse(fields: { ok?: unknown; status?: unknown }) {
  const response = new Response(JSON.stringify({ name: "validation_error" }), { status: 422 });
  for (const [key, value] of Object.entries(fields))
    Object.defineProperty(response, key, { get: () => value });
  return response;
}

it("treats only a real true ok as success", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  fetchMock.mockResolvedValue(substitutedResponse({ ok: "false" }));
  const response = await send(valid);
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ error: "CALLBACK_SEND_FAILED" });
  expect(logged(log)).toBe(
    'Callback email failed: {"reason":"response","status":422,"providerError":"validation_error"}',
  );
});

it.each([
  ["a string", "CALLBACKNOTE"],
  [
    "an object that fails to serialise",
    {
      toJSON() {
        throw new Error("unserialisable status");
      },
    },
  ],
  ["a number that is not an HTTP status", 42],
])("logs no status when the response reports %s", async (_, status) => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  fetchMock.mockResolvedValue(substitutedResponse({ ok: false, status }));
  const response = await send(codeShaped);
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ error: "CALLBACK_SEND_FAILED" });
  expect(log.mock.calls).toEqual([
    ["Callback email failed:", '{"reason":"response","providerError":"validation_error"}'],
  ]);
});

it("still answers 503 when the Resend error body cannot be read", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  fetchMock.mockResolvedValue(new Response("not json", { status: 500 }));
  expect((await send(valid)).status).toBe(503);
  expect(logged(log)).toBe('Callback email failed: {"reason":"response","status":500}');
});

it("limits the Resend request to 10 seconds", async () => {
  const signal = new AbortController().signal;
  const timeout = vi.spyOn(AbortSignal, "timeout").mockReturnValue(signal);
  await send(valid);
  expect(timeout).toHaveBeenCalledExactlyOnceWith(10_000);
  expect(fetchMock.mock.calls[0]?.[1]?.signal).toBe(signal);
});

it("checks the honeypot before the form fields", async () => {
  const response = await send({ name: "", phone: "", message: "", website: "fixture-bot" });
  expect(response.status).toBe(201);
  expect(fetchMock).not.toHaveBeenCalled();
});

it.each([5, true, null, {}, []].map((website) => ({ website })))(
  "rejects a honeypot value that is not a string: $website",
  async ({ website }) => {
    const response = await send({ ...valid, website });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "VALIDATION_FAILED" });
    expect(fetchMock).not.toHaveBeenCalled();
  },
);

it.each([
  ["2026-12-04T21:30:00Z", "04.12.2026 23:30"],
  ["2026-07-01T21:30:00Z", "02.07.2026 00:30"],
])("sends one email through Resend at %s", async (now, kyivTime) => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(now));
  const response = await send(valid);
  expect(response.status).toBe(201);
  expect(await response.json()).toEqual({ ok: true });
  expect(fetchMock).toHaveBeenCalledOnce();
  const [url, init] = fetchMock.mock.calls[0] ?? [];
  expect(url).toBe("https://api.resend.com/emails");
  expect(init?.method).toBe("POST");
  expect(init?.headers).toEqual({
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
  });
  expect(init?.signal).toBeInstanceOf(AbortSignal);
  expect(JSON.parse(String(init?.body))).toEqual({
    from: "Rich Tour <noreply@example.invalid>",
    to: [recipient],
    subject: "Зворотний дзвінок з сайту",
    text: `Ім'я: ${name}\nТелефон: ${phone}\nПовідомлення: ${message}\nЧас: ${kyivTime}`,
  });
});

it("writes a dash for an empty message", async () => {
  await send({ ...valid, message: "  " });
  const body = z
    .object({ text: z.string() })
    .parse(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body)));
  expect(body.text.split("\n")).toContain("Повідомлення: —");
});

it("rejects a request from another site without sending", async () => {
  const response = await POST(
    request(JSON.stringify(valid), { origin: "https://evil.example", host: "localhost:3000" }),
  );
  expect(response.status).toBe(403);
  expect(fetchMock).not.toHaveBeenCalled();
});
