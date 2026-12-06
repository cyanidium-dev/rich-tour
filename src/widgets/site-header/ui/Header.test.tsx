import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";

import { getAuthUser } from "@/entities/session/server";
import { hasSmartTours } from "@/entities/tour/server";

import Header from "./Header";

vi.mock("server-only", () => ({}));
vi.mock("@/shared/ui/animation/AnimatedWrapper", () => ({
  default: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
}));
vi.mock("@/entities/session/server", () => ({ getAuthUser: vi.fn() }));
vi.mock("@/entities/tour/server", () => ({ hasSmartTours: vi.fn() }));
type MenuProps = { isAuthenticated: boolean; role?: string; showSmartTours: boolean };
vi.mock("@/widgets/site-header/ui/HeaderMob", () => ({
  default: (props: MenuProps) => <i data-menu={JSON.stringify(props)} />,
}));
vi.mock("@/widgets/site-header/ui/HeaderDesk", () => ({ default: () => null }));
afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

async function menu() {
  const html = renderToStaticMarkup(await Header());
  const json = /data-menu="([^"]*)"/.exec(html)?.[1]?.replaceAll("&quot;", '"');
  return json ? (JSON.parse(json) as MenuProps) : undefined;
}

it("passes the signed-in user and the SMART tours flag to the menus", async () => {
  vi.mocked(getAuthUser).mockResolvedValue({ role: "agent" } as never);
  vi.mocked(hasSmartTours).mockResolvedValue(true);
  expect(await menu()).toEqual({ isAuthenticated: true, role: "agent", showSmartTours: true });
});

it("shows the header signed out and without SMART tours when Sanity fails", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.mocked(getAuthUser).mockRejectedValue(new Error("Sanity is down"));
  vi.mocked(hasSmartTours).mockRejectedValue(new Error("Sanity is down"));
  expect(await menu()).toEqual({ isAuthenticated: false, showSmartTours: false });
  expect(log.mock.calls.map((call): unknown => call[0])).toEqual([
    "Signed-in user could not be loaded:",
    "SMART tours flag could not be loaded:",
  ]);
});
