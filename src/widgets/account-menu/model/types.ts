import type { ReactNode } from "react";

import type { AgencyProfile, AgentProfile } from "@/entities/user";

export type AccountMenuProps = (
  { user: AgentProfile; variant?: "agent" } | { user: AgencyProfile; variant: "agency" }
) & {
  activeOrders: ReactNode;
  archivedOrders: ReactNode;
};
