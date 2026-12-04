import { timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import type { AgentSyncResult } from "@/features/agent-crm-sync/server";
import { findAgentsReadyForSync, syncAgentToCrm } from "@/features/agent-crm-sync/server";

export async function GET(request: NextRequest) {
  const expectedSecret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization");
  const expected = Buffer.from(`Bearer ${expectedSecret}`);
  const actual = Buffer.from(authorization ?? "");

  if (!expectedSecret || actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const agents = await findAgentsReadyForSync(20);
  const results: Array<{ agentId: string } & AgentSyncResult> = [];

  for (const agent of agents) {
    results.push({ agentId: agent._id, ...(await syncAgentToCrm(agent._id)) });
  }

  return NextResponse.json({ processed: results.length, results });
}

export const maxDuration = 300;
