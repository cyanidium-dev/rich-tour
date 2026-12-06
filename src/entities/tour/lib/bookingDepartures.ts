import type { TourDepartureDay, TourDepartures } from "../model/types";

const kyivDateFormatter = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Kyiv",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export type BookingDepartureOption = {
  key: string;
  label: string;
  startDate: string;
  crmNumber: string;
};

type DepartureState = { crmNumber: string; price?: number | undefined; status: string[] };

/** Everything in the rule except the date: a CRM number, a valid price and no closing status. */
function isOpenDeparture(departure: DepartureState): boolean {
  return (
    !!departure.crmNumber.trim() &&
    typeof departure.price === "number" &&
    Number.isFinite(departure.price) &&
    departure.price >= 0 &&
    !departure.status.includes("noSeats") &&
    !departure.status.includes("noDeparture")
  );
}

export function isBookableDeparture(
  departure: DepartureState & { startDate: string },
  now = new Date(),
): boolean {
  return departure.startDate >= kyivDateFormatter.format(now) && isOpenDeparture(departure);
}

/**
 * A calendar departure open for booking apart from its date. The departures of one day share the
 * date, so the calendar picks the day's departure by this part of the rule.
 */
export function isOpenDepartureDay(departure: TourDepartureDay): boolean {
  return !!departure.departureId && isOpenDeparture(departure);
}

/** Bookability of a calendar departure in month `YYYY-MM`: the calendar and the booking form use it. */
export function isBookableDepartureDay(
  month: string,
  departure: TourDepartureDay,
  now = new Date(),
): boolean {
  const startDate = `${month}-${String(departure.day).padStart(2, "0")}`;
  // The date is compared first, as before: the departure state is checked once, after it.
  return !!departure.departureId && isBookableDeparture({ ...departure, startDate }, now);
}

export function getBookingDepartureOptions(
  departures: TourDepartures,
  now = new Date(),
): BookingDepartureOption[] {
  return Object.entries(departures)
    .flatMap(([month, days]) =>
      days.flatMap((departure) => {
        if (!isBookableDepartureDay(month, departure, now)) return [];
        const startDate = `${month}-${String(departure.day).padStart(2, "0")}`;
        return [
          {
            key: departure.departureId,
            label: startDate.split("-").reverse().join("."),
            startDate,
            crmNumber: departure.crmNumber,
          },
        ];
      }),
    )
    .sort((left, right) => left.startDate.localeCompare(right.startDate));
}
