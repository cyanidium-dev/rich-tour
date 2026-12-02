import { z } from "zod";

import { formatErrorDetails } from "@/shared/lib";

export const CURRENCY_REFRESH_MS = 15 * 60 * 1000;

export function isValidRate(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

type BankCurrency = "EUR" | "USD";

// A PrivatBank rate row; rows of another shape are skipped, as before.
// zod 4 treats a missing key as an error even for z.unknown(), so each field is optional.
const privatRowSchema = z.object({
  ccy: z.unknown().optional(),
  base_ccy: z.unknown().optional(),
  sale: z.unknown().optional(),
});

export function parsePrivatSale(payload: unknown, currency: BankCurrency): number {
  const rows = z.array(z.unknown()).safeParse(payload);
  if (!rows.success) throw new Error("Invalid PrivatBank response");

  const row = rows.data
    .map((item) => privatRowSchema.safeParse(item))
    .find((item) => item.success && item.data.ccy === currency && item.data.base_ccy === "UAH");
  const rawSale = row?.success ? row.data.sale : undefined;
  if (typeof rawSale !== "string" && typeof rawSale !== "number") {
    throw new Error(`${currency}/UAH sale rate is missing`);
  }

  const sale = Number(rawSale);
  if (!isValidRate(sale)) throw new Error(`Invalid ${currency}/UAH sale rate`);
  return sale;
}

export function parsePrivatEurSale(payload: unknown): number {
  return parsePrivatSale(payload, "EUR");
}

export function parseMarkup(value: unknown, currency: BankCurrency = "EUR"): number {
  if (value === undefined || value === null) return 0;
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new Error(`Invalid ${currency} markup`);
  }
  return value;
}

export async function resolveCurrencyRate(
  currency: BankCurrency,
  markup: unknown,
  cachedSale: unknown,
  fetchBankRates: () => Promise<unknown>,
  saveSale: (sale: number) => Promise<unknown>,
): Promise<number> {
  const markupUah = parseMarkup(markup, currency);
  let sale: number;

  try {
    sale = parsePrivatSale(await fetchBankRates(), currency);
  } catch (error) {
    if (!isValidRate(cachedSale)) throw error;
    return cachedSale + markupUah;
  }

  if (sale !== cachedSale) {
    try {
      await saveSale(sale);
    } catch (error) {
      console.error(`Failed to save PrivatBank ${currency} rate:`, formatErrorDetails(error));
    }
  }

  return sale + markupUah;
}

export function resolveEurRate(
  markup: unknown,
  cachedSale: unknown,
  fetchBankRates: () => Promise<unknown>,
  saveSale: (sale: number) => Promise<unknown>,
): Promise<number> {
  return resolveCurrencyRate("EUR", markup, cachedSale, fetchBankRates, saveSale);
}
