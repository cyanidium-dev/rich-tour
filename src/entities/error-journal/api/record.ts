import "server-only";

import { after } from "next/server";

import type { JournalEvent } from "../model/events";
import { writeJournalEvent } from "./writer";

export function recordJournalEvent(event: JournalEvent) {
  try {
    const occurredAt = new Date();
    after(() => writeJournalEvent(event, occurredAt));
  } catch {
    // after() can reject scheduling outside an active request.
  }
}
