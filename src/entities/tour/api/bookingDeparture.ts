import "server-only";

import { sanityClient } from "@/shared/api/server";

import { bookingDepartureQuery } from "./queries";

interface BookingDeparture {
  _id: string;
  crmNumber: string;
  startDate: string;
  price?: number;
  availability?: string;
}

export function getBookingDeparture(params: {
  departureId: string | null;
  crmNumber: string;
  startDate: string;
}) {
  return sanityClient.fetch<BookingDeparture | null>(bookingDepartureQuery, params, {
    cache: "no-store",
    perspective: "published",
  });
}
