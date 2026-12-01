import { redirect } from "next/navigation";

import { getAuthAgentProfile } from "@/entities/session/server";
import { AccountMenu } from "@/widgets/account-menu";
import { AgentOverview } from "@/widgets/account-overview/server";
import { OrdersWorkspace } from "@/widgets/orders-workspace";

export default async function DashboardPage() {
  const user = await getAuthAgentProfile();
  if (!user) redirect("/auth/sign-in");

  return (
    <>
      <AgentOverview user={user} />
      <AccountMenu
        user={user}
        activeOrders={<OrdersWorkspace mode="active" variant="agent" apiUrl="/api/agent/tours" />}
        archivedOrders={
          <OrdersWorkspace mode="archive" variant="agent" apiUrl="/api/agent/tours" />
        }
      />
    </>
  );
}
