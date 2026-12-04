import { expect, it, vi } from "vitest";

const { create } = vi.hoisted(() => ({ create: vi.fn(() => ({})) }));
vi.mock("server-only", () => ({}));
vi.mock("axios", () => ({ default: { create } }));
it("sets a 60000 ms timeout on the shared Axios client", async () => {
  await import("./crmInstance");
  expect(create).toHaveBeenCalledWith(expect.objectContaining({ timeout: 60_000 }));
});
