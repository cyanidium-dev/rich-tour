import { z } from "zod";

import { bookingRequestIdSchema } from "@/shared/lib";

import { needsInsuranceCode, validateInsuranceTravelers } from "./insurance";
import { bookingSchema, travelerBase, validateTraveler } from "./schemas";
import { validateUniquePassports } from "./uniquePassports";

export { bookingRequestIdSchema } from "@/shared/lib";

// Preserve extra payload fields and numeric form-value casting.
const castString = (value: unknown) =>
  typeof value === "number" || typeof value === "boolean" ? String(value) : value;
const requestTraveler = travelerBase
  .extend({
    name: z.preprocess(castString, travelerBase.shape.name),
    surname: z.preprocess(castString, travelerBase.shape.surname),
    phone: z.preprocess(castString, travelerBase.shape.phone),
    birthDate: z.preprocess(castString, travelerBase.shape.birthDate),
    boardingCity: z.preprocess(castString, travelerBase.shape.boardingCity),
    passport: z.preprocess(castString, z.string().nullable().optional()),
    passportExpiration: z.preprocess(castString, z.string().nullable().optional()),
    insurance: z.unknown().optional(),
    frontSeats: z.unknown().optional(),
    passportInProgress: z.unknown().optional(),
  })
  .passthrough()
  .superRefine(validateTraveler)
  .transform((traveler) => {
    if (needsInsuranceCode(traveler)) return traveler;
    const { identificationCode: _identificationCode, ...rest } = traveler;
    return rest;
  });
export const bookingRequestSchema = bookingSchema
  .extend({
    requestId: bookingRequestIdSchema,
    tourId: z.custom<string>((value) => !!value),
    departureId: z.string().min(1).optional(),
    companyName: z.preprocess(castString, bookingSchema.shape.companyName),
    date: z.preprocess(castString, bookingSchema.shape.date),
    email: z.preprocess(castString, bookingSchema.shape.email),
    phone: z.preprocess(castString, bookingSchema.shape.phone),
    // null already fails bookingSchema, and a pipe does not run after a failure:
    // the messages stay the same and the parsed value is a number.
    travelersQty: z
      .preprocess(
        (value) => (typeof value === "string" && value.trim() ? Number(value) : value),
        bookingSchema.shape.travelersQty,
      )
      .pipe(z.number()),
    message: z.preprocess(castString, bookingSchema.shape.message.optional()),
    travelers: z
      .array(requestTraveler, { error: "Має бути хоча б один турист" })
      .min(1, "Має бути хоча б один турист")
      .max(50, "Не більше 50 туристів в одній заявці")
      .superRefine(validateInsuranceTravelers)
      .superRefine(validateUniquePassports),
  })
  .passthrough()
  .superRefine((value, ctx) => {
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- Zod can pass null from an invalid request to this refinement after reporting a non-fatal issue.
    if (value.travelersQty !== null && value.travelersQty !== value.travelers.length) {
      ctx.addIssue({
        code: "custom",
        path: ["travelersQty"],
        message: "Кількість туристів повинна відповідати списку туристів",
      });
    }
  });
