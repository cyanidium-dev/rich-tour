import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { sanityClient } from "@/shared/api/server";

import { createTourPreviewReader } from "./preview";
import {
  previewTourDepartureQuery,
  publishedTourDepartureExistsQuery,
  tourDatesQuery,
} from "./queries";

vi.mock("server-only", () => ({}));
vi.mock("@/shared/api/sanity/client", () => ({ default: { withConfig: vi.fn() } }));
const raw = { fetch: vi.fn() };
const drafts = { fetch: vi.fn(), withConfig: vi.fn() };
beforeEach(() => {
  vi.mocked(sanityClient.withConfig).mockReturnValue(drafts as never);
  drafts.withConfig.mockReturnValue(raw);
});
afterEach(() => vi.clearAllMocks());
it("reads the draft departure using the token client", async () => {
  const result = { fixture: true };
  drafts.fetch.mockResolvedValue(result);
  const reader = createTourPreviewReader("fixture-token");
  expect(await reader.getDeparture("fixture-id")).toBe(result);
  expect(sanityClient.withConfig).toHaveBeenCalledExactlyOnceWith({
    token: "fixture-token",
    useCdn: false,
    perspective: "drafts",
  });
  expect(drafts.fetch).toHaveBeenCalledExactlyOnceWith(
    previewTourDepartureQuery,
    { id: "fixture-id" },
    { cache: "no-store" },
  );
  expect(drafts.withConfig).not.toHaveBeenCalled();
});
it("checks publication through raw perspective on the same configured client", async () => {
  raw.fetch.mockResolvedValue(true);
  const reader = createTourPreviewReader("fixture-token");
  expect(await reader.isPublished("fixture-id")).toBe(true);
  expect(sanityClient.withConfig).toHaveBeenCalledExactlyOnceWith({
    token: "fixture-token",
    useCdn: false,
    perspective: "drafts",
  });
  expect(drafts.withConfig).toHaveBeenCalledExactlyOnceWith({ perspective: "raw" });
  expect(raw.fetch).toHaveBeenCalledExactlyOnceWith(
    publishedTourDepartureExistsQuery,
    { id: "fixture-id" },
    { cache: "no-store" },
  );
});
it("reads dates using the already configured draft client", async () => {
  const result: unknown[] = [];
  drafts.fetch.mockResolvedValue(result);
  const reader = createTourPreviewReader("fixture-token");
  expect(await reader.getDates("fixture-basic")).toBe(result);
  expect(sanityClient.withConfig).toHaveBeenCalledExactlyOnceWith({
    token: "fixture-token",
    useCdn: false,
    perspective: "drafts",
  });
  expect(drafts.fetch).toHaveBeenCalledExactlyOnceWith(
    tourDatesQuery,
    { tourBasicId: "fixture-basic" },
    { cache: "no-store" },
  );
  expect(drafts.withConfig).not.toHaveBeenCalled();
});
