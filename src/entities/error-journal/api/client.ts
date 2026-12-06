import "server-only";

import { createClient } from "@sanity/client";

import { getSanityUsersConfig } from "@/shared/api/server";

let journalClient: ReturnType<typeof createClient> | undefined;

export function getJournalClient() {
  // The SDK builds retry middleware at client creation, so withConfig would keep the old retries.
  return (journalClient ??= createClient({
    ...getSanityUsersConfig(),
    timeout: 5000,
    maxRetries: 0,
  }));
}
