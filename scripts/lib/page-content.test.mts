import { expect, it } from "vitest";

import { benefitsFallback } from "../../src/widgets/company-benefits/model/content.ts";
import { heroFallback as aboutHero } from "../../src/widgets/company-intro/model/content.ts";
import { missionFallback } from "../../src/widgets/company-mission/model/content.ts";
import { galleryFallback } from "../../src/widgets/contacts-info/model/content.ts";
import { heroFallback as contactsHero } from "../../src/widgets/contacts-intro/model/content.ts";
import { heroFallback as corporateHero } from "../../src/widgets/corporate-intro/model/content.ts";
import { offersFallback } from "../../src/widgets/corporate-offers/model/content.ts";
import { corporateServiceFallback } from "../../src/widgets/corporate-service/model/content.ts";
import { reviewsFallback } from "../../src/widgets/review-highlights/model/content.ts";
import { smartToursFallback } from "../../src/widgets/smart-tours/model/content.ts";
import { ctaFallback, newHorizonsFallback } from "../../src/widgets/step-guide/model/content.ts";
import { teamFallback } from "../../src/widgets/team/model/content.ts";
import { toursFallback } from "../../src/widgets/tour-categories/model/content.ts";
import { heroFallback as homeHero } from "../../src/widgets/tour-search-hero/model/content.ts";
import {
  confirmedCount,
  documentShape,
  isLocalImage,
  localImages,
  MigrationError,
  migrationFailure,
  pageDocuments,
  pageIds,
  withAssets,
} from "./page-content.mts";

const sources = {
  homeHero,
  tours: toursFallback,
  benefits: benefitsFallback,
  smartTours: smartToursFallback,
  reviews: reviewsFallback,
  corporateService: corporateServiceFallback,
  aboutHero,
  mission: missionFallback,
  team: teamFallback,
  contactsHero,
  gallery: galleryFallback,
  corporateHero,
  offers: offersFallback,
  cta: ctaFallback,
  newHorizons: newHorizonsFallback,
};
// Vite imports a photo as its URL; under Node the image loader gives { localFile }.
const viteImage = (value: unknown) =>
  typeof value === "string" && value.endsWith(".webp") ? { localFile: value } : undefined;
const documents = () => pageDocuments(sources, viteImage);

it("builds the five page documents with the fields of the Studio schemas", () => {
  const built = documents();
  expect(built.map(({ _id, _type }) => [_id, _type])).toEqual([
    ["homePage", "homePage"],
    ["aboutPage", "aboutPage"],
    ["contactsPage", "contactsPage"],
    ["corporatePage", "corporatePage"],
    ["stepPage", "stepPage"],
  ]);
  const offer = (name: string) => ({
    [`corporatePage.offers.${name}.title`]: "text",
    [`corporatePage.offers.${name}.image`]: "image",
    [`corporatePage.offers.${name}.imageMobile`]: "image",
  });
  // The same paths as rich-tour-admin/site/schemas/pages.test.ts.
  expect(documentShape(built)).toEqual({
    "homePage.hero.title": "text",
    "homePage.hero.text": "text",
    "homePage.hero.image": "image",
    "homePage.tours.text": "text",
    "homePage.benefits.title": "text",
    "homePage.benefits.text": "text",
    "homePage.benefits.image": "image",
    "homePage.benefits.stats[].value": "text",
    "homePage.benefits.stats[].label": "text",
    "homePage.benefits.card.title": "text",
    "homePage.benefits.card.text": "text",
    "homePage.benefits.card.image": "image",
    "homePage.benefits.imageWide": "image",
    "homePage.smartTours.title": "text",
    "homePage.smartTours.text": "text",
    "homePage.smartTours.image": "image",
    "homePage.reviews.text": "text",
    "homePage.corporateService.subtitle": "text",
    "homePage.corporateService.title": "text",
    "homePage.corporateService.text": "text",
    "homePage.corporateService.image": "image",
    "aboutPage.hero.title": "text",
    "aboutPage.hero.text": "text",
    "aboutPage.hero.image": "image",
    "aboutPage.mission.title": "text",
    "aboutPage.mission.text": "text",
    "aboutPage.mission.first.text": "text",
    "aboutPage.mission.first.image": "image",
    "aboutPage.mission.second.text": "text",
    "aboutPage.mission.second.image": "image",
    "aboutPage.team.text": "text",
    "contactsPage.hero.title": "text",
    "contactsPage.hero.text": "text",
    "contactsPage.hero.image": "image",
    "contactsPage.gallery.first": "image",
    "contactsPage.gallery.second": "image",
    "contactsPage.gallery.third": "image",
    "corporatePage.hero.title": "text",
    "corporatePage.hero.text": "text",
    "corporatePage.hero.image": "image",
    "corporatePage.offers.title": "text",
    ...offer("first"),
    ...offer("second"),
    ...offer("third"),
    ...offer("fourth"),
    "stepPage.cta.title": "text",
    "stepPage.newHorizons.title": "text",
    "stepPage.newHorizons.text": "text",
    "stepPage.newHorizons.image": "image",
  });
});

