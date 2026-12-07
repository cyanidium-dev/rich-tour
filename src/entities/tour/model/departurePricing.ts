import type { TourDepartureDay } from "./types";

const kyivDay = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Kyiv" });

function isPrice(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isDate(value?: string | null): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

/** Presentation only: never replace the departure's original booking price. */
export function getDeparturePricing(departure: TourDepartureDay, now = new Date()) {
  const until = departure.earlyBookingUntil;
  const inTime = isDate(until) && kyivDay.format(now) <= until;
  const discount = departure.status.includes("discount");
  const showDiscount = discount && (inTime || (!until && departure.earlyBookingPrice == null));
  const regularPrice = isPrice(departure.price) ? departure.price : undefined;
  const early =
    regularPrice !== undefined &&
    discount &&
    inTime &&
    isPrice(departure.earlyBookingPrice) &&
    departure.earlyBookingPrice < regularPrice
      ? departure.earlyBookingPrice
      : undefined;

  return {
    price: early ?? regularPrice,
    regularPrice,
    discounted: early !== undefined,
    status: departure.status.filter((status) => status !== "discount" || showDiscount),
    earlyBookingUntil: showDiscount && isDate(until) ? until : undefined,
  };
}

export type DeparturePricing = ReturnType<typeof getDeparturePricing>;
