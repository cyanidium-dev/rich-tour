import { withBrowserOrigin } from "@/shared/lib/server";
import { handleBooking } from "@/features/booking/server";

export const POST = withBrowserOrigin(handleBooking);

export const maxDuration = 200;
