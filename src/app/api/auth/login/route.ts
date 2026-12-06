import { withBrowserOrigin } from "@/shared/lib/server";
import { withServerErrorJournal } from "@/entities/error-journal/server";
import { handleLogin } from "@/features/auth/server";

export const POST = withBrowserOrigin(withServerErrorJournal("login", handleLogin));
