import { defineQuery } from "groq";

export const mainTourCategoriesQuery =
  defineQuery(`*[_type == "tour-category" && main == true] | order(publishedAt desc)[0...5] {
  _id,
  title,
  image {
    displayCrops,
    asset->{
      url
    }
  }
}`);

export const allActiveTourCategoriesQuery =
  defineQuery(`*[_type == "tour-category" && active == true] | order(publishedAt desc) {
  _id,
  title,
  image {
    displayCrops,
    asset->{
      url
    }
  }
}`);

export const basicToursQuery = defineQuery(`*[
  _type == "tour-basic" &&
  ($categoryId == null || $categoryId in categories[]._ref) &&
  count(*[
    _type == "tour-to-date" &&
    basic._ref == ^._id &&
    dateTime(dateRange.startDate + "T23:59:59Z") >= dateTime(now())
  ]) > 0
] | order(_updatedAt desc) {
  _id,
  title,
  slug,
  description,
  categories,
  duration,
  earlyBooking,
  "isOnPromo": count(*[
    _type == "tour-to-date" &&
    basic._ref == ^._id &&
    promotion == true &&
    dateTime(dateRange.startDate + "T23:59:59Z") >= dateTime(now())
  ]) > 0,
  image {
    displayCrops,
    asset->{
      url
    }
  }
}`);

export const basicTourBySlugQuery =
  defineQuery(`*[_type == "tour-basic" && slug.current == $slug][0] {
 _id,
 title,
 slug,
 description,
  categories,
  duration,
  image {
    displayCrops,
    asset->{
      url
    }
  }
}`);

// An image inside rich text: its file URL and size for next/image, the Studio crop and alt text.
const richTextImageProjection = `_type == "image" => {
    alt,
    crop,
    hotspot,
    "asset": asset->{ url, metadata { dimensions { width, height } } }
  }`;

const richTextProjection = `[]{
  ...,
  ${richTextImageProjection}
}`;

const hotelDescriptionProjection = `[]{
  ...,
  _type == "hotelVideoFile" => {
    "url": asset->url,
    "mimeType": asset->mimeType,
    "size": asset->size,
    "posterUrl": poster.asset->url
  },
  ${richTextImageProjection}
}`;

const programSectionsProjection = `[]{
  ...,
  content${richTextProjection}
}`;

export const tourQuery =
  defineQuery(`*[_type == "tour-to-date" && basic._ref == $tourBasicId] | order(dateRange.startDate asc)[0] {
_id,
title,
dateRange,
guaranteed,
hot,
crmNumber,
agencyCommission,
discount,
specialPrice,
tourInRecruitment,
availability,
 hotels[]{
    title,
    stars,
    price,
    shortDescription${hotelDescriptionProjection},
    fullDescription${hotelDescriptionProjection},
    gallery[]{
      asset->{url}, displayCrops
    }
  },
additionalConditions,
heroMainImage { "url": asset->url, displayCrops },
heroLeftImage { "url": asset->url, displayCrops },
heroRightImage { "url": asset->url, displayCrops },
benefitsImage { "url": asset->url, displayCrops },
costShortImage { "url": asset->url, displayCrops },
costTallImage { "url": asset->url, displayCrops },
  programUpload {
    "url": asset->url,
    originalFilename,
    mimeType
  },
  benefits,
  sections${programSectionsProjection},
  excursions${programSectionsProjection},
  route,
  includes,
  unincludes,
  inspiration,
}`);

const calendarPricingProjection = `
    earlyBookingPrice,
    earlyBookingUntil,
    hotels[]{title, stars, price, earlyBookingPrice, placementDescription},
`;

export const tourDatesQuery =
  defineQuery(`*[_type == "tour-to-date" && basic._ref == $tourBasicId && dateTime(dateRange.startDate + "T23:59:59Z") >= dateTime(now())] | order(dateRange.startDate asc) {
    _id,
    crmNumber,
    dateRange,
    price,
    ${calendarPricingProjection}
    availability,
    guaranteed,
    hot,
    discount,
    specialPrice,
    tourInRecruitment,
}`);

export const bookingDepartureQuery = defineQuery(`*[
  _type == "tour-to-date" &&
  (
    (defined($departureId) && _id == $departureId) ||
    (!defined($departureId) && crmNumber == $crmNumber && dateRange.startDate == $startDate)
  )
][0]{
  _id,
  crmNumber,
  "startDate": dateRange.startDate,
  price,
  availability
}`);

