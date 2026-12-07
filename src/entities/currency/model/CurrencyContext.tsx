"use client";

import type { ReactNode } from "react";
import { createContext, useContext, useEffect, useState } from "react";
import { z } from "zod";

import { useClientValue } from "@/shared/lib";

import { CURRENCY_REFRESH_MS, isValidRate } from "./rate";

type Currency = "EUR" | "USD";

// Each rate is checked by isValidRate; a response of another shape has no rates.
const ratesResponseSchema = z.object({ eur: z.unknown().optional(), usd: z.unknown().optional() });

type CurrencyContextType = {
  selected: Currency;
  loading: boolean;
  setSelected: (currency: Currency) => void;
  convert: (amount: number) => number;
  rate: number | null;
  usdRate: number | null;
};

const CurrencyContext = createContext<CurrencyContextType | null>(null);

const SELECTED_STORAGE_KEY = "selected_currency";
const RATE_STORAGE_KEY = "last_eur_uah_rate";
const USD_RATE_STORAGE_KEY = "last_usd_uah_rate";

function storedRate(key: string) {
  try {
    const value = Number(localStorage.getItem(key));
    return isValidRate(value) ? value : null;
  } catch {
    return null;
  }
}

const readStoredEurRate = () => storedRate(RATE_STORAGE_KEY);
const readStoredUsdRate = () => storedRate(USD_RATE_STORAGE_KEY);

function readStoredCurrency() {
  try {
    const value = localStorage.getItem(SELECTED_STORAGE_KEY);
    return value === "EUR" || value === "USD" ? value : null;
  } catch {
    return null;
  }
}

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const savedRate = useClientValue(readStoredEurRate, null);
  const savedUsdRate = useClientValue(readStoredUsdRate, null);
  const savedCurrency = useClientValue(readStoredCurrency, null);
  const [chosen, setChosen] = useState<Currency | null>(null);
  const [fetchedRate, setRate] = useState<number | null>(null);
  const [fetchedUsdRate, setUsdRate] = useState<number | null>(null);
  const preferred = chosen ?? savedCurrency ?? "EUR";
  const rate = fetchedRate ?? savedRate;
  const usdRate = fetchedUsdRate ?? savedUsdRate;
  const [loading, setLoading] = useState(true);
  const selected = preferred === "USD" && isValidRate(rate) && isValidRate(usdRate) ? "USD" : "EUR";

  const setSelected = (currency: Currency) => {
    if (currency === "USD" && (!isValidRate(rate) || !isValidRate(usdRate))) return;
    setChosen(currency);
    try {
      localStorage.setItem(SELECTED_STORAGE_KEY, currency);
    } catch {
      // Currency selection still works if browser storage is unavailable.
    }
  };

  useEffect(() => {
    let active = true;
    const refreshRate = async () => {
      try {
        const response = await fetch("/api/currency", { cache: "no-store" });
        if (!response.ok) throw new Error(`Currency API returned ${response.status}`);
        const data: unknown = await response.json();
        const rates = ratesResponseSchema.safeParse(data);
        const nextRate = rates.success ? rates.data.eur : undefined;
        const nextUsdRate = rates.success ? rates.data.usd : undefined;
        if (!isValidRate(nextRate) || !isValidRate(nextUsdRate)) {
          throw new Error("Currency API returned invalid rates");
        }
        if (active) {
          setRate(nextRate);
          setUsdRate(nextUsdRate);
          try {
            localStorage.setItem(RATE_STORAGE_KEY, String(nextRate));
            localStorage.setItem(USD_RATE_STORAGE_KEY, String(nextUsdRate));
          } catch {
            // The in-memory rate remains available for this visit.
          }
        }
      } catch (error) {
        console.error("Failed to fetch currency rates", error);
      } finally {
        if (active) setLoading(false);
      }
    };

    void refreshRate();
    const interval = setInterval(() => void refreshRate(), CURRENCY_REFRESH_MS);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const convert = (amount: number) => {
    if (selected === "EUR" || !isValidRate(rate) || !isValidRate(usdRate)) return amount;
    return Math.round((amount * rate * 100) / usdRate) / 100;
  };

  return (
    <CurrencyContext.Provider
      value={{
        selected,
        loading,
        setSelected,
        convert,
        rate,
        usdRate,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  if (!ctx) {
    throw new Error("useCurrency must be used inside CurrencyProvider");
  }
  return ctx;
}
