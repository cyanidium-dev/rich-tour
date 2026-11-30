import { redirect } from "next/navigation";

import { AccountMenu } from "@/widgets/account-menu";
import { AgentOverview } from "@/widgets/account-overview/server";
import { getAuthAgentProfile } from "@/lib/sanity/users/getAuthUserProfile";

export default async function DashboardPage() {
  const user = await getAuthAgentProfile();
  if (!user) redirect("/auth/sign-in");

  return (
    <>
      <AgentOverview user={user} />
      <AccountMenu user={user} />
    </>
  );
}
