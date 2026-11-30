import { revalidateTag } from "next/cache";
import { afterEach, beforeEach, expect, it, vi, type Mock } from "vitest";

import { GET } from "./route";

vi.mock("server-only", () => ({}));
const state = vi.hoisted<{
  cached: Promise<unknown> | undefined;
  options: unknown;
  fetch: Mock<(...args: unknown[]) => Promise<unknown>>;
  save: Mock<(value: { _id: string; rate: number }) => Promise<unknown>>;
}>(() => ({
  cached: undefined,
  options: undefined,
  fetch: vi.fn(),
  save: vi.fn(),
}));
vi.mock("next/cache", () => ({
  unstable_cache: vi.fn((read: () => Promise<unknown>, _keys: string[], options: unknown) => {
    state.options = options;
    return () => (state.cached ??= read());
  }),
  revalidateTag: vi.fn(() => {
    state.cached = undefined;
  }),
}));
vi.mock("@/shared/api/server", () => ({
  sanityClient: { withConfig: () => ({ fetch: state.fetch, createOrReplace: state.save }) },
  SANITY_CACHE_TAGS: { currency: "currency" },
}));

let documents = {
  settings: { eurMarkupUah: 1, usdMarkupUah: 2 },
  eurCache: { rate: 50 },
  usdCache: { rate: 42 },
};
let eur = 50;
beforeEach(() => {
  state.cached = undefined;
  state.fetch.mockReset();
  state.save.mockReset();
  vi.mocked(revalidateTag).mockClear();
  documents = {
    settings: { eurMarkupUah: 1, usdMarkupUah: 2 },
    eurCache: { rate: 50 },
    usdCache: { rate: 42 },
  };
  eur = 50;
  state.fetch.mockImplementation(async () => structuredClone(documents));
  state.save.mockImplementation(async (value: { _id: string; rate: number }) => {
    if (value._id === "privatEurRateCache") documents.eurCache.rate = value.rate;
    else documents.usdCache.rate = value.rate;
    return value;
  });
  vi.stubEnv("SANITY_API_TOKEN", "fixture-token");
  vi.stubGlobal(
    "fetch",
    vi.fn(
      async () =>
        new Response(
          JSON.stringify([
            { ccy: "EUR", base_ccy: "UAH", sale: String(eur) },
            { ccy: "USD", base_ccy: "UAH", sale: "42" },
          ]),
        ),
    ),
  );
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
it("reads Sanity once across consecutive currency requests, caches for five minutes and never saves unchanged rates", async () => {
  const first = await GET();
  const second = await GET();
  expect(await first.json()).toEqual({ eur: 51, usd: 44 });
  expect(second.status).toBe(200);
  expect(first.headers.get("cache-control")).toBe("no-store");
  expect(state.fetch).toHaveBeenCalledOnce();
  expect(state.options).toEqual({ revalidate: 300, tags: ["currency"] });
  expect(state.save).not.toHaveBeenCalled();
  expect(revalidateTag).not.toHaveBeenCalled();
  expect(fetch).toHaveBeenCalledWith(expect.any(String), { next: { revalidate: 900 } });
});
it("saves a changed bank rate exactly once and expires the currency tag before the next request", async () => {
  eur = 51;
  expect((await GET()).status).toBe(200);
  expect((await GET()).status).toBe(200);
  expect(state.save).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ _id: "privatEurRateCache", rate: 51 }),
  );
  expect(revalidateTag).toHaveBeenCalledExactlyOnceWith("currency", { expire: 0 });
  expect(state.fetch).toHaveBeenCalledTimes(2);
});
it("formats currency API failures instead of logging raw error objects", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  state.fetch.mockRejectedValue(
    new Error("Fixture query failure", { cause: { token: "fixture-private-token" } }),
  );
  expect((await GET()).status).toBe(503);
  expect(log.mock.calls[0][1]).toEqual(expect.any(String));
  expect(String(log.mock.calls[0][1])).not.toContain("fixture-private-token");
});
