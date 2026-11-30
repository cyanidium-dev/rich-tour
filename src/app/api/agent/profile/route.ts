import { withBrowserOrigin } from "@/shared/lib/server";
import { handleAgentProfile } from "@/features/profile-edit/server";

export const PATCH = withBrowserOrigin(handleAgentProfile);
