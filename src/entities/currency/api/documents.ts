import "server-only";

import { revalidateTag, unstable_cache } from "next/cache";

import { getSanityTokenClient, SANITY_CACHE_TAGS } from "@/shared/api/server";

import { currencySettingsQuery } from "./queries";

export const getCurrencyDocuments = unstable_cache(
  async () =>
    getSanityTokenClient(process.env.SANITY_API_TOKEN).fetch(
      currencySettingsQuery,
      {},
      { cache: "no-store" },
    ),
  ["currency-settings-v1"],
  { revalidate: 300, tags: [SANITY_CACHE_TAGS.currency] },
);

export function createCurrencyRateSaver(token: string) {
  const client = getSanityTokenClient(token);
  return (id: string) => async (rate: number) => {
    await client.createOrReplace({
      _id: id,
      _type: "currencyRateCache",
      rate,
      fetchedAt: new Date().toISOString(),
    });
    revalidateTag(SANITY_CACHE_TAGS.currency, { expire: 0 });
  };
}
