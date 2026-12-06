import { afterEach, beforeEach, expect, it, vi } from "vitest";

import type { JournalEvent } from "@/entities/error-journal";
import { getSiteContacts } from "@/entities/site-content/server";

import { POST } from "./route";

const spies = vi.hoisted(() => ({
  record: vi.fn<(event: JournalEvent) => void>(),
  fetch: vi.fn<typeof fetch>(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/entities/error-journal/api/record", () => ({ recordJournalEvent: spies.record }));
vi.mock("@/entities/site-content/server", () => ({ getSiteContacts: vi.fn() }));

const details = {
  name: "Тестовий Клієнт",
  phone: "+38 (066) 123-45-67",
  message: "Тестове повідомлення",
};
const apiKey = "fixture-resend-key";
const browser = { ip: "192.0.2.3", userAgent: "fixture callback browser" };

function send(body: unknown = details) {
  return POST(
    new Request("https://example.invalid/api/callback", {
      method: "POST",
      body: JSON.stringify(body),
      headers: { "x-real-ip": browser.ip, "user-agent": browser.userAgent },
    }),
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("fetch", spies.fetch);
  vi.stubEnv("RESEND_API_KEY", apiKey);
  vi.stubEnv("CALLBACK_EMAIL_FROM", "fixture@example.invalid");
  vi.mocked(getSiteContacts).mockResolvedValue({
    address: "Вигадана адреса",
    map: null,
    phone_1: details.phone,
    phone_2: null,
    phone_3: null,
    email: "office@example.invalid",
    working: "Пн-Пт",
    weekend: null,
    instagram: null,
    facebook: null,
  });
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  const logs = JSON.stringify([
    vi.mocked(console.error).mock.calls,
    vi.mocked(console.warn).mock.calls,
  ]);
  for (const value of [...Object.values(details), apiKey]) expect(logs).not.toContain(value);
  expect(JSON.stringify(spies.record.mock.calls)).not.toContain(apiKey);
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it.each(["recipient", "RESEND_API_KEY", "CALLBACK_EMAIL_FROM"] as const)(
  "records an unavailable callback when %s is missing",
  async (missing) => {
    if (missing === "recipient") vi.mocked(getSiteContacts).mockResolvedValue(null);
    else vi.stubEnv(missing, undefined);
    const response = await send();
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: "CALLBACK_UNAVAILABLE" });
    expect(spies.record).toHaveBeenCalledExactlyOnceWith({
      category: "callback",
      code: "CALLBACK_UNAVAILABLE",
      details: { ...details, request: browser, missing },
    });
    expect(console.error).toHaveBeenCalledExactlyOnceWith(
      `Callback email is not configured: ${missing}`,
    );
    expect(spies.fetch).not.toHaveBeenCalled();
  },
);

it("keeps recipient lookup errors in the callback journal", async () => {
  vi.mocked(getSiteContacts).mockRejectedValue(new Error("Sanity unavailable"));
  expect((await send()).status).toBe(503);
  expect(spies.record).toHaveBeenCalledExactlyOnceWith({
    category: "callback",
    code: "CALLBACK_UNAVAILABLE",
    details: {
      ...details,
      request: browser,
      missing: "recipient",
      error: { name: "Error", message: "Sanity unavailable" },
    },
  });
});

it.each([
  {
    result: () =>
      spies.fetch.mockResolvedValue(
        new Response(JSON.stringify({ name: "validation_error", message: apiKey }), {
          status: 422,
        }),
      ),
    failure: { reason: "response", status: 422, providerError: "validation_error" },
  },
  {
    result: () => spies.fetch.mockRejectedValue(new DOMException(apiKey, "TimeoutError")),
    failure: { reason: "timeout" },
  },
  {
    result: () =>
      spies.fetch.mockRejectedValue(new Error(apiKey, { cause: { code: "ECONNRESET" } })),
    failure: { reason: "network", causeCode: "ECONNRESET" },
  },
])(
  "records a callback send failure with its closed $failure.reason details",
  async ({ result, failure }) => {
    result();
    const response = await send();
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: "CALLBACK_SEND_FAILED" });
    expect(spies.record).toHaveBeenCalledExactlyOnceWith({
      category: "callback",
      code: "CALLBACK_SEND_FAILED",
      details: { ...details, request: browser, ...failure },
    });
    expect(console.error).toHaveBeenCalledExactlyOnceWith(
      "Callback email failed:",
      JSON.stringify(failure),
    );
  },
);

it("leaves successful sends and honeypots outside the callback journal", async () => {
  spies.fetch.mockResolvedValue(new Response(null, { status: 200 }));
  for (const request of [details, { ...details, website: "fixture-honeypot" }]) {
    const response = await send(request);
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ ok: true });
  }
  expect(spies.fetch).toHaveBeenCalledOnce();
  expect(spies.record).not.toHaveBeenCalled();
});
