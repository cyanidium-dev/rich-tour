import { expect, it } from "vitest";

import {
  insuranceCodeChecksumError,
  insuranceCodeFormatError,
  insuranceCodeRequired,
} from "./insurance";
import { bookingRequestSchema } from "./requestSchema";
import { bookingSchema, emptyTraveler } from "./schemas";

export const validBooking = () => ({
  date: "15.12.2026",
  travelersQty: 1,
  companyName: "",
  email: "test@example.com",
  phone: "+38 (067) 123-45-67",
  message: "",
  travelers: [
    {
      ...emptyTraveler(),
      name: "Anna",
      surname: "Smith",
      phone: "+38 (067) 123-45-67",
      birthDate: "01.01.2000",
      boardingCity: "Kyiv",
      passport: "AA123456",
      passportExpiration: "01.01.2030",
    },
  ],
});
it.each([
  ["name", 50],
  ["surname", 50],
  ["boardingCity", 200],
  ["email", 254],
  ["companyName", 200],
  ["message", 200],
] as const)("bounds booking %s to %s characters in browser and API schemas", (field, limit) => {
  const candidate = (size: number) => {
    const value = validBooking();
    const text = field === "email" ? "a".repeat(size - 12) + "@example.com" : "A".repeat(size);
    if (field === "name" || field === "surname" || field === "boardingCity")
      value.travelers[0]![field] = text;
    else value[field] = text;
    return { ...value, requestId: "550e8400-e29b-41d4-a716-446655440000", tourId: "fixture-tour" };
  };
  for (const schema of [bookingSchema, bookingRequestSchema]) {
    expect(schema.safeParse(candidate(limit)).success).toBe(true);
    expect(schema.safeParse(candidate(limit + 1)).success).toBe(false);
  }
});
it("accepts 50 travelers and rejects 51 in browser and API schemas", () => {
  const value = validBooking();
  for (const schema of [bookingSchema, bookingRequestSchema]) {
    const candidate = (qty: number) => ({
      ...value,
      travelersQty: qty,
      travelers: Array.from({ length: qty }, (_, index) => ({
        ...value.travelers[0],
        passport: `AA${String(index).padStart(6, "0")}`,
      })),
      requestId: "550e8400-e29b-41d4-a716-446655440000",
      tourId: "fixture-tour",
    });
    expect(schema.safeParse(candidate(50)).success).toBe(true);
    expect(schema.safeParse(candidate(51)).success).toBe(false);
  }
});
it("validates conditional passport fields and existing date rules", () => {
  const v = validBooking();
  expect(bookingSchema.safeParse(v).success).toBe(true);
  v.travelers[0]!.passport = "bad";
  expect(bookingSchema.safeParse(v).success).toBe(false);
  v.travelers[0]!.passportInProgress = true;
  v.travelers[0]!.passportExpiration = "";
  expect(bookingSchema.safeParse(v).success).toBe(true);
  v.travelers[0]!.birthDate = "01.01.2099";
  expect(bookingSchema.safeParse(v).success).toBe(false);
});
it("keeps quantity, contact, message and server numeric coercion rules", () => {
  const v = validBooking();
  for (const qty of [null, 0, -1, 1.5])
    expect(bookingSchema.safeParse({ ...v, travelersQty: qty }).success).toBe(false);
  expect(bookingSchema.safeParse({ ...v, message: "x".repeat(201) }).success).toBe(false);
  expect(bookingSchema.safeParse({ ...v, phone: "+38 (167) 123-45-67" }).success).toBe(false);
  const result = bookingRequestSchema.parse({
    ...v,
    requestId: "550e8400-e29b-41d4-a716-446655440000",
    tourId: "tour",
    travelersQty: "1",
    extra: "retained",
  });
  expect(result.travelersQty).toBe(1);
  expect(result.extra).toBe("retained");
});

it("requires one valid insured adult code across browser and server schemas", () => {
  const v = {
    ...validBooking(),
    requestId: "550e8400-e29b-41d4-a716-446655440000",
    tourId: "tour",
  };
  v.travelers[0]!.insurance = true;
  v.travelers.push({ ...v.travelers[0]!, passport: "BB123456" });
  v.travelersQty = 2;
  for (const schema of [bookingSchema, bookingRequestSchema]) {
    const missing = schema.safeParse(v);
    expect(missing.success).toBe(false);
    if (!missing.success)
      expect(missing.error.issues).toContainEqual(
        expect.objectContaining({
          path: ["travelers", "root"],
          message: insuranceCodeRequired,
        }),
      );
  }
  v.travelers[1]!.identificationCode = "0123456781";
  for (const schema of [bookingSchema, bookingRequestSchema])
    expect(schema.safeParse(v).success).toBe(true);
  v.travelers[0]!.identificationCode = "1759013770";
  for (const schema of [bookingSchema, bookingRequestSchema]) {
    const result = schema.safeParse(v);
    expect(result.success).toBe(false);
    if (!result.success)
      expect(result.error.issues).toContainEqual(
        expect.objectContaining({
          path: ["travelers", 0, "identificationCode"],
          message: insuranceCodeChecksumError,
        }),
      );
  }
});

it("rejects invalid code lengths, letters and numeric JSON values", () => {
  const v = validBooking();
  v.travelers[0]!.insurance = true;
  for (const identificationCode of ["123456789", "12345678901", "123456789a", 1234567899]) {
    const travelers = [{ ...v.travelers[0]!, identificationCode }];
    const result = bookingRequestSchema.safeParse({
      ...v,
      travelers,
      requestId: "550e8400-e29b-41d4-a716-446655440000",
      tourId: "tour",
    });
    expect(result.success).toBe(false);
    if (!result.success)
      expect(result.error.issues.map((issue) => issue.message)).toContain(insuranceCodeFormatError);
  }
});

it("allows child-only insurance and strips ineligible codes from server data", () => {
  const v = validBooking();
  v.travelers[0]!.insurance = true;
  const now = new Date();
  v.travelers[0]!.birthDate = `01.01.${now.getFullYear() - 5}`;
  v.travelers[0]!.identificationCode = "invalid";
  v.travelers.push({
    ...v.travelers[0]!,
    passport: "BB123456",
    insurance: false,
    birthDate: "01.01.2000",
  });
  v.travelersQty = 2;
  expect(bookingSchema.safeParse(v).success).toBe(true);
  const parsed = bookingRequestSchema.parse({
    ...v,
    requestId: "550e8400-e29b-41d4-a716-446655440000",
    tourId: "tour",
  });
  for (const traveler of parsed.travelers)
    expect(traveler).not.toHaveProperty("identificationCode");
});
