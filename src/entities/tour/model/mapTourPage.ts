import type { PreviewTourDepartureQueryResult, TourPageQueryResult } from "@/shared/api";

import { tourImageUrl, type TourImageSource } from "./tourImageUrl";
import type {
  InspirationItem,
  PortableTextBlock,
  Tour,
  TourBenefitListItem,
  TourDepartures,
  TourHotel,
  TourProgramListItem,
} from "./types";

type RawTextBlock = Partial<PortableTextBlock>;

type TourPageDocument = NonNullable<TourPageQueryResult>;
type Departure = TourPageDocument["departures"][number];
type SelectedDeparture = NonNullable<TourPageDocument["selectedDeparture"]>;
type Hotel = NonNullable<SelectedDeparture["hotels"]>[number];

/** The tour page fields the mapper reads; a preview builds the same shape from a draft departure. */
export type TourPageSource = Pick<
  TourPageDocument,
  "title" | "description" | "duration" | "departures" | "selectedDeparture"
> & {
  slug: Pick<TourPageDocument["slug"], "current">;
  // Boolean() reads a missing preview basic tour (undefined) like null.
  earlyBooking?: TourPageDocument["earlyBooking"] | undefined;
};

type PreviewDepartureDocument = NonNullable<PreviewTourDepartureQueryResult>;

/** A draft departure may not link a basic tour yet; the reference then resolves to null. */
export type TourPreviewDeparture = Omit<PreviewDepartureDocument, "basicTour"> & {
  basicTour: PreviewDepartureDocument["basicTour"] | null;
};

function blockText(block: RawTextBlock) {
  return (block.children ?? [])
    .map((child) => child.text ?? "")
    .join("")
    .trim();
}

// Sanity returns null for an empty block field; `?? []` reads null and undefined alike.
function blocksToStrings(blocks: RawTextBlock[] | null | undefined) {
  return (blocks ?? []).map(blockText).filter(Boolean);
}

function mapBenefits(blocks: RawTextBlock[] | null): TourBenefitListItem[] {
  const result: TourBenefitListItem[] = [];

  for (const block of blocks ?? []) {
    const text = blockText(block);
    if (!text) continue;

    // Items are objects, so the last item exists exactly when the list is not empty.
    const parent = result[result.length - 1];
    if ((block.level ?? 1) > 1 && parent) {
      parent.sublist = [...(parent.sublist ?? []), text];
    } else {
      result.push({ text });
    }
  }

  return result;
}

type ProgramSection = NonNullable<SelectedDeparture["sections"]>[number];

/** The projection returns null for a section without text; such a section keeps no content, as before. */
function mapProgramSections(sections: ProgramSection[] | null): TourProgramListItem[] {
  return (sections ?? []).map(({ content, ...section }) =>
    content ? { ...section, content } : section,
  );
}

function mapDepartures(departures: Departure[]): TourDepartures {
  const result: TourDepartures = {};

  for (const departure of departures) {
    const startDate = departure.dateRange?.startDate;
    if (!startDate || !departure.crmNumber) continue;

    const [year, month, day] = startDate.split("-");
    if (!year || !month || !day) continue;

    const monthKey = `${year}-${month}`;
    const status = [
      departure.availability ?? "available",
      ...(departure.guaranteed ? ["guaranteed"] : []),
      ...(departure.hot ? ["hot"] : []),
      ...(departure.discount ? ["discount"] : []),
      ...(departure.specialPrice ? ["specialPrice"] : []),
      ...(departure.tourInRecruitment ? ["tourInRecruitment"] : []),
    ];
    const item = {
      day: Number(day),
      price: departure.price,
      earlyBookingPrice: departure.earlyBookingPrice,
      earlyBookingUntil: departure.earlyBookingUntil,
      hotels: (departure.hotels ?? []).flatMap((hotel) =>
        hotel.title &&
        typeof hotel.price === "number" &&
        Number.isFinite(hotel.price) &&
        hotel.price >= 0
          ? [
              {
                title: hotel.title,
                stars: hotel.stars ?? undefined,
                price: hotel.price,
                earlyBookingPrice: hotel.earlyBookingPrice,
                placementDescription: hotel.placementDescription,
              },
            ]
          : [],
      ),
      status,
      crmNumber: departure.crmNumber,
      departureId: departure._id,
    };
    result[monthKey] = [...(result[monthKey] ?? []), item];
  }

  return result;
}

function mapHotel(hotel: Hotel): TourHotel | undefined {
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- A Sanity hotel entry can be incomplete or absent.
  if (!hotel?.title) return undefined;
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- Older Sanity hotels can omit the price.
  if (hotel.price === undefined) return undefined;
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- The Sanity hotel document can omit the gallery.
  const galleryVariants = (hotel.gallery ?? []).flatMap((image) => {
    const feature = tourImageUrl(image, "feature");
    if (!feature) return [];
    return [
      {
        feature,
        thumb: tourImageUrl(image, "thumb") ?? feature,
        card: tourImageUrl(image, "card") ?? feature,
        modal: tourImageUrl(image, "modal") ?? feature,
      },
    ];
  });

  return {
    title: hotel.title,
    ...(hotel.stars != null ? { stars: hotel.stars } : {}),
    price: hotel.price,
    shortDescription: hotel.shortDescription ?? [],
    fullDescription: hotel.fullDescription ?? [],
    gallery: galleryVariants.map((image) => image.feature),
    galleryVariants,
  };
}

