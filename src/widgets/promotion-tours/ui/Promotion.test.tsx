import { afterEach, expect, it, vi } from "vitest";

import { getPromotionTours } from "@/entities/tour/server";

import Promotion from "./Promotion";

vi.mock("server-only", () => ({}));
vi.mock("@/entities/tour/server", () => ({ getPromotionTours: vi.fn() }));
vi.mock("./PromotionListDesk", () => ({ default: () => null }));
vi.mock("./PromotionSwiperMob", () => ({ default: () => null }));
vi.mock("./PromotionTitle", () => ({ default: () => null }));
afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

it("shows the block with tours", async () => {
  vi.mocked(getPromotionTours).mockResolvedValue([{ _id: "tour" }] as never);
  expect(await Promotion()).not.toBeNull();
});

it("hides the block when the tours cannot be loaded", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.mocked(getPromotionTours).mockRejectedValue(new Error("Sanity is down"));
  expect(await Promotion()).toBeNull();
  expect(log).toHaveBeenCalledExactlyOnceWith(
    "Promotion tours could not be loaded:",
    expect.any(String),
  );
});
