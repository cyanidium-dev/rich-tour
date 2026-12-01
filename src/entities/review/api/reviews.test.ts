import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { sanityClient } from "@/shared/api/server";

import { allReviewsQuery, lastReviewsQuery } from "./queries";
import { createReview, getReviews } from "./reviews";

vi.mock("server-only", () => ({}));
vi.mock("@/shared/api/sanity/client", () => ({ default: { fetch: vi.fn(), withConfig: vi.fn() } }));
const create = vi.fn();
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(sanityClient.withConfig).mockReturnValue({ create } as never);
});
afterEach(() => vi.unstubAllEnvs());
for (const mode of ["production", "development"]) {
  it.each([false, true])(
    `reads reviews with last=%s and the original cache options in ${mode}`,
    async (last) => {
      vi.stubEnv("NODE_ENV", mode);
      const raw = [
        { _id: "fixture-review", name: "Fixture", text: "Fixture text", _createdAt: "2026-01-01" },
      ];
      vi.mocked(sanityClient.fetch).mockResolvedValue(raw as never);
      expect(await getReviews(last)).toEqual([{ ...raw[0], id: "fixture-review" }]);
      expect(sanityClient.fetch).toHaveBeenCalledExactlyOnceWith(
        last ? lastReviewsQuery : allReviewsQuery,
        {},
        mode === "development"
          ? { cache: "no-store" }
          : { next: { revalidate: 300, tags: ["reviews"] } },
      );
    },
  );
}
it("creates the exact moderation document with the configured token", async () => {
  const saved = { _id: "fixture-review" };
  create.mockResolvedValue(saved);
  expect(
    await createReview("fixture-token", {
      name: "  Fixture  ",
      phone: "fixture-phone",
      message: " Fixture text ",
    }),
  ).toBe(saved);
  expect(sanityClient.withConfig).toHaveBeenCalledExactlyOnceWith({
    token: "fixture-token",
    useCdn: false,
  });
  expect(create).toHaveBeenCalledExactlyOnceWith({
    _type: "review",
    name: "Fixture",
    phone: "fixture-phone",
    text: " Fixture text ",
    verified: false,
  });
});
it("propagates a failed write to the route", async () => {
  const failure = new Error("fixture-write-failure");
  create.mockRejectedValue(failure);
  await expect(
    createReview("fixture-token", { name: "Fixture", phone: "fixture-phone", message: "Fixture" }),
  ).rejects.toBe(failure);
});
