import { handleSignUp } from "@/features/auth/server";
import { withBrowserOrigin } from "@/shared/lib/server";
export const POST = withBrowserOrigin(handleSignUp);
