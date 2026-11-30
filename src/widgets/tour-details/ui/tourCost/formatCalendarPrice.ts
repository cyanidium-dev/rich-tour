export function formatCalendarPrice(
  price: number,
  currency: "EUR" | "USD",
  convert: (price: number) => number,
) {
  return `${Math.ceil(convert(price))}${currency === "EUR" ? "€" : "$"}`;
}
