import { defineQuery } from "groq";

// Each page is a single document whose _id equals its type. A photo is projected with its CDN
// address and size; the site shows the photo from its code when either is missing.

export const homePageQuery = defineQuery(`*[_id == "homePage" && _type == "homePage"][0]{
  hero { title, text, image { asset->{ url, metadata { dimensions { width, height } } } } },
  tours { text },
  benefits {
    title,
    text,
    image { asset->{ url, metadata { dimensions { width, height } } } },
    stats[] { value, label },
    card { title, text, image { asset->{ url, metadata { dimensions { width, height } } } } },
    imageWide { asset->{ url, metadata { dimensions { width, height } } } }
  },
  smartTours { title, text, image { asset->{ url, metadata { dimensions { width, height } } } } },
  reviews { text },
  corporateService {
    subtitle,
    title,
    text,
    image { asset->{ url, metadata { dimensions { width, height } } } }
  }
}`);

export const aboutPageQuery = defineQuery(`*[_id == "aboutPage" && _type == "aboutPage"][0]{
  hero { title, text, image { asset->{ url, metadata { dimensions { width, height } } } } },
  mission {
    title,
    text,
    first { text, image { asset->{ url, metadata { dimensions { width, height } } } } },
    second { text, image { asset->{ url, metadata { dimensions { width, height } } } } }
  },
  team { text }
}`);

export const contactsPageQuery =
  defineQuery(`*[_id == "contactsPage" && _type == "contactsPage"][0]{
  hero { title, text, image { asset->{ url, metadata { dimensions { width, height } } } } },
  gallery {
    first { asset->{ url, metadata { dimensions { width, height } } } },
    second { asset->{ url, metadata { dimensions { width, height } } } },
    third { asset->{ url, metadata { dimensions { width, height } } } }
  }
}`);

export const corporatePageQuery =
  defineQuery(`*[_id == "corporatePage" && _type == "corporatePage"][0]{
  hero { title, text, image { asset->{ url, metadata { dimensions { width, height } } } } },
  offers {
    title,
    first {
      title,
      image { asset->{ url, metadata { dimensions { width, height } } } },
      imageMobile { asset->{ url, metadata { dimensions { width, height } } } }
    },
    second {
      title,
      image { asset->{ url, metadata { dimensions { width, height } } } },
      imageMobile { asset->{ url, metadata { dimensions { width, height } } } }
    },
    third {
      title,
      image { asset->{ url, metadata { dimensions { width, height } } } },
      imageMobile { asset->{ url, metadata { dimensions { width, height } } } }
    },
    fourth {
      title,
      image { asset->{ url, metadata { dimensions { width, height } } } },
      imageMobile { asset->{ url, metadata { dimensions { width, height } } } }
    }
  }
}`);

export const stepPageQuery = defineQuery(`*[_id == "stepPage" && _type == "stepPage"][0]{
  cta { title },
  newHorizons {
    title,
    text,
    image { asset->{ url, metadata { dimensions { width, height } } } }
  }
}`);
