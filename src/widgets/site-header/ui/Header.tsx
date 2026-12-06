import { readOptional } from "@/shared/lib";
import { AnimatedWrapper } from "@/shared/ui";
import { getAuthUser } from "@/entities/session/server";
import { hasSmartTours } from "@/entities/tour/server";
import HeaderDesk from "@/widgets/site-header/ui/HeaderDesk";
import HeaderMob from "@/widgets/site-header/ui/HeaderMob";

export default async function Header() {
  // The header is on every page: without the user it shows the sign-in link, without the flag it
  // hides the SMART tours item.
  const [user, showSmartTours] = await Promise.all([
    readOptional("Signed-in user", () => getAuthUser(), null),
    readOptional("SMART tours flag", () => hasSmartTours(), false),
  ]);

  const isAuthenticated = Boolean(user);
  const role = user?.role;

  return (
    <header className="fixed top-0 left-0 z-50 w-dvw bg-white">
      <AnimatedWrapper>
        <HeaderMob isAuthenticated={isAuthenticated} role={role} showSmartTours={showSmartTours} />
        <HeaderDesk isAuthenticated={isAuthenticated} role={role} showSmartTours={showSmartTours} />
      </AnimatedWrapper>
    </header>
  );
}
