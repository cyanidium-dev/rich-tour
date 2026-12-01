import "server-only";

export { mapTourPage, mapTourPreview } from "./model/mapTourPage";
export type { RawTourPage, RawPreviewDeparture } from "./model/mapTourPage";
export {
  mainTourCategoriesQuery,
  allActiveTourCategoriesQuery,
  basicToursQuery,
  basicTourBySlugQuery,
  tourQuery,
  tourDatesQuery,
  tourPageQuery,
  bookingDepartureQuery,
  previewTourDepartureQuery,
  publishedTourDepartureExistsQuery,
  allBasicSMARTToursQuery,
  hasBasicSMARTToursQuery,
  allBasicToursWithPromotionQuery,
  searchToursQuery,
} from "./api/queries";
export { getSmartTours, hasSmartTours } from "./api/smartTours";

export {
  getCountries,
  getMainTourCategories,
  getActiveTourCategories,
  getBasicTours,
  getSearchTours,
  getTourPage,
  getPromotionTours,
} from "./api/catalog";
export { getBookingDeparture } from "./api/bookingDeparture";
export { createTourPreviewReader } from "./api/preview";
