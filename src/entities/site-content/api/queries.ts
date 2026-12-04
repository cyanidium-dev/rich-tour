import { defineQuery } from "groq";

export const allFaqQuery = defineQuery(`*[_type == "faq"] | order(_updatedAt desc, _id asc) {
  _id,
  title,
  text,
}`);

export const allDocQuery = defineQuery(`*[_type == "doc"] | order(publishedAt desc) {
  _id,
  name,
  doc {
    asset->{
      url
    }
  }
}`);

export const allTeamQuery = defineQuery(`*[_type == "team"] | order(_updatedAt desc, _id asc) {
  _id,
  name,
  role,
  instagram,
  telegram,
  tiktok,
  photo {
    asset->{
      url
    }
  }
}`);

export const siteSettingsQuery = defineQuery(`*[_type == "siteSettings"][0]{
  agentContract {
    asset->{
      url
    }
  },
  touristContract {
    asset->{
      url
    }
  },
  allDocuments {
    asset->{
      url
    }
  },
  telegram
}`);

export const siteContactsQuery =
  defineQuery(`*[_id == "siteSettings" && _type == "siteSettings"][0].contacts{
  address,
  map,
  phone_1,
  phone_2,
  phone_3,
  email,
  working,
  weekend,
  instagram,
  facebook
}`);
