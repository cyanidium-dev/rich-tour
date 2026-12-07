// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";

import { CurrencyProvider, useCurrency } from "./CurrencyContext";

function Price() {
  const { selected, rate, usdRate } = useCurrency();
  return <div data-testid="currency">{`${selected} ${rate ?? "none"} ${usdRate ?? "none"}`}</div>;
}

const provider = (
  <CurrencyProvider>
    <Price />
  </CurrencyProvider>
);

function saveUsd() {
  localStorage.setItem("selected_currency", "USD");
  localStorage.setItem("last_eur_uah_rate", "50");
  localStorage.setItem("last_usd_uah_rate", "40");
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

it("renders EUR without a rate on the server even when USD was stored", () => {
  saveUsd();
  expect(renderToString(provider)).toContain("EUR none none");
});

it("restores both rates and the chosen currency from storage", () => {
  saveUsd();
  vi.stubGlobal("fetch", () => new Promise<Response>(() => {}));
  render(provider);
  expect(screen.getByTestId("currency").textContent).toBe("USD 50 40");
});

it("replaces stored rates with the API response", async () => {
  saveUsd();
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {});
  const response = Promise.withResolvers<Response>();
  vi.stubGlobal("fetch", () => response.promise);
  render(provider);
  await act(async () => response.resolve(Response.json({ eur: 51, usd: 42 })));
  expect(screen.getByTestId("currency").textContent).toBe("USD 51 42");
});

it("loads rates when the browser blocks storage", async () => {
  vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
    throw new Error("storage unavailable");
  });
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ eur: 51, usd: 42 })));
  render(provider);
  await waitFor(() => expect(screen.getByTestId("currency").textContent).toBe("EUR 51 42"));
});
