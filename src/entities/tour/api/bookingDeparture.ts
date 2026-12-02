import "server-only";

import { sanityClient } from "@/shared/api/server";

import { bookingDepartureQuery } from "./queries";

export function getBookingDeparture(params: {
  departureId: string | null;
  crmNumber: string;
  startDate: string;
}) {
  return sanityClient.fetch(bookingDepartureQuery, params, {
    cache: "no-store",
    perspective: "published",
  });
}
