import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { sanityClient } from "@/shared/api/server";

import { allBasicSMARTToursQuery, hasBasicSMARTToursQuery } from "./queries";
import { getSmartTours, hasSmartTours } from "./smartTours";

vi.mock("server-only", () => ({}));
vi.mock("@/shared/api/sanity/client", () => ({ default: { fetch: vi.fn() } }));
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-01-01T22:30:00Z"));
});
afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});
for (const mode of ["production", "development"]) {
  it.each([
    { name: "list", run: getSmartTours, query: allBasicSMARTToursQuery },
    { name: "availability", run: hasSmartTours, query: hasBasicSMARTToursQuery },
  ])(`keeps the existing SMART $name query and cache in ${mode}`, async ({ run, query }) => {
    vi.stubEnv("NODE_ENV", mode);
    vi.mocked(sanityClient.fetch).mockResolvedValue(true as never);
    expect(await run()).toBe(true);
    expect(sanityClient.fetch).toHaveBeenCalledExactlyOnceWith(
      query,
      { today: "2026-01-02" },
      mode === "development"
        ? { cache: "no-store" }
        : { next: { revalidate: 300, tags: ["tours"] } },
    );
  });
}
it("keeps the existing availability failure fallback", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(sanityClient.fetch).mockRejectedValue(new Error("fixture-failure"));
  expect(await hasSmartTours()).toBe(false);
});
