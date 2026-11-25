import { handleAgencyProfile } from "@/features/profile-edit/server";
import { withBrowserOrigin } from "@/shared/lib/server";
export const PATCH = withBrowserOrigin(handleAgencyProfile);
