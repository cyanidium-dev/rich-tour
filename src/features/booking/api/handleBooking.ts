import { NextResponse } from "next/server";

import "server-only";

import type { ZodIssue } from "zod";

import type { JournalCode, JournalEvent } from "@/entities/error-journal";
import {
  journalErrorDetails,
  privateSettingsRedactor,
  recordJournalEvent,
  requestContext,
} from "@/entities/error-journal/server";
import { getAuthUser } from "@/entities/session/server";

import type { BookingRequest } from "../model/bookingRequest";
import { bookingRequestIdSchema, bookingRequestSchema } from "../model/requestSchema";
import { sendOrderToCrm } from "./crm/sendOrderToCrm";
import { sendTravelersToCrm } from "./crm/sendTravelersToCrm";
import { resolveBookingDeparture } from "./resolveBookingDeparture";

// Preserve the original order: nested phone errors before contact errors,
// then grouped the remaining traveler fields in this order.
function issueOrder(issue: ZodIssue): number {
  const [field, index, travelerField] = issue.path;
  if (field === "date") return 0;
  if (field === "travelersQty") return 1;
  if (field === "email") return 2;
  if (field === "travelers" && travelerField === "phone") return 3;
  if (field === "phone") return 4;
  if (field === "message") return 5;
  if (field === "travelers" && typeof index === "number") {
    const travelerOrder: Record<string, number> = {
      surname: 0,
      name: 1,
      passportExpiration: 2,
      passport: 3,
      birthDate: 4,
      boardingCity: 5,
    };
    return 6 + index * 7 + (travelerOrder[String(travelerField)] ?? 6);
  }
  if (field === "travelers") return 10000;
  return 10001;
}

function bookingValidationFields(issues: ZodIssue[]) {
  return [...issues]
    .sort((left, right) => issueOrder(left) - issueOrder(right))
    .map((issue) => issue.message);
}

type BookingJournalDetails = Omit<
  JournalEvent<"booking">["details"],
  "request" | "form" | "tourId" | "error"
>;
type BookingFailureCode =
  "BOOKING_DEPARTURE_CHECK_FAILED" | "BOOKING_AUTH_FAILED" | "BOOKING_CRM_FAILED";

type Redact = (text: string) => string;

/** Hides the site's private settings in every key and string of parsed JSON. */
function redactJson(value: unknown, redact: Redact): unknown {
  if (typeof value === "string") return redact(value);
  if (Array.isArray(value)) return value.map((item: unknown) => redactJson(item, redact));
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.keys(value).map((key) => [redact(key), redactJson(Reflect.get(value, key), redact)]),
  );
}

/** Cleans every string of the booking details; a new field of the details type must be added here. */
function redactBookingData(data: BookingJournalDetails, redact: Redact): BookingJournalDetails {
  const { departure, fields, agentCrmId, stage, crmOrderId, crmTravelerIds } = data;
  const value = <T>(item: T) => (typeof item === "string" ? redact(item) : item);
  return {
    ...data,
    ...(departure
      ? {
          departure: {
            ...departure,
            ...(departure.crmNumber === undefined ? {} : { crmNumber: value(departure.crmNumber) }),
            ...(departure.date === undefined ? {} : { date: redact(departure.date) }),
          },
        }
      : {}),
    ...(fields ? { fields: fields.map(redact) } : {}),
    ...(agentCrmId === undefined ? {} : { agentCrmId: value(agentCrmId) }),
    ...(stage === undefined ? {} : { stage: redact(stage) }),
    ...(crmOrderId === undefined ? {} : { crmOrderId: value(crmOrderId) }),
    ...(crmTravelerIds ? { crmTravelerIds: crmTravelerIds.map(value) } : {}),
  };
}

function bookingJournalForm(form: object, redact: Redact): object {
  const json = JSON.stringify(form, (key, value: unknown) =>
    /^(website|config|headers|request)$/i.test(key) ||
    /token|password|secret|authorization|cookie|api.?key/i.test(key)
      ? undefined
      : value,
  );
  const payload = redactJson(JSON.parse(json), redact);
  return payload && typeof payload === "object" ? payload : {};
}

