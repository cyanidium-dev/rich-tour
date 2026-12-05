import { describe, expectTypeOf, it } from "vitest";

import type {
  BlockContent,
  HotelDescription,
  ListBlockContent,
  PreviewTourDepartureQueryResult,
  SanityImageCrop,
  SanityImageHotspot,
  SiteSettingsQueryResult,
  TourPageQueryResult,
  TourQueryResult,
  TourToDate,
} from "./sanity.types";

// The generated types follow the Studio schemas and the GROQ projections, and
// `typegen:check` keeps them in step. These checks fail at `tsc` when a query
// stops projecting the rich text image fields the site renders, or when a Studio
// field changes its text type.

type Item<T> = NonNullable<T> extends ReadonlyArray<infer I> ? I : never;
type RichTextImage<T> = Extract<Item<T>, { _type: "image" }>;

type ProjectedImage = {
  asset: {
    url: string;
    metadata: {
      dimensions: {
        width: number;
        height: number;
      } | null;
    } | null;
  } | null;
  hotspot: SanityImageHotspot | null;
  crop: SanityImageCrop | null;
  alt: string | null;
};

// A field the query no longer projects turns into `never` here.
type ProjectedFields<T> = {
  [K in keyof ProjectedImage]: RichTextImage<T>[K & keyof RichTextImage<T>];
};

type Departure = NonNullable<TourQueryResult>;
type PageDeparture = NonNullable<NonNullable<TourPageQueryResult>["selectedDeparture"]>;
type PreviewDeparture = NonNullable<PreviewTourDepartureQueryResult>;

type Section<T extends { sections: unknown }> = Item<T["sections"]>;
type Excursion<T extends { excursions: unknown }> = Item<T["excursions"]>;
type Hotel<T extends { hotels: unknown }> = Item<T["hotels"]>;

describe("generated Sanity types", () => {
  it("project the rich text image of the tour query", () => {
    expectTypeOf<ProjectedFields<Section<Departure>["content"]>>().toEqualTypeOf<ProjectedImage>();
    expectTypeOf<
      ProjectedFields<Excursion<Departure>["content"]>
    >().toEqualTypeOf<ProjectedImage>();
    expectTypeOf<
      ProjectedFields<Hotel<Departure>["shortDescription"]>
    >().toEqualTypeOf<ProjectedImage>();
    expectTypeOf<
      ProjectedFields<Hotel<Departure>["fullDescription"]>
    >().toEqualTypeOf<ProjectedImage>();
  });

  it("project the rich text image of the tour page query", () => {
    expectTypeOf<
      ProjectedFields<Section<PageDeparture>["content"]>
    >().toEqualTypeOf<ProjectedImage>();
    expectTypeOf<
      ProjectedFields<Excursion<PageDeparture>["content"]>
    >().toEqualTypeOf<ProjectedImage>();
    expectTypeOf<
      ProjectedFields<Hotel<PageDeparture>["shortDescription"]>
    >().toEqualTypeOf<ProjectedImage>();
    expectTypeOf<
      ProjectedFields<Hotel<PageDeparture>["fullDescription"]>
    >().toEqualTypeOf<ProjectedImage>();
  });

  it("project the rich text image of the preview departure query", () => {
    expectTypeOf<
      ProjectedFields<Section<PreviewDeparture>["content"]>
    >().toEqualTypeOf<ProjectedImage>();
    expectTypeOf<
      ProjectedFields<Excursion<PreviewDeparture>["content"]>
    >().toEqualTypeOf<ProjectedImage>();
    expectTypeOf<
      ProjectedFields<Hotel<PreviewDeparture>["shortDescription"]>
    >().toEqualTypeOf<ProjectedImage>();
    expectTypeOf<
      ProjectedFields<Hotel<PreviewDeparture>["fullDescription"]>
    >().toEqualTypeOf<ProjectedImage>();
  });

  it("project the all-documents file URL of the site settings", () => {
    expectTypeOf<NonNullable<SiteSettingsQueryResult>["allDocuments"]>().toEqualTypeOf<{
      asset: { url: string } | null;
    } | null>();
  });

  it("give the five departure list fields the text type without images", () => {
    expectTypeOf<TourToDate["benefits"]>().toEqualTypeOf<ListBlockContent | undefined>();
    expectTypeOf<TourToDate["route"]>().toEqualTypeOf<ListBlockContent | undefined>();
    expectTypeOf<TourToDate["additionalConditions"]>().toEqualTypeOf<
      ListBlockContent | undefined
    >();
    expectTypeOf<TourToDate["includes"]>().toEqualTypeOf<ListBlockContent | undefined>();
    expectTypeOf<TourToDate["unincludes"]>().toEqualTypeOf<ListBlockContent | undefined>();
    expectTypeOf<RichTextImage<ListBlockContent>>().toBeNever();
  });

  it("give rich text and hotel description images the alt field", () => {
    expectTypeOf<RichTextImage<BlockContent>["alt"]>().toEqualTypeOf<string | undefined>();
    expectTypeOf<RichTextImage<HotelDescription>["alt"]>().toEqualTypeOf<string | undefined>();
  });
});
