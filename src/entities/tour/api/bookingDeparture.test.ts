import { afterEach, expect, it, vi } from "vitest";

import { sanityClient } from "@/shared/api/server";

import { getBookingDeparture } from "./bookingDeparture";
import { bookingDepartureQuery } from "./queries";

vi.mock("server-only", () => ({}));
vi.mock("@/shared/api/sanity/client", () => ({ default: { fetch: vi.fn() } }));
afterEach(() => vi.clearAllMocks());
it.each([null, "fixture-departure"])(
  "reads a published booking departure %s without caching",
  async (departureId) => {
    const params = { departureId, crmNumber: "fixture-crm", startDate: "2026-12-15" };
    const result = { _id: "fixture-departure" };
    vi.mocked(sanityClient.fetch).mockResolvedValue(result as never);
    expect(await getBookingDeparture(params)).toBe(result);
    expect(sanityClient.fetch).toHaveBeenCalledExactlyOnceWith(bookingDepartureQuery, params, {
      cache: "no-store",
      perspective: "published",
    });
  },
);
