import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { sanityClient } from "@/shared/api/server";

import { POST } from "./route";

vi.mock("server-only", () => ({}));
vi.mock("@/shared/api/sanity/client", () => ({
  default: { withConfig: vi.fn() },
}));

const create = vi.fn();
const request = (value: unknown) =>
  new Request("http://localhost:3000/api/reviews", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(value),
  });

beforeEach(() => {
  vi.resetAllMocks();
  process.env.SANITY_API_TOKEN = "write-token";
  vi.mocked(sanityClient.withConfig).mockReturnValue({ create } as never);
});

afterEach(() => {
  delete process.env.SANITY_API_TOKEN;
  vi.restoreAllMocks();
});
it("accepts a review honeypot without creating a document", async () => {
  const response = await POST(request({ website: "fixture-bot" }));
  expect(response.status).toBe(201);
  expect(await response.json()).toEqual({ ok: true });
  expect(create).not.toHaveBeenCalled();
  expect(sanityClient.withConfig).not.toHaveBeenCalled();
});
it("formats review submission errors without logging raw errors or contact values", async () => {
  const phone = "+38 (067) 123-45-67";
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  create.mockRejectedValue(
    new Error(`Fixture failure for ${phone}`, { cause: { token: "fixture-private-token" } }),
  );
  expect((await POST(request({ name: "Тест", phone, message: "Вигаданий відгук" }))).status).toBe(
    503,
  );
  expect(log).toHaveBeenCalledOnce();
  expect(log.mock.calls[0]![1]).toEqual(expect.any(String));
  expect(String(log.mock.calls[0]![1])).not.toContain(phone);
  expect(String(log.mock.calls[0]![1])).not.toContain("fixture-private-token");
});

it("creates a review in Sanity for moderation", async () => {
  create.mockResolvedValue({ _id: "review-1" });
  const response = await POST(
    request({
      name: "Марія",
      phone: "+38 (067) 123-45-67",
      message: "Чудова подорож!",
    }),
  );

  expect(response.status).toBe(201);
  expect(sanityClient.withConfig).toHaveBeenCalledWith({ token: "write-token", useCdn: false });
  expect(create).toHaveBeenCalledWith({
    _type: "review",
    name: "Марія",
    phone: "+38 (067) 123-45-67",
    text: "Чудова подорож!",
    verified: false,
  });
});

it("rejects an empty review without writing", async () => {
  const response = await POST(
    request({
      name: "Марія",
      phone: "+38 (067) 123-45-67",
      message: "   ",
    }),
  );

  expect(response.status).toBe(400);
  expect(create).not.toHaveBeenCalled();
});

it("shows a server failure instead of acknowledging an unsaved review", async () => {
  create.mockRejectedValue(new Error("Sanity unavailable"));
  const response = await POST(
    request({
      name: "Марія",
      phone: "+38 (067) 123-45-67",
      message: "Чудова подорож!",
    }),
  );

  expect(response.status).toBe(503);
});
