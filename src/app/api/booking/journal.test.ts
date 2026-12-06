import { afterEach, beforeEach, expect, it, vi } from "vitest";

import type { JournalEvent } from "@/entities/error-journal";
import { getAuthUser } from "@/entities/session/server";

import { POST } from "./route";

const spies = vi.hoisted(() => ({
  record: vi.fn<(event: JournalEvent) => void>(),
  departure: vi.fn(),
  travelers: vi.fn(),
  order: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/entities/error-journal/api/record", () => ({ recordJournalEvent: spies.record }));
vi.mock("@/entities/session/api/getAuthUser", () => ({ getAuthUser: vi.fn() }));
vi.mock("@/entities/session/api/getAuthAgentProfile", () => ({ getAuthAgentProfile: vi.fn() }));
vi.mock("@/entities/session/api/getAuthAgencyProfile", () => ({ getAuthAgencyProfile: vi.fn() }));
vi.mock("@/features/booking/api/resolveBookingDeparture", () => ({
  resolveBookingDeparture: spies.departure,
}));
vi.mock("@/features/booking/api/crm/sendTravelersToCrm", () => ({
  sendTravelersToCrm: spies.travelers,
}));
vi.mock("@/features/booking/api/crm/sendOrderToCrm", () => ({ sendOrderToCrm: spies.order }));

const requestId = "00000000-0000-4000-8000-000000000022";
const passport = "ZZ654321";
const email = "booking-fixture@example.com";
const phone = "+38 (066) 123-45-67";
const traveler = {
  name: "Fixture",
  surname: "Traveler",
  phone,
  birthDate: "01.01.2000",
  boardingCity: "Київ",
  passport,
  passportExpiration: "01.01.2035",
};
const booking = {
  requestId,
  tourId: "fixture-tour",
  date: "15.12.2026",
  travelersQty: 1,
  email,
  phone,
  message: "fixture-message",
  companyName: "Fixture Travel",
  travelers: [traveler],
};
const browser = { ip: "192.0.2.2", userAgent: "fixture browser" };

function send(body: unknown) {
  return new Request("https://example.invalid/api/booking", {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "x-real-ip": browser.ip, "user-agent": browser.userAgent },
  });
}

function event(code: string) {
  expect(spies.record).toHaveBeenCalledOnce();
  const recorded = spies.record.mock.calls[0]?.[0];
  expect(recorded).toMatchObject({ category: "booking", code, details: { request: browser } });
  return recorded;
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-15T12:00:00Z"));
  spies.departure.mockResolvedValue({ crmNumber: "fixture-crm-tour" });
  spies.travelers.mockResolvedValue(["fixture-traveler"]);
  spies.order.mockResolvedValue("fixture-order");
  vi.mocked(getAuthUser).mockResolvedValue({ sub: "agent.fixture", role: "agent", crmId: "123" });
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  const logs = JSON.stringify([
    vi.mocked(console.error).mock.calls,
    vi.mocked(console.warn).mock.calls,
  ]);
  for (const value of [email, phone, passport, "marker-crm-token", "fixture-message"])
    expect(logs).not.toContain(value);
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

it.each([
  {
    patch: { requestId: "fixture-id", website: "", headers: { token: "marker-crm-token" } },
    error: "MISSING_BOOKING_IDENTIFIERS",
    id: undefined,
  },
  { patch: { tourId: "" }, error: "MISSING_BOOKING_IDENTIFIERS", id: requestId },
  { patch: { date: "" }, error: "VALIDATION_FAILED", id: requestId },
])(
  "records booking validation failures for $error with a UUID only when available",
  async ({ patch, error, id }) => {
    const response = await POST(send({ ...booking, ...patch }));
    const json: unknown = await response.json();
    expect(response.status).toBe(400);
    expect(json).toMatchObject({ error });
    const recorded = event("BOOKING_VALIDATION_FAILED");
    expect(recorded).toMatchObject({
      emailIdentities: [email],
      details: { form: { email, travelers: [traveler] } },
    });
    if (id) expect(recorded).toHaveProperty("requestId", id);
    else expect(recorded).not.toHaveProperty("requestId");
    if (error === "VALIDATION_FAILED")
      expect(recorded?.details).toHaveProperty("fields", ["Оберіть дату виїзду"]);
    expect(JSON.stringify(recorded)).not.toMatch(/website|headers|marker-crm-token/);
  },
);

it("hides the site's private settings in the strings of a recorded booking form", async () => {
  vi.stubEnv("CRM_FIXTURE_TOKEN", "env-fixture-crm-value");
  const response = await POST(
    send({ ...booking, date: "", message: "pasted env-fixture-crm-value by mistake" }),
  );
  expect(response.status).toBe(400);
  const recorded = event("BOOKING_VALIDATION_FAILED");
  expect(recorded).toHaveProperty("details.form.message", "pasted [приховано] by mistake");
  expect(recorded).toMatchObject({ details: { form: { email, travelers: [traveler] } } });
  expect(JSON.stringify(recorded)).not.toContain("env-fixture-crm-value");
});

it("hides a private setting in the tour ID and in form keys as in the form values", async () => {
  vi.stubEnv("CRM_FIXTURE_TOKEN", "env-fixture-crm-value");
  const response = await POST(
    send({
      ...booking,
      tourId: "env-fixture-crm-value",
      date: "",
      "env-fixture-crm-value": "fixture",
    }),
  );
  expect(response.status).toBe(400);
  const recorded = event("BOOKING_VALIDATION_FAILED");
  expect(recorded).toHaveProperty("details.tourId", "[приховано]");
  expect(JSON.stringify(recorded)).not.toContain("env-fixture-crm-value");
});

it("leaves visitor input alone where a private setting is shorter than 8 characters", async () => {
  vi.stubEnv("CRM_FIXTURE_LOGIN", "Ivan");
  const travelers = [{ ...traveler, surname: "Ivanenko" }];
  const response = await POST(send({ ...booking, date: "", travelers }));
  expect(response.status).toBe(400);
  expect(event("BOOKING_VALIDATION_FAILED")).toMatchObject({ details: { form: { travelers } } });
});

it("leaves out a request ID equal to a private setting from the entry and from the log", async () => {
  const setting = "00000000-0000-4000-8000-0000000000ff";
  vi.stubEnv("CRM_FIXTURE_TOKEN", setting);
  spies.departure.mockRejectedValue(new Error("fixture departure failure"));
  const response = await POST(send({ ...booking, requestId: setting }));
  expect(response.status).toBe(502);
  const recorded = event("BOOKING_DEPARTURE_CHECK_FAILED");
  expect(recorded).not.toHaveProperty("requestId");
  expect(JSON.stringify(recorded)).not.toContain(setting);
  expect(console.error).toHaveBeenCalledWith("Booking [приховано]: BOOKING_DEPARTURE_CHECK_FAILED");
  expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain(setting);
});

it("hides a private setting in the departure date copied from the form into the details", async () => {
  vi.stubEnv("CRM_FIXTURE_SECRET", booking.date);
  spies.order.mockRejectedValue(new Error("fixture order failure"));
  const response = await POST(send(booking));
  expect(response.status).toBe(502);
  const recorded = event("BOOKING_CRM_FAILED");
  expect(recorded).toHaveProperty("details.departure.date", "[приховано]");
  expect(recorded).toHaveProperty("requestId", requestId);
  expect(JSON.stringify(recorded)).not.toContain(booking.date);
});

it.each([
  { code: "BOOKING_VALIDATION_FAILED", status: 400, failing: false },
  { code: "BOOKING_SERVER_ERROR", status: 500, failing: true },
])("hides a private setting in the User-Agent of $code", async ({ code, status, failing }) => {
  vi.stubEnv("CRM_FIXTURE_TOKEN", "env-fixture-crm-value");
  const request = new Request("https://example.invalid/api/booking", {
    method: "POST",
    body: JSON.stringify({ ...booking, date: "" }),
    headers: {
      "x-real-ip": browser.ip,
      "user-agent": "fixture browser env-fixture-crm-value",
    },
  });
  if (failing) {
    vi.spyOn(request, "json").mockResolvedValue({
      get website() {
        throw new Error("fixture-body-read");
      },
    });
  }
  const outcome = await POST(request).then(
    (response) => response.status,
    () => 500,
  );
  expect(outcome).toBe(status);
  expect(spies.record).toHaveBeenCalledOnce();
  const recorded = spies.record.mock.calls[0]?.[0];
  expect(recorded).toMatchObject({
    code,
    details: { request: { ip: browser.ip, userAgent: "fixture browser [приховано]" } },
  });
  expect(JSON.stringify(recorded)).not.toContain("env-fixture-crm-value");
});

it("records unavailable departures without creating a CRM order", async () => {
  spies.departure.mockResolvedValue(null);
  const response = await POST(send(booking));
  expect(response.status).toBe(400);
  expect(event("BOOKING_DEPARTURE_UNAVAILABLE")).toHaveProperty("requestId", requestId);
  expect(spies.travelers).not.toHaveBeenCalled();
  expect(console.error).not.toHaveBeenCalled();
});

it.each([
  { code: "BOOKING_DEPARTURE_CHECK_FAILED", status: 502, method: () => spies.departure },
  { code: "BOOKING_AUTH_FAILED", status: 500, method: () => vi.mocked(getAuthUser) },
  { code: "BOOKING_CRM_FAILED", status: 502, method: () => spies.order },
])(
  "records $code with private diagnostics and writes only the closed code to the console",
  async ({ code, status, method }) => {
    method().mockRejectedValue({
      isAxiosError: true,
      message: "CRM echoed marker-crm-token",
      config: { url: "order/set/", headers: { token: "marker-crm-token" } },
      response: {
        status: 422,
        data: { passport, message: "fixture-response", token: "marker-crm-token" },
      },
    });
    const response = await POST(send(booking));
    expect(response.status).toBe(status);
    const recorded = event(code);
    expect(recorded).toMatchObject({
      requestId,
      details: {
        form: { travelers: [traveler] },
        error: {
          httpStatus: 422,
          response: { passport, message: "fixture-response", token: "[приховано]" },
        },
      },
    });
    expect(JSON.stringify(recorded)).not.toContain("marker-crm-token");
    expect(console.error).toHaveBeenCalledExactlyOnceWith(`Booking ${requestId}: ${code}`);
  },
);

it("records booked travelers and the CRM order number with the complete form", async () => {
  const response = await POST(send(booking));
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ status: "ok", crmOrderId: "fixture-order" });
  expect(event("BOOKING_CREATED")).toMatchObject({
    requestId,
    emailIdentities: [email],
    details: {
      form: booking,
      tourId: booking.tourId,
      departure: { crmNumber: "fixture-crm-tour", date: booking.date },
      agentCrmId: "123",
      crmOrderId: "fixture-order",
      crmTravelerIds: ["fixture-traveler"],
    },
  });
});

it("records unexpected booking exceptions and throws a new error carrying only the code", async () => {
  const failure = new Error("fixture-body-read");
  const request = send(booking);
  vi.spyOn(request, "json").mockResolvedValue({
    get website() {
      throw failure;
    },
  });
  const thrown: unknown = await POST(request).catch((error: unknown) => error);
  expect(thrown).toBeInstanceOf(Error);
  expect(thrown).not.toBe(failure);
  expect(thrown).toHaveProperty("message", "BOOKING_SERVER_ERROR");
  expect(thrown).not.toHaveProperty("cause");
  expect(event("BOOKING_SERVER_ERROR")).toHaveProperty(
    "details.error.message",
    "fixture-body-read",
  );
});

it("leaves honeypot and invalid JSON responses outside the journal", async () => {
  expect(await (await POST(send({ website: "fixture-honeypot" }))).json()).toEqual({
    status: "ok",
  });
  const malformed = new Request("https://example.invalid/api/booking", {
    method: "POST",
    body: "{",
  });
  expect(await (await POST(malformed)).json()).toEqual({ error: "INVALID_BODY" });
  expect(spies.record).not.toHaveBeenCalled();
});
