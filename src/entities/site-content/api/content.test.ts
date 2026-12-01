import { afterEach, expect, it, vi } from "vitest";

import { sanityClient } from "@/shared/api/server";

import { getDocuments, getFaq, getSiteSettings, getTeam } from "./content";
import { getSiteContacts } from "./getSiteContacts";
import {
  allDocQuery,
  allFaqQuery,
  allTeamQuery,
  siteContactsQuery,
  siteSettingsQuery,
} from "./queries";

vi.mock("server-only", () => ({}));
vi.mock("@/shared/api/sanity/client", () => ({ default: { fetch: vi.fn() } }));
afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
});
const operations = [
  { name: "contacts", run: getSiteContacts, query: siteContactsQuery, tag: "site-settings" },
  { name: "faq", run: getFaq, query: allFaqQuery, tag: "faq" },
  { name: "documents", run: getDocuments, query: allDocQuery, tag: "documents" },
  { name: "team", run: getTeam, query: allTeamQuery, tag: "team" },
  { name: "settings", run: getSiteSettings, query: siteSettingsQuery, tag: "site-settings" },
];
for (const mode of ["production", "development"]) {
  it.each(operations)(
    `reads $name with the original query and options in ${mode}`,
    async ({ run, query, tag }) => {
      vi.stubEnv("NODE_ENV", mode);
      const value = { fixture: true };
      vi.mocked(sanityClient.fetch).mockResolvedValue(value as never);
      expect(await run()).toBe(value);
      expect(sanityClient.fetch).toHaveBeenCalledExactlyOnceWith(
        query,
        {},
        mode === "development" ? { cache: "no-store" } : { next: { revalidate: 300, tags: [tag] } },
      );
    },
  );
}
it("preserves missing contacts as null", async () => {
  vi.mocked(sanityClient.fetch).mockResolvedValue(null as never);
  expect(await getSiteContacts()).toBeNull();
});
