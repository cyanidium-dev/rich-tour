import { withBrowserOrigin } from "@/shared/lib/server";
import { withServerErrorJournal } from "@/entities/error-journal/server";
import { handleBooking } from "@/features/booking/server";

export const POST = withBrowserOrigin(withServerErrorJournal("booking", handleBooking));

export const maxDuration = 200;
