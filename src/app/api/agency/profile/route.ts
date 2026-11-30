import { withBrowserOrigin } from "@/shared/lib/server";
import { handleAgencyProfile } from "@/features/profile-edit/server";

export const PATCH = withBrowserOrigin(handleAgencyProfile);
