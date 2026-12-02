import type { z } from "zod";

import type { bookingRequestSchema } from "./requestSchema";

// What the booking route accepts after parsing: travelers keep extra fields, and the
// optional traveler fields may be absent or null.
export type BookingRequest = z.output<typeof bookingRequestSchema>;
export type BookingRequestTraveler = BookingRequest["travelers"][number];
