export const currencySettingsQuery = `{
  "settings": *[_id == "siteSettings"][0]{eurMarkupUah, usdMarkupUah},
  "eurCache": *[_id == "privatEurRateCache"][0]{rate},
  "usdCache": *[_id == "privatUsdRateCache"][0]{rate}
}`;

export const allCountriesQuery = `*[_type == "country"] | order(title asc) {
  _id,
  title,
}`;
