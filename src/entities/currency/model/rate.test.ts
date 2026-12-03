import { describe, expect, it, vi } from "vitest";

import { parsePrivatEurSale, parsePrivatSale, resolveCurrencyRate, resolveEurRate } from "./rate";

it("formats currency persistence failures without exposing secrets", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const save = vi
    .fn()
    .mockRejectedValue(
      new Error("Fixture storage failure", { cause: { token: "fixture-private-token" } }),
    );
  expect(
    await resolveEurRate(0, 49, async () => [{ ccy: "EUR", base_ccy: "UAH", sale: "50" }], save),
  ).toBe(50);
  expect(log.mock.calls[0]![1]).toEqual(expect.any(String));
  expect(String(log.mock.calls[0]![1])).not.toContain("fixture-private-token");
  log.mockRestore();
});

const bankResponse = [
  { ccy: "USD", base_ccy: "UAH", sale: "42.00" },
  { ccy: "EUR", base_ccy: "UAH", buy: "50.33000", sale: "51.02041" },
];

describe("EUR/UAH rate", () => {
  it("uses PrivatBank's EUR sale rate rather than its buy or USD rate", () => {
    expect(parsePrivatEurSale(bankResponse)).toBe(51.02041);
    expect(parsePrivatSale(bankResponse, "USD")).toBe(42);
  });

  it("adds a zero or fixed UAH markup per euro and saves a new bank rate", async () => {
    const save = vi.fn().mockResolvedValue(undefined);
    const fetchRates = vi.fn().mockResolvedValue(bankResponse);

    expect(await resolveEurRate(0, null, fetchRates, save)).toBe(51.02041);
    expect(await resolveEurRate(1.56, 50, fetchRates, save)).toBeCloseTo(52.58041);
    expect(save).toHaveBeenCalledWith(51.02041);
  });

  it("uses the shared saved rate when the bank fails or returns invalid data", async () => {
    const save = vi.fn();
    expect(
      await resolveEurRate(
        2,
        50,
        async () => {
          throw new Error("Bank unavailable");
        },
        save,
      ),
    ).toBe(52);
    expect(await resolveEurRate(0, 50, async () => [{ ccy: "EUR", sale: "0" }], save)).toBe(50);
    expect(save).not.toHaveBeenCalled();
  });

  it("rejects invalid bank data when no shared rate exists", async () => {
    await expect(resolveEurRate(0, null, async () => [], vi.fn())).rejects.toThrow();
    await expect(resolveEurRate(-1, 50, async () => bankResponse, vi.fn())).rejects.toThrow(
      "Invalid EUR markup",
    );
  });

  it("adds the USD markup and uses its own cached sale rate during an outage", async () => {
    const save = vi.fn().mockResolvedValue(undefined);
    expect(await resolveCurrencyRate("USD", 0.5, null, async () => bankResponse, save)).toBe(42.5);
    expect(save).toHaveBeenCalledWith(42);
    expect(
      await resolveCurrencyRate(
        "USD",
        0.5,
        41,
        async () => {
          throw new Error("Bank unavailable");
        },
        save,
      ),
    ).toBe(41.5);
    await expect(
      resolveCurrencyRate("USD", -1, 41, async () => bankResponse, save),
    ).rejects.toThrow("Invalid USD markup");
  });
});

it("skips bank rows of another shape and rejects a non-array response", () => {
  const rows = [null, "EUR", 7, { ccy: "EUR", base_ccy: "UAH", sale: "45.5" }];
  expect(parsePrivatSale(rows, "EUR")).toBe(45.5);
  expect(() => parsePrivatSale([null, { ccy: "EUR" }], "EUR")).toThrow(
    "EUR/UAH sale rate is missing",
  );
  expect(() => parsePrivatSale({ ccy: "EUR" }, "EUR")).toThrow("Invalid PrivatBank response");
});

it("reads the first matching bank row even when it has no sale rate", () => {
  const rows = [
    { ccy: "EUR", base_ccy: "UAH" },
    { ccy: "EUR", base_ccy: "UAH", sale: "45.5" },
  ];
  expect(() => parsePrivatSale(rows, "EUR")).toThrow("EUR/UAH sale rate is missing");
});
