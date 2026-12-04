import { afterEach, beforeEach, expect, it, vi } from "vitest";

import {
  orderStatusFilterOptions,
  parseCrmOrders,
  prepareOrders,
  transformOrders,
} from "@/entities/order";

import { filterOrders } from "./filterOrders";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-04T10:00:00Z"));
});
afterEach(() => vi.useRealTimers());

it.each([
  ["35", "Нова заявка"],
  ["36", "Нова заявка"],
  ["47", "Повна оплата"],
])(
  "uses the dictionary label for known status %s even with a different CRM name",
  (statusid, label) => {
    expect(
      transformOrders(parseCrmOrders([{ id: 1, statusid, statusname: "Different CRM name" }]))[0]
        ?.status,
    ).toBe(label);
  },
);
it.each([42, 48, 84])("normalizes numeric status %s and places it in archive", (statusid) => {
  const orders = parseCrmOrders([
    { id: 1, statusid, customfields: { Datazakinchennyaturu: { value: "2030-12-04" } } },
  ]);
  expect(orders[0]?.statusid).toBe(String(statusid));
  expect(prepareOrders(orders, "archive")).toHaveLength(1);
  expect(prepareOrders(orders, "active")).toHaveLength(0);
});
it("keeps numeric status 47 with a future end date active", () => {
  const orders = parseCrmOrders([
    { id: 1, statusid: 47, customfields: { Datazakinchennyaturu: { value: "2030-12-04" } } },
  ]);
  expect(orders[0]?.statusid).toBe("47");
  expect(prepareOrders(orders, "archive")).toHaveLength(0);
  expect(prepareOrders(orders, "active")).toHaveLength(1);
});
it.each([
  [{ id: 1, statusid: "999", statusname: "CRM label" }, "CRM label"],
  [{ id: 1, statusid: "999" }, "Статус CRM #999"],
  [{ id: 1 }, "Невідомий статус"],
] as const)("keeps fallback names for %j", (order, label) => {
  expect(transformOrders(parseCrmOrders([order]))[0]?.status).toBe(label);
});
it("has one new-order filter in dictionary order and finds both 35 and 36", () => {
  expect(orderStatusFilterOptions.filter(({ key }) => key === "Нова заявка")).toHaveLength(1);
  const rows = transformOrders(
    parseCrmOrders([
      { id: 1, statusid: 35 },
      { id: 2, statusid: "36" },
      { id: 3, statusid: "47" },
    ]),
  );
  const filters = {
    search: "",
    agentId: null,
    status: "Нова заявка",
    hasDebt: null,
    period: { from: null, to: null },
  };
  expect(filterOrders(rows, filters).map(({ id }) => id)).toEqual([1, 2]);
});
it("normalizes an absent or null status to no code", () => {
  expect(
    parseCrmOrders([{ id: 1, statusid: null }, { id: 2 }]).map(({ statusid }) => statusid),
  ).toEqual([undefined, undefined]);
});
