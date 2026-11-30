import { withBrowserOrigin } from "@/shared/lib/server";
import { handleLogin } from "@/features/auth/server";

export const POST = withBrowserOrigin(handleLogin);