export const tourPageQuery = defineQuery(`*[_type == "tour-basic" && slug.current == $slug][0]{
  _id,
  title,
  slug,
  description,
  duration,
  earlyBooking,
  image { asset->{ url }, displayCrops },
  "departures": *[
    _type == "tour-to-date" &&
    basic._ref == ^._id &&
    dateTime(dateRange.startDate + "T23:59:59Z") >= dateTime(now())
  ] | order(dateRange.startDate asc) {
    _id,
    crmNumber,
    dateRange,
    price,
    ${calendarPricingProjection}
    availability,
    guaranteed,
    hot,
    discount,
    specialPrice,
    tourInRecruitment
  },
  "selectedDeparture": *[
    _type == "tour-to-date" &&
    basic._ref == ^._id &&
    (
      (defined($departureId) && _id == $departureId) ||
      (!defined($departureId) && dateTime(dateRange.startDate + "T23:59:59Z") >= dateTime(now()))
    )
  ] | order(dateRange.startDate asc)[0] {
    _id,
    title,
    dateRange,
    guaranteed,
    hot,
    crmNumber,
    agencyCommission,
    discount,
    specialPrice,
    tourInRecruitment,
    availability,
    hotels[]{
      title,
      stars,
      price,
      shortDescription${hotelDescriptionProjection},
      fullDescription${hotelDescriptionProjection},
      gallery[]{ "url": asset->url, displayCrops }
    },
    additionalConditions,
    heroMainImage { "url": asset->url, displayCrops },
    heroLeftImage { "url": asset->url, displayCrops },
    heroRightImage { "url": asset->url, displayCrops },
    benefitsImage { "url": asset->url, displayCrops },
    costShortImage { "url": asset->url, displayCrops },
    costTallImage { "url": asset->url, displayCrops },
    programUpload { "url": asset->url, originalFilename, mimeType },
    benefits,
    sections${programSectionsProjection},
    excursions${programSectionsProjection},
    route,
    includes,
    unincludes,
    inspiration[]{
      title,
      description,
      image { "url": asset->url, displayCrops }
    }
  }
}`);

export const previewTourDepartureQuery = defineQuery(`*[_type == "tour-to-date" && _id == $id][0]{
  _id,
  "basicId": basic._ref,
  "basicTour": basic->{
    _id, title, slug, description, duration, earlyBooking,
    image { asset->{ url }, displayCrops }
  },
  title,
  crmNumber,
  dateRange,
  price,
  earlyBookingPrice,
  earlyBookingUntil,
  availability,
  guaranteed,
  hot,
  agencyCommission,
  discount,
  specialPrice,
  tourInRecruitment,
  hotels[]{
    title, stars, price, earlyBookingPrice, placementDescription,
    shortDescription${hotelDescriptionProjection},
    fullDescription${hotelDescriptionProjection},
    gallery[]{ "url": asset->url, displayCrops }
  },
  additionalConditions,
  heroMainImage { "url": asset->url, displayCrops },
  heroLeftImage { "url": asset->url, displayCrops },
  heroRightImage { "url": asset->url, displayCrops },
  benefitsImage { "url": asset->url, displayCrops },
  costShortImage { "url": asset->url, displayCrops },
  costTallImage { "url": asset->url, displayCrops },
  programUpload { "url": asset->url, originalFilename, mimeType },
  benefits,
  sections${programSectionsProjection},
  excursions${programSectionsProjection},
  route,
  includes,
  unincludes,
  inspiration[]{
    title, description, image { "url": asset->url, displayCrops }
  }
}`);

export const publishedTourDepartureExistsQuery = defineQuery(
  `count(*[_type == "tour-to-date" && _id == $id]) > 0`,
);

const activeSMARTToursFilter = `
  _type == "tour-basic" &&
  "53499507-30ed-4085-b861-f34fc0749408" in categories[]._ref &&
  count(*[
    _type == "tour-to-date" &&
    basic._ref == ^._id &&
    dateRange.startDate >= $today
  ]) > 0
`;

export const hasBasicSMARTToursQuery = defineQuery(`count(*[${activeSMARTToursFilter}]) > 0`);

export const allBasicSMARTToursQuery = defineQuery(`*[
  ${activeSMARTToursFilter}
] | order(_updatedAt desc) {
  _id,
  title,
  slug,
  description,
  categories,
  duration,
  earlyBooking,
  image {
    displayCrops,
    asset->{
      url
    }
  }
}`);

export const allBasicToursWithPromotionQuery = defineQuery(`*[
  _type == "tour-basic" &&
  _id in *[
    _type == "tour-to-date" &&
    promotion == true &&
    dateTime(dateRange.startDate + "T23:59:59Z") >= dateTime(now())
  ].basic._ref
] | order(_updatedAt desc) {
  _id,
  title,
  slug,
  description,
  duration,
  earlyBooking,
  "isOnPromo": true,
  image {
    displayCrops,
    asset->{
      url
    }
  }
}`);

export const searchToursQuery = defineQuery(`*[
  _type == "tour-basic" &&
  ($countryId == null || $countryId in countries[]._ref) &&
  count(*[
    _type == "tour-to-date" &&
    basic._ref == ^._id &&
    dateTime(dateRange.startDate + "T23:59:59Z") >= dateTime(now()) &&
    ($monthPattern == null || dateRange.startDate match $monthPattern)
  ]) > 0
] | order(_updatedAt desc) {
  _id,
  title,
  slug,
  description,
  duration,
  earlyBooking,
  "isOnPromo": count(*[
    _type == "tour-to-date" &&
    basic._ref == ^._id &&
    promotion == true &&
    dateTime(dateRange.startDate + "T23:59:59Z") >= dateTime(now())
  ]) > 0,
  image { asset->{ url }, displayCrops }
}`);

export const allCountriesQuery = defineQuery(`*[_type == "country"] | order(title asc) {
  _id,
  title,
}`);
