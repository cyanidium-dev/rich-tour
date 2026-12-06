import { z } from "zod";

export const bookingRequestIdSchema = z.string().uuid();
