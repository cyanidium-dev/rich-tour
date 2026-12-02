import "server-only";

import { getSanityTokenClient } from "@/shared/api/server";

import {
  previewTourDepartureQuery,
  publishedTourDepartureExistsQuery,
  tourDatesQuery,
} from "./queries";

export function createTourPreviewReader(token: string) {
  const client = getSanityTokenClient(token, { perspective: "drafts" });
  return {
    getDeparture(id: string) {
      return client.fetch(previewTourDepartureQuery, { id }, { cache: "no-store" });
    },
    isPublished(id: string) {
      return client
        .withConfig({ perspective: "raw" })
        .fetch(publishedTourDepartureExistsQuery, { id }, { cache: "no-store" });
    },
    getDates(tourBasicId: string) {
      return client.fetch(tourDatesQuery, { tourBasicId }, { cache: "no-store" });
    },
  };
}