export async function POST(req: Request) {
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });
  }
  if (!rawBody || typeof rawBody !== "object") {
    return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });
  }
  if ("website" in rawBody && typeof rawBody.website === "string" && rawBody.website.length > 0) {
    return NextResponse.json({ status: "ok" });
  }
  const requestId = "requestId" in rawBody ? rawBody.requestId : undefined;
  const tourId = "tourId" in rawBody ? rawBody.tourId : undefined;
  const checkedId = bookingRequestIdSchema.safeParse(requestId);
  const email = "email" in rawBody && typeof rawBody.email === "string" ? rawBody.email : undefined;
  // One cleaning for the form and for every value taken from it into the journal or the log.
  const redact = privateSettingsRedactor();
  const journalRequestId =
    checkedId.success && redact(checkedId.data) === checkedId.data ? checkedId.data : undefined;

  function record(
    code: JournalCode<"booking">,
    form: object,
    data: BookingJournalDetails = {},
    cause?: unknown,
  ) {
    recordJournalEvent({
      category: "booking",
      code,
      ...(journalRequestId ? { requestId: journalRequestId } : {}),
      ...(email ? { emailIdentities: [email] } : {}),
      details: {
        ...redactBookingData(data, redact),
        ...(typeof tourId === "string" && tourId ? { tourId: redact(tourId) } : {}),
        get request() {
          return requestContext(req);
        },
        get form() {
          return bookingJournalForm(form, redact);
        },
        get error() {
          return cause === undefined ? undefined : journalErrorDetails(cause);
        },
      },
    });
  }

  if (!checkedId.success || !tourId) {
    record("BOOKING_VALIDATION_FAILED", rawBody);
    return NextResponse.json({ error: "MISSING_BOOKING_IDENTIFIERS" }, { status: 400 });
  }
  const result = bookingRequestSchema.safeParse(rawBody);
  if (!result.success) {
    const fields = bookingValidationFields(result.error.issues);
    record("BOOKING_VALIDATION_FAILED", rawBody, { fields });
    return NextResponse.json({ error: "VALIDATION_FAILED", fields }, { status: 400 });
  }
  const body: BookingRequest = result.data;
  const failure = (
    code: BookingFailureCode,
    error: string,
    data: BookingJournalDetails,
    cause: unknown,
    status = 502,
  ) => {
    record(code, body, data, cause);
    console.error(`Booking ${journalRequestId ?? "[приховано]"}: ${code}`);
    return NextResponse.json(
      {
        error,
        requestId: body.requestId,
      },
      { status },
    );
  };
  let departure;
  try {
    departure = await resolveBookingDeparture(body);
  } catch (error) {
    return failure(
      "BOOKING_DEPARTURE_CHECK_FAILED",
      "Не вдалося перевірити виїзд. Спробуйте ще раз.",
      { stage: "Перевірка виїзду" },
      error,
    );
  }
  if (!departure) {
    record("BOOKING_DEPARTURE_UNAVAILABLE", body);
    return NextResponse.json(
      {
        error:
          "Обраний виїзд недоступний або його дані змінилися. Оновіть сторінку та оберіть дату знову.",
      },
      { status: 400 },
    );
  }
  const journalData: BookingJournalDetails = {
    departure: { crmNumber: departure.crmNumber, date: body.date },
  };
  let stage = "Визначення користувача";
  let crmStarted = false;
  try {
    const auth = await getAuthUser();
    if (typeof auth?.crmId === "string" || typeof auth?.crmId === "number")
      journalData.agentCrmId = auth.crmId;
    stage = "Створення туристів у CRM (включно з отриманням токена)";
    crmStarted = true;
    const crmTravelerIds = await sendTravelersToCrm(body.travelers, body.requestId);
    stage = "Створення замовлення у CRM (включно з отриманням токена)";
    const [firstTraveler] = body.travelers;
    // The request schema requires at least one traveler; reading a missing one threw a TypeError here.
    if (!firstTraveler) throw new TypeError("Booking request has no travelers");
    const crmOrderId = await sendOrderToCrm({
      requestId: body.requestId,
      tourId: departure.crmNumber,
      crmTravelerIds,
      date: body.date,
      travelersQty: body.travelersQty,
      message: body.message,
      name: body.companyName || `${firstTraveler.name} ${firstTraveler.surname}`,
      email: body.email,
      phone: body.phone,
      crmUserId: auth?.crmId ? Number(auth.crmId) : null,
    });
    record("BOOKING_CREATED", body, { ...journalData, crmOrderId, crmTravelerIds });
    return NextResponse.json({ status: "ok", crmOrderId });
  } catch (error) {
    return failure(
      crmStarted ? "BOOKING_CRM_FAILED" : "BOOKING_AUTH_FAILED",
      crmStarted ? "CRM_BOOKING_FAILED" : "BOOKING_AUTH_FAILED",
      { ...journalData, stage },
      error,
      crmStarted ? 502 : 500,
    );
  }
}
