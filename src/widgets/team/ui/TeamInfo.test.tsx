// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { getTeam } from "@/entities/site-content/server";

import { teamFallback } from "../model/content";
import Team from "./Team";

vi.mock("server-only", () => ({}));
vi.mock("next/image", () => ({
  default: ({ alt }: { alt: string }) => <span>{alt}</span>,
}));
vi.mock("@/shared/ui/animation/AnimatedWrapper", () => ({
  default: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
}));
vi.mock("@/entities/site-content/server", () => ({ getTeam: vi.fn() }));
vi.mock("./TeamListDesk", () => ({ default: () => null }));
vi.mock("./TeamSwiperMob", () => ({ default: () => null }));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

const member = {
  _id: "member",
  name: "Ім'я",
  role: "Посада",
  instagram: null,
  telegram: null,
  tiktok: null,
  photo: { asset: { url: "https://cdn.sanity.io/images/p/d/member-1x1.webp" } },
};

it("shows the team intro from Sanity", async () => {
  vi.mocked(getTeam).mockResolvedValue([member]);
  render(await Team({ text: "Вступ з Sanity" }));
  expect(screen.getByText("Вступ з Sanity")).toBeTruthy();
});

it.each([undefined, null, " "])("shows the page's own team intro for %j", async (text) => {
  vi.mocked(getTeam).mockResolvedValue([member]);
  render(await Team({ text }));
  expect(screen.getByText(teamFallback.text)).toBeTruthy();
});

it("hides the block when the team fails", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.mocked(getTeam).mockRejectedValue(new Error("Sanity is down"));
  expect(await Team({ text: "Вступ" })).toBeNull();
  expect(log).toHaveBeenCalledOnce();
});
