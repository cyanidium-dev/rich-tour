import { describe, expect, it } from "vitest";

import {
  mapTourPage,
  mapTourPreview,
  type TourPageSource,
  type TourPreviewDeparture,
} from "./mapTourPage";

type Departure = TourPageSource["departures"][number];
type SelectedDeparture = NonNullable<TourPageSource["selectedDeparture"]>;
type PreviewHotel = NonNullable<TourPreviewDeparture["hotels"]>[number];

// Sanity returns null for every empty projected field.
const emptyDeparture = {
  crmNumber: "",
  dateRange: null,
  price: 0,
  earlyBookingPrice: null,
  earlyBookingUntil: null,
  availability: null,
  guaranteed: null,
  hot: null,
  discount: null,
  specialPrice: null,
  tourInRecruitment: null,
} satisfies Omit<Departure, "_id">;

const emptySelected = {
  title: "",
  dateRange: null,
  guaranteed: null,
  hot: null,
  crmNumber: "",
  agencyCommission: null,
  discount: null,
  specialPrice: null,
  tourInRecruitment: null,
  availability: null,
  hotels: null,
  additionalConditions: null,
  heroMainImage: null,
  heroLeftImage: null,
  heroRightImage: null,
  benefitsImage: null,
  costShortImage: null,
  costTallImage: null,
  programUpload: null,
  benefits: null,
  sections: null,
  excursions: null,
  route: null,
  includes: null,
  unincludes: null,
  inspiration: null,
} satisfies Omit<SelectedDeparture, "_id">;

function hotel(fields: Partial<PreviewHotel> & Pick<PreviewHotel, "title">) {
  return {
    stars: null,
    shortDescription: null,
    fullDescription: null,
    gallery: [],
    ...fields,
  } satisfies PreviewHotel;
}

function image(url: string) {
  return { url, displayCrops: null };
}

function block(text: string, level?: number) {
  return {
    _type: "block" as const,
    _key: text,
    level,
    children: [{ _type: "span" as const, _key: text, text }],
  } as NonNullable<SelectedDeparture["benefits"]>[number];
}

function preview(
  fields: Partial<TourPreviewDeparture> & Pick<TourPreviewDeparture, "_id">,
): TourPreviewDeparture {
  return {
    ...emptyDeparture,
    ...emptySelected,
    basicId: "",
    basicTour: null,
    hotels: null,
    ...fields,
  };
}

const basicTour = {
  _id: "basic-1",
  title: "Original title",
  slug: { _type: "slug" as const, current: "original-title" },
  description: "Description",
  duration: 4,
  earlyBooking: true,
  image: { asset: { url: "base.jpg" }, displayCrops: null },
};

const raw = {
  ...basicTour,
  departures: [
    {
      ...emptyDeparture,
      _id: "future",
      crmNumber: "CRM-1",
      dateRange: { startDate: "2027-05-03", endDate: "2027-05-07" },
      availability: "fewSeats" as const,
      guaranteed: true,
      price: 800,
    },
    {
      ...emptyDeparture,
      _id: "missing-crm",
      dateRange: { startDate: "2027-05-04", endDate: "2027-05-08" },
    },
  ],
  selectedDeparture: {
    ...emptySelected,
    _id: "future",
    crmNumber: "CRM-1",
    title: "Departure title",
    heroMainImage: image("departure.jpg"),
    benefits: [block("Benefit"), block("Detail", 2)],
    includes: [block(" Included ")],
    hotels: [hotel({ title: "Hotel", stars: 4, gallery: [image("hotel.jpg")] })],
  },
} satisfies TourPageSource;