it("copies the site's own texts and counters as they are", () => {
  const [home, , , corporate] = documents();
  expect(home?.hero).toMatchObject({ title: homeHero.title, text: homeHero.text });
  expect(home?.benefits).toMatchObject({
    stats: [
      { _key: "stat1", _type: "stat", value: "14+", label: "Років в туризмі" },
      { _key: "stat2", _type: "stat", value: "170+", label: "Нових міст" },
      { _key: "stat3", _type: "stat", value: "700+", label: "Виконаних турів" },
    ],
  });
  expect(corporate?.offers).toMatchObject({ first: { title: "Корпоративні тури та тимбілдинги" } });
});

it("lists the 23 content photos once each", () => {
  const files = localImages(documents());
  expect(files).toHaveLength(23);
  expect(new Set(files).size).toBe(23);
  expect(files.every((file) => file.endsWith(".webp"))).toBe(true);
});

it("replaces every photo with a reference to its asset", () => {
  const built = documents();
  const assets = new Map(localImages(built).map((file, index) => [file, `image-${index}`]));
  const [home] = withAssets(built, assets);
  expect(home?.hero).toEqual({
    title: homeHero.title,
    text: homeHero.text,
    image: { _type: "image", asset: { _type: "reference", _ref: "image-0" } },
  });
  expect(JSON.stringify(withAssets(built, assets))).not.toContain(".webp");
});

it("stops when a photo has no asset", () => {
  const built = documents();
  expect(() => withAssets(built, new Map())).toThrow("No asset for");
});

it.each([
  ["an empty text", { ...homeHero, title: " " }, "Empty text at homePage.hero.title"],
  ["a number", { ...homeHero, title: 1 }, "Unexpected value at homePage.hero.title"],
  ["a missing photo", { ...homeHero, image: null }, "Unexpected value at homePage.hero.image"],
])("stops on %s before anything is written", (_, hero, message) => {
  expect(() => pageDocuments({ ...sources, homeHero: hero }, viteImage)).toThrow(message);
});

it("accepts only the photos the image loader produces", () => {
  expect(isLocalImage({ localFile: "C:\\a.webp" })).toBe(true);
  expect(isLocalImage({ localFile: "C:\\a.png" })).toBe(false);
  expect(isLocalImage({ localFile: "C:\\a.webp", other: 1 })).toBe(false);
  expect(isLocalImage("C:\\a.webp")).toBe(false);
  expect(() => pageDocuments(sources)).toThrow(
    "Photo without the image loader at homePage.benefits.image",
  );
});

it("reads the confirmation count from the apply flag", () => {
  expect(confirmedCount([])).toBeUndefined();
  expect(confirmedCount(["--confirm-create-5"])).toBe(5);
  expect(() => confirmedCount(["--confirm-create-05"])).toThrow("Invalid confirmation flag");
  expect(() => confirmedCount(["--confirm-create-"])).toThrow("Invalid confirmation flag");
  expect(() => confirmedCount(["--confirm-create-5", "--confirm-create-5"])).toThrow(
    "Pass the confirmation flag once",
  );
});

it("checks published documents and drafts of every page", () => {
  expect(pageIds()).toEqual([
    "homePage",
    "drafts.homePage",
    "aboutPage",
    "drafts.aboutPage",
    "contactsPage",
    "drafts.contactsPage",
    "corporatePage",
    "drafts.corporatePage",
    "stepPage",
    "drafts.stepPage",
  ]);
});

it("prints the script's own error messages", () => {
  expect(migrationFailure(new MigrationError("Page documents already exist"))).toBe(
    "Page documents already exist",
  );
});

it("prints only the kind of an SDK error, never its response text", () => {
  const marker = "sk-secret-marker";
  const error = Object.assign(new Error(`Unauthorized - token ${marker} is invalid`), {
    name: "ClientError",
    statusCode: 401,
    response: { body: { message: marker } },
  });
  const printed = migrationFailure(error);
  expect(printed).toBe("ClientError (HTTP 401)");
  expect(printed).not.toContain(marker);
});

it("prints the code of a file system error without its paths", () => {
  const error = Object.assign(new Error("EEXIST: file already exists, open 'C:\\backups\\x'"), {
    code: "EEXIST",
  });
  expect(migrationFailure(error)).toBe("Error (EEXIST)");
});

it.each([
  ["a plain error", new Error("token sk-secret-marker"), "Error"],
  ["an odd name and code", Object.assign(new Error("x"), { name: "a b", code: "x y" }), "Error"],
  ["not an error", "sk-secret-marker", "unknown error"],
])("prints nothing from %s", (_, error, printed) => {
  expect(migrationFailure(error)).toBe(printed);
});
