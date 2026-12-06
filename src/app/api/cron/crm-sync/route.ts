import { timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import {
  journalErrorDetails,
  recordJournalEvent,
  requestContext,
} from "@/entities/error-journal/server";
import type { AgentSyncResult } from "@/features/agent-crm-sync/server";
import { findAgentsReadyForSync, syncAgentToCrm } from "@/features/agent-crm-sync/server";

export async function GET(request: NextRequest) {
  const startedAt = Date.now();
  const expectedSecret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization");
  const expected = Buffer.from(`Bearer ${expectedSecret}`);
  const actual = Buffer.from(authorization ?? "");

  if (!expectedSecret || actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    recordJournalEvent({
      category: "cron",
      code: "CRON_UNAUTHORIZED",
      details: {
        job: "crm-sync",
        request: requestContext(request, expectedSecret ? [expectedSecret] : []),
      },
    });
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  try {
    const agents = await findAgentsReadyForSync(20);
    const results: Array<{ agentId: string } & AgentSyncResult> = [];

    for (const agent of agents) {
      if (Date.now() - startedAt > 240_000) break;
      results.push({ agentId: agent._id, ...(await syncAgentToCrm(agent._id)) });
    }

    const processed = results.length;
    const deferred = agents.length - processed;
    if (deferred > 0) {
      recordJournalEvent({
        category: "cron",
        code: "CRON_DEFERRED",
        details: {
          job: "crm-sync",
          processed,
          deferred,
          get agentIds() {
            return agents.slice(processed).map((agent) => agent._id);
          },
        },
      });
    }
    return NextResponse.json({ processed, results, deferred });
  } catch (error) {
    recordJournalEvent({
      category: "cron",
      code: "CRON_FAILED",
      details: {
        job: "crm-sync",
        get error() {
          return journalErrorDetails(error);
        },
      },
    });
    throw error;
  }
}

export const maxDuration = 300;