describe("mapTourPage", () => {
  it("maps the departure price without hotels to the calendar and prefers current preview data", () => {
    const departure = preview({
      ...raw.departures[0]!,
      discount: true,
      earlyBookingPrice: 750,
      earlyBookingUntil: "2027-04-30",
      hotels: [
        hotel({ title: "Tayhan", stars: 3, gallery: [image("not-needed-in-calendar.jpg")] }),
      ],
    });
    const publicTour = mapTourPage({ ...raw, departures: [departure] });
    const previewTour = mapTourPreview({ ...departure, basicTour }, [
      { ...departure, earlyBookingPrice: 799 },
    ])?.tour;
    for (const tour of [publicTour, previewTour]) {
      const calendar = tour!.tourDepartures["2027-05"]![0]!;
      expect(calendar).toMatchObject({
        price: 800,
        earlyBookingPrice: 750,
        earlyBookingUntil: "2027-04-30",
      });
      expect(calendar).not.toHaveProperty("hotels");
    }
  });

  it("preserves independent calendar labels in public pages and departure previews", () => {
    const departure = preview({
      ...raw.departures[0]!,
      availability: "available",
      hot: true,
      discount: true,
      specialPrice: true,
      tourInRecruitment: true,
    });
    const publicTour = mapTourPage({ ...raw, departures: [departure] });
    const previewTour = mapTourPreview({ ...departure, basicTour })?.tour;

    for (const tour of [publicTour, previewTour]) {
      expect(tour!.tourDepartures["2027-05"]![0]!.status).toEqual([
        "available",
        "guaranteed",
        "hot",
        "discount",
        "specialPrice",
        "tourInRecruitment",
      ]);
    }
  });

  it("selects independent frames for each tour placement", () => {
    const url = "https://cdn.sanity.io/images/project/production/example-2400x1200.jpg";
    const left = { left: 0.1, top: 0, right: 0.1, bottom: 0 };
    const right = { left: 0.2, top: 0, right: 0.2, bottom: 0 };
    const tour = mapTourPage({
      ...raw,
      selectedDeparture: {
        ...raw.selectedDeparture,
        heroMainImage: { url, displayCrops: { heroDesktop: left, heroMobile: right } },
        heroLeftImage: { url, displayCrops: { heroLeft: right, mobile: left } },
        heroRightImage: { url, displayCrops: { heroRight: left } },
        benefitsImage: { url, displayCrops: { benefits: right } },
        costShortImage: { url, displayCrops: { costShort: left } },
        costTallImage: { url, displayCrops: { costTall: right } },
        hotels: [
          hotel({
            title: "Hotel",
            gallery: [{ url, displayCrops: { feature: left, card: right, modal: left } }],
          }),
        ],
      },
    });
    expect(tour?.heroImages.main?.url).toContain("rect=240%2C0%2C1920%2C1200");
    expect(tour?.heroImages.main?.mobileUrl).toContain("rect=480%2C0%2C1440%2C1200");
    expect(tour?.heroImages.left?.url).toContain("rect=480%2C0%2C1440%2C1200");
    expect(tour?.heroImages.right?.url).toContain("rect=240%2C0%2C1920%2C1200");
    expect(tour?.benefits.image?.url).toContain("rect=480%2C0%2C1440%2C1200");
    expect(tour?.costImages.short?.url).toContain("rect=240%2C0%2C1920%2C1200");
    expect(tour?.costImages.tall?.url).toContain("rect=480%2C0%2C1440%2C1200");
    expect(tour!.hotels?.[0]!.galleryVariants?.[0]!.card).toContain("rect=480%2C0%2C1440%2C1200");
    expect(tour!.hotels?.[0]!.galleryVariants?.[0]!.modal).toContain("rect=240%2C0%2C1920%2C1200");
  });

  it("keeps the selected departure and maps dates and content for booking", () => {
    const tour = mapTourPage(raw);
    expect(tour).toMatchObject({
      id: "future",
      selectedDepartureId: "future",
      crmNumber: "CRM-1",
      slug: "original-title",
      title: "Departure title",
      earlyBooking: true,
      heroImages: { main: { url: "departure.jpg" } },
      benefits: { list: [{ text: "Benefit", sublist: ["Detail"] }] },
      includedInCost: ["Included"],
      hotels: [{ gallery: ["hotel.jpg"] }],
      tourDepartures: {
        "2027-05": [
          {
            day: 3,
            crmNumber: "CRM-1",
            departureId: "future",
            price: 800,
            status: ["fewSeats", "guaranteed"],
          },
        ],
      },
    });
  });

  it("keeps program and excursion sections and drops the null text of an empty section", () => {
    const content = [block("Day text")];
    const tour = mapTourPage({
      ...raw,
      selectedDeparture: {
        ...raw.selectedDeparture,
        sections: [
          { _key: "day-1", title: "День 1", content },
          { _key: "day-2", title: "День 2", content: null },
        ],
        excursions: [{ _key: "excursion", title: "Екскурсія", content: null }],
      },
    });
    expect(tour?.program.list).toEqual([
      { _key: "day-1", title: "День 1", content },
      { _key: "day-2", title: "День 2" },
    ]);
    expect(tour?.excursions?.list).toEqual([{ _key: "excursion", title: "Екскурсія" }]);
  });

  it("leaves missing image slots empty without substituting the basic-tour image", () => {
    const tour = mapTourPage({
      ...raw,
      selectedDeparture: { ...raw.selectedDeparture, heroMainImage: null },
    });
    expect(tour?.heroImages).toEqual({ main: undefined, left: undefined, right: undefined });
    expect(tour?.costImages).toEqual({ short: undefined, tall: undefined });
    expect(tour?.benefits.image).toBeUndefined();
    expect(tour?.benefits.list).toHaveLength(1);
  });

  it("uses images from the selected departure when the date changes", () => {
    const changed = mapTourPage({
      ...raw,
      selectedDeparture: {
        ...raw.selectedDeparture,
        _id: "second-date",
        heroMainImage: image("second-date.jpg"),
        benefitsImage: image("second-benefit.jpg"),
      },
    });
    expect(changed?.selectedDepartureId).toBe("second-date");
    expect(changed?.heroImages.main?.url).toBe("second-date.jpg");
    expect(changed?.benefits.image?.url).toBe("second-benefit.jpg");
  });

  it("returns no bookable tour when no selected CRM departure exists", () => {
    expect(mapTourPage({ ...raw, selectedDeparture: null })).toBeNull();
    expect(
      mapTourPage({ ...raw, selectedDeparture: { ...emptySelected, _id: "future" } }),
    ).toBeNull();
  });

  it.each([
    [null, undefined],
    [{}, undefined],
    [{ type: "percent" as const }, undefined],
    [{ value: 5 }, { value: 5 }],
    [
      { type: "percent" as const, value: 10 },
      { type: "percent", value: 10 },
    ],
  ])("shows an agency commission only with a numeric value (%j)", (agencyCommission, expected) => {
    const tour = mapTourPage({
      ...raw,
      selectedDeparture: { ...raw.selectedDeparture, agencyCommission },
    });
    expect(tour?.agencyCommission).toEqual(expected);
  });

  it.each([undefined, null])("keeps a hotel without a star rating (%s)", (stars) => {
    const tour = mapTourPage({
      ...raw,
      selectedDeparture: {
        ...raw.selectedDeparture,
        hotels: [
          hotel({
            title: "Unrated hotel",
            stars,
            gallery: [image("hotel.jpg")],
          } as PreviewHotel),
        ],
      },
    });

    expect(tour?.hotels).toHaveLength(1);
    expect(tour?.hotels?.[0]).toMatchObject({ title: "Unrated hotel" });
    expect(tour?.hotels?.[0]).not.toHaveProperty("stars");
  });

  it("keeps a hotel without a price, even when old data still has one", () => {
    const withOldPrice = {
      ...hotel({ title: "Hotel", gallery: [image("hotel.jpg")] }),
      price: 200,
    };
    const tour = mapTourPage({
      ...raw,
      selectedDeparture: {
        ...raw.selectedDeparture,
        hotels: [hotel({ title: "Unpriced hotel", gallery: [image("hotel.jpg")] }), withOldPrice],
      },
    });

    expect(tour?.hotels?.map((item) => item.title)).toEqual(["Unpriced hotel", "Hotel"]);
    expect(tour?.hotels?.[1]).not.toHaveProperty("price");
  });
});

