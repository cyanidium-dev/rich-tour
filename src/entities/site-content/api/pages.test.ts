import { notFound } from "next/navigation";
import { afterEach, expect, it, vi } from "vitest";

import { sanityClient } from "@/shared/api/server";
import { OPTIONAL_READ_DEADLINE_MS as PAGE_CONTENT_DEADLINE_MS } from "@/shared/lib";

import {
  aboutPageQuery,
  contactsPageQuery,
  corporatePageQuery,
  homePageQuery,
  stepPageQuery,
} from "./pageQueries";
import { getAboutPage, getContactsPage, getCorporatePage, getHomePage, getStepPage } from "./pages";

vi.mock("server-only", () => ({}));
vi.mock("@/shared/api/sanity/client", () => ({ default: { fetch: vi.fn() } }));
afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const pages = [
  { name: "homePage", run: getHomePage, query: homePageQuery, tag: "home-page" },
  { name: "aboutPage", run: getAboutPage, query: aboutPageQuery, tag: "about-page" },
  { name: "contactsPage", run: getContactsPage, query: contactsPageQuery, tag: "contacts-page" },
  {
    name: "corporatePage",
    run: getCorporatePage,
    query: corporatePageQuery,
    tag: "corporate-page",
  },
  { name: "stepPage", run: getStepPage, query: stepPageQuery, tag: "step-page" },
];

for (const mode of ["production", "development"]) {
  it.each(pages)(
    `reads $name with its query and cache tag in ${mode}`,
    async ({ run, query, tag }) => {
      vi.stubEnv("NODE_ENV", mode);
      const value = { fixture: true };
      vi.mocked(sanityClient.fetch).mockResolvedValue(value as never);
      expect(await run()).toBe(value);
      expect(sanityClient.fetch).toHaveBeenCalledExactlyOnceWith(
        query,
        {},
        mode === "development" ? { cache: "no-store" } : { next: { revalidate: 300, tags: [tag] } },
      );
    },
  );
}

it.each(pages)("reads the single $name document by its fixed ID", ({ name, query }) => {
  expect(query.startsWith(`*[_id == "${name}" && _type == "${name}"][0]{`)).toBe(true);
});

it.each(pages)("keeps a missing $name document as null", async ({ run }) => {
  vi.mocked(sanityClient.fetch).mockResolvedValue(null as never);
  expect(await run()).toBeNull();
});

it.each(pages)("logs a failed $name request and returns null", async ({ name, run }) => {
  const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.mocked(sanityClient.fetch).mockRejectedValue(new Error("Sanity is down"));
  expect(await run()).toBeNull();
  expect(log).toHaveBeenCalledExactlyOnceWith(
    `Page content "${name}" could not be loaded:`,
    expect.stringContaining("Sanity is down"),
  );
});

it("passes on the errors Next.js uses to control rendering", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
  let control: unknown;
  try {
    notFound();
  } catch (error) {
    control = error;
  }
  vi.mocked(sanityClient.fetch).mockRejectedValue(control);
  await expect(getHomePage()).rejects.toBe(control);
  expect(log).not.toHaveBeenCalled();
});

it("waits three seconds at most", () => {
  expect(PAGE_CONTENT_DEADLINE_MS).toBe(3000);
});

it.each(pages)(
  "shows the page's own content when $name is slower than the deadline",
  async ({ name, run }) => {
    vi.useFakeTimers();
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.mocked(sanityClient.fetch).mockReturnValue(new Promise(() => undefined) as never);
    let settled = false;
    const result = run().then((value) => {
      settled = true;
      return value;
    });
    await vi.advanceTimersByTimeAsync(PAGE_CONTENT_DEADLINE_MS - 1);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(await result).toBeNull();
    expect(log).toHaveBeenCalledExactlyOnceWith(
      `Page content "${name}" took longer than 3000 ms; the page is shown without it.`,
    );
    expect(vi.getTimerCount()).toBe(0);
  },
);

it("returns content that arrives before the deadline and clears the timer", async () => {
  vi.useFakeTimers();
  const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
  const value = { fixture: true };
  vi.mocked(sanityClient.fetch).mockReturnValue(
    new Promise((resolve) =>
      setTimeout(() => resolve(value), PAGE_CONTENT_DEADLINE_MS - 1),
    ) as never,
  );
  const result = getStepPage();
  await vi.advanceTimersByTimeAsync(PAGE_CONTENT_DEADLINE_MS - 1);
  expect(await result).toBe(value);
  expect(vi.getTimerCount()).toBe(0);
  expect(log).not.toHaveBeenCalled();
});
