import type { z } from "zod";

import type { AgentUserDocument } from "@/shared/api";

import type { agencyProfileDataSchema, agentProfileDataSchema } from "./profiles";

export type AgentProfile = z.output<typeof agentProfileDataSchema>;
export type AgencyProfile = z.output<typeof agencyProfileDataSchema>;
export type CrmSyncStatus = NonNullable<NonNullable<AgentUserDocument["crmSync"]>["status"]>;
