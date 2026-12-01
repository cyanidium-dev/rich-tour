import { beforeEach, expect, it, vi } from "vitest";

import sanityClient from "./client";
import { getSanityTokenClient } from "./tokenClient";

vi.mock("server-only", () => ({}));
vi.mock("./client", () => ({ default: { withConfig: vi.fn() } }));
const configured = { fixture: true };
beforeEach(() => {
  vi.mocked(sanityClient.withConfig).mockReset();
  vi.mocked(sanityClient.withConfig).mockReturnValue(configured as never);
});

it("returns the token client with CDN disabled", () => {
  expect(getSanityTokenClient("fixture-token")).toBe(configured);
  expect(sanityClient.withConfig).toHaveBeenCalledExactlyOnceWith({
    token: "fixture-token",
    useCdn: false,
  });
});

it("passes the preview perspective through", () => {
  expect(getSanityTokenClient("fixture-preview", { perspective: "drafts" })).toBe(configured);
  expect(sanityClient.withConfig).toHaveBeenCalledExactlyOnceWith({
    token: "fixture-preview",
    useCdn: false,
    perspective: "drafts",
  });
});

it("preserves explicit configuration precedence without checking the token", () => {
  expect(getSanityTokenClient(undefined, { token: "fixture-override", useCdn: true })).toBe(
    configured,
  );
  expect(sanityClient.withConfig).toHaveBeenCalledExactlyOnceWith({
    token: "fixture-override",
    useCdn: true,
  });
});
