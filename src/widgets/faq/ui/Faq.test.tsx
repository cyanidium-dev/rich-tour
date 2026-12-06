import { afterEach, expect, it, vi } from "vitest";

import { getFaq } from "@/entities/site-content/server";

import Faq from "./Faq";

vi.mock("server-only", () => ({}));
vi.mock("@/entities/site-content/server", () => ({ getFaq: vi.fn() }));
vi.mock("./FaqList", () => ({ default: () => null }));
afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

it("shows the block with the questions", async () => {
  vi.mocked(getFaq).mockResolvedValue([]);
  expect(await Faq()).not.toBeNull();
});

it("hides the block when the questions cannot be loaded", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.mocked(getFaq).mockRejectedValue(new Error("Sanity is down"));
  expect(await Faq()).toBeNull();
  expect(log).toHaveBeenCalledExactlyOnceWith("FAQ could not be loaded:", expect.any(String));
});
