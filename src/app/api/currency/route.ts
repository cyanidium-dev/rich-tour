import { NextResponse } from "next/server";

import { formatErrorDetails } from "@/shared/lib";
import { CURRENCY_REFRESH_MS, resolveCurrencyRate } from "@/entities/currency";
import { createCurrencyRateSaver, getCurrencyDocuments } from "@/entities/currency/server";

const PRIVAT_RATES_URL = "https://api.privatbank.ua/p24api/pubinfo?exchange&json&coursid=11";

export async function GET() {
  try {
    const token = process.env.SANITY_API_TOKEN;
    if (!token) throw new Error("SANITY_API_TOKEN is required for currency rate caching");

    const saveRate = createCurrencyRateSaver(token);
    const documents = await getCurrencyDocuments();
    const bankRates = fetch(PRIVAT_RATES_URL, {
      next: { revalidate: CURRENCY_REFRESH_MS / 1000 },
    }).then(async (response): Promise<unknown> => {
      if (!response.ok) throw new Error(`PrivatBank returned ${response.status}`);
      const data: unknown = await response.json();
      return data;
    });
    const [eur, usd] = await Promise.all([
      resolveCurrencyRate(
        "EUR",
        documents.settings?.eurMarkupUah,
        documents.eurCache?.rate,
        () => bankRates,
        saveRate("privatEurRateCache"),
      ),
      resolveCurrencyRate(
        "USD",
        documents.settings?.usdMarkupUah,
        documents.usdCache?.rate,
        () => bankRates,
        saveRate("privatUsdRateCache"),
      ),
    ]);

    return NextResponse.json({ eur, usd }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Currency API error:", formatErrorDetails(error));
    return NextResponse.json(
      { error: "Currency rates are unavailable" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
