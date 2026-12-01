import { redirect } from "next/navigation";

import { getAuthAgencyProfile } from "@/entities/session/server";
import { AccountMenu } from "@/widgets/account-menu";
import { AgencyOverview } from "@/widgets/account-overview";
import { OrdersWorkspace } from "@/widgets/orders-workspace";

export default async function AgencyDashboardPage() {
  const user = await getAuthAgencyProfile();
  if (!user) redirect("/auth/sign-in");

  return (
    <>
      <AgencyOverview />
      <AccountMenu
        user={user}
        variant="agency"
        activeOrders={<OrdersWorkspace mode="active" variant="agency" apiUrl="/api/agency/tours" />}
        archivedOrders={
          <OrdersWorkspace mode="archive" variant="agency" apiUrl="/api/agency/tours" />
        }
      />
    </>
  );
}
