import { pageImage, pageText } from "@/shared/lib";
import type { CorporatePageContent } from "@/entities/site-content";

import { offersFallback } from "./content";

export type OffersSource = CorporatePageContent["offers"] | undefined;

type Place = "first" | "second" | "third" | "fourth";

/** The four offers in their fixed places, each field from Sanity or from the page's own offer. */
export function corporateOffers(offers: OffersSource) {
  const offer = (place: Place) => {
    const own = offersFallback[place];
    const source = offers?.[place];
    return {
      title: pageText(source?.title, own.title),
      image: pageImage(source?.image, own.image),
      imageMobile: pageImage(source?.imageMobile, own.imageMobile),
    };
  };
  return {
    first: offer("first"),
    second: offer("second"),
    third: offer("third"),
    fourth: offer("fourth"),
  };
}
