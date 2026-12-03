import type { BasicToursQueryResult } from "@/shared/api";
import type { PortableTextBlock } from "@/shared/lib";

import type { Category } from "./category";

export type { PortableTextBlock } from "@/shared/lib";

export type TourBenefitListItem = {
  text: string;
  sublist?: string[];
};

export type TourProgramListItem = {
  title?: string;
  content?: PortableTextBlock[];
  description?: string;
  sublist?: { title: string; description?: string }[];
};

export type InspirationItem = {
  text: string;
  images?:
    | {
        url: string;
        mobileUrl?: string | undefined;
        alt: string;
      }[]
    | undefined;
};

export type CalendarHotelPrice = {
  title: string;
  stars?: number | undefined;
  price: number;
  // Sanity returns null for an empty value; departure pricing reads null and undefined alike.
  earlyBookingPrice?: (number | null) | undefined;
  placementDescription?: (string | null) | undefined;
};

export type TourDepartureDay = {
  day: number;
  price?: number | undefined;
  status: string[];
  crmNumber: string;
  departureId: string;
  // Sanity returns null for an empty value; departure pricing reads null and undefined alike.
  earlyBookingPrice?: (number | null) | undefined;
  earlyBookingUntil?: (string | null) | undefined;
  hotels?: CalendarHotelPrice[];
};

export type TourDepartures = {
  [key: string]: TourDepartureDay[];
};

type TourListItem = BasicToursQueryResult[number];

/** A tour card from any list query: catalog, search, promotion or SMART tours. */
export type TourShortInfo = Omit<TourListItem, "categories" | "isOnPromo"> &
  Partial<Pick<TourListItem, "categories" | "isOnPromo">> & {
    category?: Category;
  };

export type HotelVideoFileBlock = {
  _type: "hotelVideoFile";
  url: string;
  mimeType: string;
  size: number;
  title?: string;
  posterUrl?: string;
} & PortableTextBlock;

export type HotelYoutubeBlock = {
  _type: "hotelYoutube";
  videoId: string;
  title?: string;
} & PortableTextBlock;

export type HotelVideoBlock = HotelVideoFileBlock | HotelYoutubeBlock;
export type HotelDescriptionBlock = PortableTextBlock | HotelVideoBlock;

export type TourHotel = {
  title: string;
  stars?: number | undefined;
  price: number;
  shortDescription: HotelDescriptionBlock[];
  fullDescription: HotelDescriptionBlock[];
  gallery: string[];
  galleryVariants?: { feature: string; thumb: string; card: string; modal: string }[];
};

export type TourPageImage = {
  url: string;
  mobileUrl?: string | undefined;
  alt: string;
};

export type Tour = {
  id: string;
  selectedDepartureId: string;
  crmNumber: string;
  slug: string;
  title: string;
  description: string;
  duration: number;
  category?: Category;
  earlyBooking: boolean;
  agencyCommission?: { type?: string; value: number } | undefined;
  heroImages: {
    main?: TourPageImage | undefined;
    left?: TourPageImage | undefined;
    right?: TourPageImage | undefined;
  };
  costImages: {
    short?: TourPageImage | undefined;
    tall?: TourPageImage | undefined;
  };
  benefits: {
    image?: TourPageImage | undefined;
    list: TourBenefitListItem[];
  };
  program: { url: string; list: TourProgramListItem[] };
  excursions?: { url: string; list: TourProgramListItem[] } | undefined;
  programUpload?: { url: string } | undefined;
  hotels?: TourHotel[];
  points: string[];
  includedInCost: string[];
  notIncludedInCost: string[];
  tourDepartures: TourDepartures;
  inspiration: InspirationItem[];
  additionalInfo?: string;
};
