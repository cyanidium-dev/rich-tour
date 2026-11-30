import { redirect } from "next/navigation";

import { AccountMenu } from "@/widgets/account-menu";
import { AgencyOverview } from "@/widgets/account-overview";
import { getAuthAgencyProfile } from "@/lib/sanity/users/getAuthAgencyProfile";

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
