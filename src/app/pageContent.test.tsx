import type { FunctionComponent, ReactElement } from "react";
import { afterEach, expect, it, vi } from "vitest";

import {
  getAboutPage,
  getContactsPage,
  getCorporatePage,
  getHomePage,
  getSiteContacts,
  getStepPage,
} from "@/entities/site-content/server";
import { getCountries } from "@/entities/tour/server";
import { countryOptions } from "@/features/tour-search";

import AboutPage from "./about/page";
import ContactsPage from "./contacts/page";
import CorporatePage from "./corporate/page";
import Home from "./page";
import StepPage from "./step/page";

vi.mock("server-only", () => ({}));
vi.mock("@/entities/site-content/server", () => ({
  getAboutPage: vi.fn(),
  getContactsPage: vi.fn(),
  getCorporatePage: vi.fn(),
  getHomePage: vi.fn(),
  getSiteContacts: vi.fn(),
  getStepPage: vi.fn(),
}));
vi.mock("@/entities/tour/server", () => ({ getCountries: vi.fn() }));
vi.mock("@/features/tour-search", () => ({ countryOptions: vi.fn(() => []) }));
// The pages are only inspected, never rendered: each widget is told apart by its function name.
afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

type Element = ReactElement<Record<string, unknown>, FunctionComponent<Record<string, unknown>>>;
function blocks(page: ReactElement) {
  const { children } = (page as ReactElement<{ children: Element[] }>).props;
  return Object.fromEntries(
    children.map(({ type, props }) => {
      const { countries: _countries, contacts: _contacts, ...rest } = props;
      return [type.name, rest];
    }),
  );
}

const home = {
  hero: { title: "h" },
  tours: { text: "tours" },
  benefits: { title: "b" },
  smartTours: { title: "s" },
  reviews: { text: "reviews" },
  corporateService: { title: "c" },
};

it("passes each home page block to its widget", async () => {
  vi.mocked(getCountries).mockResolvedValue([]);
  vi.mocked(getHomePage).mockResolvedValue(home as never);
  expect(blocks(await Home())).toEqual({
    Hero: { content: home.hero },
    Tours: { text: "tours" },
    Promotion: {},
    Benefits: { content: home.benefits },
    SmartTours: { content: home.smartTours },
    Reviews: { text: "reviews" },
    Faq: {},
    CorporateService: { content: home.corporateService },
  });
});

it("leaves every home block to its own content without the document", async () => {
  vi.mocked(getCountries).mockResolvedValue([]);
  vi.mocked(getHomePage).mockResolvedValue(null);
  for (const props of Object.values(blocks(await Home()))) {
    expect(Object.values(props).every((value) => value === undefined)).toBe(true);
  }
});

it("passes the about page blocks and the reviews intro from the home page", async () => {
  const about = { hero: { title: "a" }, mission: { title: "m" }, team: { text: "team" } };
  vi.mocked(getAboutPage).mockResolvedValue(about as never);
  vi.mocked(getHomePage).mockResolvedValue(home as never);
  expect(blocks(await AboutPage())).toEqual({
    Hero: { content: about.hero },
    Mission: { content: about.mission },
    Team: { text: "team" },
    Documents: {},
    Reviews: { text: "reviews" },
  });
});

it("passes the contacts, corporate and STEP page blocks", async () => {
  const contacts = { hero: { title: "c" }, gallery: { first: null } };
  vi.mocked(getSiteContacts).mockResolvedValue(null);
  vi.mocked(getContactsPage).mockResolvedValue(contacts as never);
  expect(blocks(await ContactsPage())).toEqual({
    Hero: { content: contacts.hero },
    ContactsInfo: { gallery: contacts.gallery },
  });

  const corporate = { hero: { title: "k" }, offers: { title: "o" } };
  vi.mocked(getCorporatePage).mockResolvedValue(corporate as never);
  expect(blocks(await CorporatePage())).toEqual({
    Hero: { content: corporate.hero },
    Offers: { content: corporate.offers },
  });

  const step = { cta: { title: "s" } };
  vi.mocked(getStepPage).mockResolvedValue(step as never);
  expect((await StepPage()).props).toEqual({ content: step });
});

it("shows the home page with an empty country list when countries fail", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.mocked(getCountries).mockRejectedValue(new Error("Sanity is down"));
  vi.mocked(getHomePage).mockResolvedValue(home as never);
  expect(Object.keys(blocks(await Home()))).toContain("Hero");
  expect(countryOptions).toHaveBeenCalledExactlyOnceWith([]);
  expect(log).toHaveBeenCalledExactlyOnceWith(
    "Countries could not be loaded:",
    expect.stringContaining("Sanity is down"),
  );
});

it("shows the contacts page without contacts when the settings fail", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.mocked(getSiteContacts).mockRejectedValue(new Error("Sanity is down"));
  vi.mocked(getContactsPage).mockResolvedValue(null);
  const page = (await ContactsPage()) as ReactElement<{ children: Element[] }>;
  const info = page.props.children.find(({ type }) => type.name === "ContactsInfo");
  expect(info?.props.contacts).toBeNull();
  expect(log).toHaveBeenCalledExactlyOnceWith(
    "Site contacts could not be loaded:",
    expect.stringContaining("Sanity is down"),
  );
});
