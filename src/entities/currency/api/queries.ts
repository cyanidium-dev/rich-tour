import { defineQuery } from "groq";

export const currencySettingsQuery = defineQuery(`{
  "settings": *[_id == "siteSettings"][0]{eurMarkupUah, usdMarkupUah},
  "eurCache": *[_id == "privatEurRateCache"][0]{rate},
  "usdCache": *[_id == "privatUsdRateCache"][0]{rate}
}`);
