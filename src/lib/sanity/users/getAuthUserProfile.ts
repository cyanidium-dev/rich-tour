import "server-only";

import { type AgentProfile } from "@/entities/user";
import { getAgentProfileById } from "@/entities/user/server";

// lib/getAuthAgentProfile.ts
import { getAuthUser } from "./getAuthUser";

export async function getAuthAgentProfile(): Promise<AgentProfile | null> {
  const auth = await getAuthUser();

  if (!auth || auth.role !== "agent") {
    return null;
  }

  return getAgentProfileById(auth.sub);
}
