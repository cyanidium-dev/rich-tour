import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { bookingSchema, emptyTraveler } from "../model/schemas";
import { POST } from "./handleBooking";

const { write, departure } = vi.hoisted(() => ({
  write: vi.fn<(endpoint: string, payload: unknown) => Promise<unknown>>(),
  departure: vi.fn<() => Promise<{ crmNumber: string }>>(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/entities/session/server", () => ({ getAuthUser: async () => null }));
vi.mock("./resolveBookingDeparture", () => ({ resolveBookingDeparture: departure }));
vi.mock("@/shared/api/crm-server", () => ({
  crmWrite: write,
  postToCrm: (payload: unknown, endpoint: string) => write(endpoint, payload),
}));
const id = "550e8400-e29b-41d4-a716-446655440000";
const duplicate = "Цей номер паспорта вже вказано для іншого туриста";
const traveler = () => ({
  ...emptyTraveler(),
  name: "Anna",
  surname: "Smith",
  phone: "+38 (067) 123-45-67",
  birthDate: "01.01.2000",
  boardingCity: "Kyiv",
  passport: "AA123456",
  passportExpiration: "01.01.2035",
});
const body = () => ({
  requestId: id,
  tourId: "7",
  date: "15.12.2030",
  travelersQty: 1,
  email: "fixture@example.com",
  phone: "+38 (067) 123-45-67",
  message: "",
  travelers: [traveler()],
});
const request = (value: unknown) =>
  new Request("https://example.invalid/api/booking", {
    method: "POST",
    body: JSON.stringify(value),
  });
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-04T10:00:00Z"));
  departure.mockReset().mockResolvedValue({ crmNumber: "7" });
  write.mockReset().mockImplementation((endpoint, payload) =>
    Promise.resolve({
      dataArray:
        endpoint === "contact/set/"
          ? Array.from(
              { length: Array.isArray(payload) ? payload.length : 0 },
              (_, index) => index + 1,
            )
          : [7],
    }),
  );
});
afterEach(() => vi.useRealTimers());

it.each([{}, 123, "request"])(
  "rejects a non UUID request id %j before departure and CRM requests",
  async (requestId) => {
    const response = await POST(request({ ...body(), requestId }));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "MISSING_BOOKING_IDENTIFIERS" });
    expect(departure).not.toHaveBeenCalled();
    expect(write).not.toHaveBeenCalled();
  },
);
it.each([id, id.toUpperCase()])("accepts UUID request id %s", async (requestId) => {
  expect((await POST(request({ ...body(), requestId }))).status).toBe(200);
});
it("rejects a repeated passport on the server with the field message before CRM", async () => {
  const response = await POST(
    request({ ...body(), travelersQty: 2, travelers: [traveler(), traveler()] }),
  );
  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({ error: "VALIDATION_FAILED", fields: [duplicate] });
  expect(write).not.toHaveBeenCalled();
  expect(departure).not.toHaveBeenCalled();
});
it("normalizes passport comparisons and places browser issues on subsequent travelers", () => {
  const travelers = ["aa123456", " AA123456 ", "AA123456"].map((passport) => ({
    ...traveler(),
    passport,
    passportInProgress: true,
  }));
  const result = bookingSchema.safeParse({ ...body(), travelersQty: 3, travelers });
  expect(result.success).toBe(false);
  if (!result.success)
    expect(result.error.issues).toEqual([
      expect.objectContaining({ path: ["travelers", 1, "passport"], message: duplicate }),
      expect.objectContaining({ path: ["travelers", 2, "passport"], message: duplicate }),
    ]);
});
it.each([true, false])(
  "allows two travelers with distinct or empty passports, empty=%s",
  async (empty) => {
    const travelers = ["AA123456", "BB123456"].map((passport) => ({
      ...traveler(),
      passport: empty ? "" : passport,
      passportInProgress: empty,
    }));
    expect(bookingSchema.safeParse({ ...body(), travelersQty: 2, travelers }).success).toBe(true);
    expect((await POST(request({ ...body(), travelersQty: 2, travelers }))).status).toBe(200);
  },
);
it("pins the same contact and order external ids for two identical server submissions", async () => {
  const travelers = [
    traveler(),
    ...Array.from({ length: 2 }, () => ({ ...traveler(), passport: "", passportInProgress: true })),
  ];
  const value = { ...body(), travelersQty: 3, travelers };
  expect((await POST(request(value))).status).toBe(200);
  expect((await POST(request(value))).status).toBe(200);
  const contacts = write.mock.calls
    .filter(([endpoint]) => endpoint === "contact/set/")
    .map(([, payload]) => payload as { externalid: string }[]);
  const orders = write.mock.calls
    .filter(([endpoint]) => endpoint === "order/set/")
    .map(([, payload]) => payload as { externalid: string }[]);
  expect(contacts[0]?.map((row) => row.externalid)).toEqual([
    "AA123456",
    `${id}:traveler:1`,
    `${id}:traveler:2`,
  ]);
  expect(contacts[1]).toEqual(contacts[0]);
  expect(orders[0]?.[0]?.externalid).toBe(id);
  expect(orders[1]).toEqual(orders[0]);
});
