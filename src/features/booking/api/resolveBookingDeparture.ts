import "server-only";

import { isBookableDeparture } from "@/entities/tour";
import { getBookingDeparture } from "@/entities/tour/server";

export async function resolveBookingDeparture(booking: {
  departureId?: string | undefined;
  tourId: string;
  date: string;
}) {
  if (!/^\d{2}\.\d{2}\.\d{4}$/.test(booking.date)) return null;
  const startDate = booking.date.split(".").reverse().join("-");
  // Older open tabs send CRM number and date without a departure ID.
  const departure = await getBookingDeparture({
    departureId: booking.departureId ?? null,
    crmNumber: String(booking.tourId),
    startDate,
  });
  if (
    !departure ||
    (booking.departureId && departure._id !== booking.departureId) ||
    departure.crmNumber !== String(booking.tourId) ||
    departure.startDate !== startDate ||
    // startDate equals departure.startDate here; the local value is the narrowed string.
    !isBookableDeparture({
      ...departure,
      startDate,
      status: [departure.availability ?? "available"],
    })
  )
    return null;
  return departure;
}
