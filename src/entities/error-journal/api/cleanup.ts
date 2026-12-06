import "server-only";

import { defineQuery } from "groq";
import { z } from "zod";

import { kyivDay } from "../lib/kyivDay";

const expiredJournalEntriesQuery = defineQuery(
  '*[_type == "errorJournalEntry" && occurredAt < $cutoff]',
);
const expiredJournalDaysQuery = defineQuery('*[_type == "errorJournalDay" && day < $cutoffDay]');
const mutationResults = z.object({ results: z.array(z.unknown()) });
const RETENTION_MS = 30 * 24 * 60 * 60 * 1000;

export async function deleteExpiredJournal(now: Date) {
  const cutoff = new Date(now.getTime() - RETENTION_MS);
  const { getJournalClient } = await import("./client");
  const client = getJournalClient();
  const deletedEntries = mutationResults.parse(
    await client.delete(
      { query: expiredJournalEntriesQuery, params: { cutoff: cutoff.toISOString() } },
      { returnDocuments: false },
    ),
  ).results.length;
  const deletedDays = mutationResults.parse(
    await client.delete(
      { query: expiredJournalDaysQuery, params: { cutoffDay: kyivDay(cutoff) } },
      { returnDocuments: false },
    ),
  ).results.length;
  return { deletedEntries, deletedDays };
}
