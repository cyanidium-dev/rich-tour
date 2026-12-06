import { withBrowserOrigin } from "@/shared/lib/server";
import { withServerErrorJournal } from "@/entities/error-journal/server";
import { handleSignUp } from "@/features/auth/server";

export const POST = withBrowserOrigin(withServerErrorJournal("signup", handleSignUp));
