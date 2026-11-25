import { handleBooking } from "@/features/booking/server";
import { withBrowserOrigin } from "@/shared/lib/server";
export const POST = withBrowserOrigin(handleBooking);
