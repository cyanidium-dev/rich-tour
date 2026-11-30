import { withBrowserOrigin } from "@/shared/lib/server";
import { handleChangePassword } from "@/features/auth/server";

export const POST = withBrowserOrigin(handleChangePassword);
