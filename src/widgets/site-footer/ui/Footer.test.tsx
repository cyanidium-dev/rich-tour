import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";

import { getSiteContacts } from "@/entities/site-content/server";

import Footer from "./Footer";

vi.mock("server-only", () => ({}));
const { part } = vi.hoisted(() => ({
  part: (name: string) => ({
    default: ({ contacts }: { contacts?: unknown }) => (
      <i data-part={name} data-contacts={JSON.stringify(contacts ?? null)} />
    ),
  }),
}));

vi.mock("@/entities/site-content/server", () => ({ getSiteContacts: vi.fn() }));
vi.mock("@/entities/site-content", () => ({ Socials: part("socials").default }));
vi.mock("@/widgets/site-footer/ui/Contacts", () => part("contacts"));
vi.mock("@/widgets/site-footer/ui/Schedule", () => part("schedule"));
vi.mock("@/widgets/site-footer/ui/Map", () => part("map"));
vi.mock("@/widgets/site-footer/ui/CallBack", () => part("callback"));
vi.mock("@/widgets/site-footer/ui/FooterAnimation", () => ({
  default: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
}));
afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

it("passes the site contacts to every part", async () => {
  vi.mocked(getSiteContacts).mockResolvedValue({ email: "a@b.c" } as never);
  const html = renderToStaticMarkup(await Footer());
  for (const name of ["contacts", "socials", "schedule", "map"]) {
    expect(html).toContain(
      `data-part="${name}" data-contacts="{&quot;email&quot;:&quot;a@b.c&quot;}"`,
    );
  }
});

it("shows the footer without contacts when the settings fail", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.mocked(getSiteContacts).mockRejectedValue(new Error("Sanity is down"));
  const html = renderToStaticMarkup(await Footer());
  expect(html).toContain('data-part="callback"');
  for (const name of ["contacts", "socials", "schedule", "map"]) {
    expect(html).toContain(`data-part="${name}" data-contacts="null"`);
  }
  expect(log).toHaveBeenCalledExactlyOnceWith(
    "Site contacts could not be loaded:",
    expect.any(String),
  );
});
