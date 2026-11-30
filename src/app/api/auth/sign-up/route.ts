import { withBrowserOrigin } from "@/shared/lib/server";
import { handleSignUp } from "@/features/auth/server";

export const POST = withBrowserOrigin(handleSignUp);