it("renders an incomplete preview without a basic tour or CRM number", () => {
  const draft = mapTourPreview(
    preview({
      _id: "draft-date",
      title: "Saved draft title",
      dateRange: { startDate: "2027-05-03", endDate: "2027-05-07" },
      price: 700,
    }),
  );
  expect(draft?.missing).toEqual({
    title: false,
    duration: true,
    basic: true,
    date: false,
    crm: true,
    price: false,
  });
  expect(draft?.tour).toMatchObject({
    selectedDepartureId: "draft-date",
    title: "Saved draft title",
    crmNumber: "",
    tourDepartures: { "2027-05": [{ day: 3, price: 700, departureId: "draft-date" }] },
  });
});

it("preserves hotel videos and their resolved file assets in both public and preview mappings", () => {
  const videoHotel = hotel({
    title: "Hotel",
    gallery: [image("hotel.jpg")],
    shortDescription: [{ _type: "hotelYoutube", _key: "youtube", videoId: "dQw4w9WgXcQ" }],
    fullDescription: [
      {
        _type: "hotelVideoFile",
        _key: "file",
        asset: { _type: "reference", _ref: "file-video-mp4" },
        url: "https://cdn.sanity.io/files/project/production/video.mp4",
        mimeType: "video/mp4",
        size: 10,
        posterUrl: "https://cdn.sanity.io/images/project/production/poster.jpg",
      },
    ],
  });
  const departure = { ...raw.selectedDeparture, hotels: [videoHotel] };
  const publicHotel = mapTourPage({ ...raw, selectedDeparture: departure })?.hotels?.[0];
  const previewHotel = mapTourPreview(preview({ ...departure, basicTour }))?.tour.hotels?.[0];
  for (const mapped of [publicHotel, previewHotel]) {
    expect(mapped?.shortDescription).toEqual(videoHotel.shortDescription);
    expect(mapped?.fullDescription).toEqual(videoHotel.fullDescription);
  }
});
