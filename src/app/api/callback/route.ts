import { withBrowserOrigin } from "@/shared/lib/server";
import { submitCallbackRequest } from "@/features/callback-request/server";

export const POST = withBrowserOrigin(submitCallbackRequest);
