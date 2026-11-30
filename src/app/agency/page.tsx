import { redirect } from "next/navigation";

import { getAuthAgencyProfile } from "@/entities/session/server";
import { AccountMenu } from "@/widgets/account-menu";
import { AgencyOverview } from "@/widgets/account-overview";

export default async function AgencyDashboardPage() {
  const user = await getAuthAgencyProfile();
  if (!user) redirect("/auth/sign-in");

  return (
    <>
      <AgencyOverview />
      <AccountMenu user={user} variant="agency" />
    </>
  );
}