function mapInspiration(items: SelectedDeparture["inspiration"]): InspirationItem[] {
  return (items ?? []).map((item, index) => ({
    text: item.description || item.title || "",
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- The Sanity inspiration item may be missing its image.
    images: item.image?.url
      ? [
          {
            url:
              tourImageUrl(item.image, index === 2 ? "desktopShort" : "desktopTall") ??
              item.image.url,
            mobileUrl: tourImageUrl(item.image, index === 0 ? "mobileTall" : "mobileShort"),
            alt: item.title || "Tour image",
          },
        ]
      : undefined,
  }));
}

// The Studio does not require the commission fields; a commission without a numeric value is not shown.
function mapCommission(commission: SelectedDeparture["agencyCommission"]) {
  const value = commission?.value;
  return commission && typeof value === "number" ? { ...commission, value } : undefined;
}

export function mapTourPage(raw: TourPageSource): Tour | null {
  const departure = raw.selectedDeparture;
  if (!departure?.crmNumber) return null;

  const pageImage = (image: TourImageSource | null, desktop: string, mobile?: string) => {
    const url = tourImageUrl(image, desktop);
    return url
      ? {
          url,
          mobileUrl: mobile ? (tourImageUrl(image, mobile) ?? url) : undefined,
          alt: raw.title,
        }
      : undefined;
  };

  return {
    id: departure._id,
    selectedDepartureId: departure._id,
    crmNumber: departure.crmNumber,
    slug: raw.slug.current,
    title: departure.title || raw.title,
    description: raw.description,
    duration: raw.duration,
    earlyBooking: Boolean(raw.earlyBooking),
    agencyCommission: mapCommission(departure.agencyCommission),
    heroImages: {
      main: pageImage(departure.heroMainImage, "heroDesktop", "heroMobile"),
      left: pageImage(departure.heroLeftImage, "heroLeft", "mobile"),
      right: pageImage(departure.heroRightImage, "heroRight", "mobile"),
    },
    costImages: {
      short: pageImage(departure.costShortImage, "costShort"),
      tall: pageImage(departure.costTallImage, "costTall"),
    },
    benefits: {
      image: pageImage(departure.benefitsImage, "benefits", "benefitsMobile"),
      list: mapBenefits(departure.benefits),
    },
    program: {
      url: departure.programUpload?.url ?? "",
      list: mapProgramSections(departure.sections),
    },
    excursions: departure.excursions?.length
      ? { url: "", list: mapProgramSections(departure.excursions) }
      : undefined,
    programUpload: departure.programUpload?.url ? { url: departure.programUpload.url } : undefined,
    hotels: (departure.hotels ?? []).flatMap((hotel) => {
      const mapped = mapHotel(hotel);
      return mapped ? [mapped] : [];
    }),
    points: blocksToStrings(departure.route),
    includedInCost: blocksToStrings(departure.includes),
    notIncludedInCost: blocksToStrings(departure.unincludes),
    tourDepartures: mapDepartures(raw.departures),
    inspiration: mapInspiration(departure.inspiration),
    additionalInfo: blocksToStrings(departure.additionalConditions).join("\n"),
  };
}

export function mapTourPreview(departure: TourPreviewDeparture, departures: Departure[] = []) {
  const basic = departure.basicTour;
  const previewCrmNumber = "preview-only";
  const withCrm = (item: Departure) => ({
    ...item,
    crmNumber: item.crmNumber || previewCrmNumber,
  });
  const allDepartures = departures.some((item) => item._id === departure._id)
    ? departures.map((item) => withCrm(item._id === departure._id ? departure : item))
    : [...departures.map(withCrm), withCrm(departure)];
  const mapped = mapTourPage({
    title: basic?.title || departure.title || "Назву туру ще не додано",
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- A Sanity draft may be missing its slug.
    slug: { current: basic?.slug?.current || "" },
    description: basic?.description || "",
    duration: basic?.duration || 0,
    earlyBooking: basic?.earlyBooking,
    departures: allDepartures,
    selectedDeparture: { ...departure, crmNumber: departure.crmNumber || previewCrmNumber },
  });
  if (!mapped) return null;

  return {
    tour: { ...mapped, crmNumber: departure.crmNumber || "" },
    missing: {
      title: !basic?.title && !departure.title,
      duration: !basic?.duration,
      basic: !basic,
      date: !departure.dateRange?.startDate,
      crm: !departure.crmNumber,
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- A Sanity departure draft may be missing its price.
      price: departure.price === undefined,
    },
  };
}
