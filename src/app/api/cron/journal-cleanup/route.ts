import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { isCronAuthorized } from "@/shared/lib/server";
import {
  deleteExpiredJournal,
  journalErrorDetails,
  recordJournalEvent,
  requestContext,
} from "@/entities/error-journal/server";

export async function GET(request: NextRequest) {
  const job = "journal-cleanup";
  const expectedSecret = process.env.CRON_SECRET;
  if (!isCronAuthorized(request, expectedSecret)) {
    recordJournalEvent({
      category: "cron",
      code: "CRON_UNAUTHORIZED",
      details: { job, request: requestContext(request, expectedSecret ? [expectedSecret] : []) },
    });
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }
  try {
    return NextResponse.json(await deleteExpiredJournal(new Date()));
  } catch (error) {
    recordJournalEvent({
      category: "cron",
      code: "CRON_FAILED",
      details: {
        job,
        get error() {
          return journalErrorDetails(error);
        },
      },
    });
    return NextResponse.json({ error: "CLEANUP_FAILED" }, { status: 500 });
  }
}

export const maxDuration = 60;
