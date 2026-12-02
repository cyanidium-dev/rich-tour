import type { TravelerInfo } from "./schemas";

export type BookingRequest = {
  requestId: string;
  tourId: string;
  departureId?: string;
  date: string;
  travelersQty: number;
  companyName?: string;
  email: string;
  phone: string;
  message?: string;
  travelers: TravelerInfo[];
};
