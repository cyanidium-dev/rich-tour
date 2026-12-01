import { revalidateTag, unstable_cache } from "next/cache";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { sanityClient } from "@/shared/api/server";

import { createCurrencyRateSaver, getCurrencyDocuments } from "./documents";
import { currencySettingsQuery } from "./queries";

vi.mock("server-only", () => ({}));
vi.mock("@/shared/api/sanity/client", () => ({ default: { withConfig: vi.fn() } }));
vi.mock("next/cache", () => ({
  unstable_cache: vi.fn((read: () => Promise<unknown>) => read),
  revalidateTag: vi.fn(),
}));
const definition = vi.mocked(unstable_cache).mock.calls[0];
const fetch = vi.fn();
const createOrReplace = vi.fn();
beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-01-02T03:04:05.000Z"));
  vi.mocked(sanityClient.withConfig).mockReturnValue({ fetch, createOrReplace } as never);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

it("keeps the original cache key, lifetime, tag and uncached token read", async () => {
  vi.stubEnv("SANITY_API_TOKEN", "fixture-token");
  const value = { settings: null, eurCache: null, usdCache: null };
  fetch.mockResolvedValue(value);
  expect(definition).toEqual([
    expect.any(Function),
    ["currency-settings-v1"],
    { revalidate: 300, tags: ["currency"] },
  ]);
  expect(await getCurrencyDocuments()).toBe(value);
  expect(sanityClient.withConfig).toHaveBeenCalledExactlyOnceWith({
    token: "fixture-token",
    useCdn: false,
  });
  expect(fetch).toHaveBeenCalledExactlyOnceWith(currencySettingsQuery, {}, { cache: "no-store" });
});
it("saves the exact cache document and expires its tag only after the write", async () => {
  let finish!: (value: unknown) => void;
  createOrReplace.mockReturnValue(
    new Promise((resolve) => {
      finish = resolve;
    }),
  );
  const saveRate = createCurrencyRateSaver("fixture-token");
  const pending = saveRate("privatEurRateCache")(51.25);
  expect(sanityClient.withConfig).toHaveBeenCalledExactlyOnceWith({
    token: "fixture-token",
    useCdn: false,
  });
  expect(createOrReplace).toHaveBeenCalledExactlyOnceWith({
    _id: "privatEurRateCache",
    _type: "currencyRateCache",
    rate: 51.25,
    fetchedAt: "2026-01-02T03:04:05.000Z",
  });
  expect(revalidateTag).not.toHaveBeenCalled();
  finish({});
  await pending;
  expect(revalidateTag).toHaveBeenCalledExactlyOnceWith("currency", { expire: 0 });
});
it("does not expire the tag when saving fails", async () => {
  const failure = new Error("fixture-failure");
  createOrReplace.mockRejectedValue(failure);
  await expect(createCurrencyRateSaver("fixture-token")("fixture-cache")(50)).rejects.toBe(failure);
  expect(revalidateTag).not.toHaveBeenCalled();
});
it("reuses one configured client for both currency callbacks", async () => {
  createOrReplace.mockResolvedValue({});
  const saveRate = createCurrencyRateSaver("fixture-token");
  await saveRate("privatEurRateCache")(51);
  await saveRate("privatUsdRateCache")(42);
  expect(sanityClient.withConfig).toHaveBeenCalledExactlyOnceWith({
    token: "fixture-token",
    useCdn: false,
  });
  expect(createOrReplace).toHaveBeenNthCalledWith(1, {
    _id: "privatEurRateCache",
    _type: "currencyRateCache",
    rate: 51,
    fetchedAt: "2026-01-02T03:04:05.000Z",
  });
  expect(createOrReplace).toHaveBeenNthCalledWith(2, {
    _id: "privatUsdRateCache",
    _type: "currencyRateCache",
    rate: 42,
    fetchedAt: "2026-01-02T03:04:05.000Z",
  });
  expect(revalidateTag).toHaveBeenCalledTimes(2);
});
