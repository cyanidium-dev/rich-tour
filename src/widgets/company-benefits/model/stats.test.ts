import { expect, it } from "vitest";

import { benefitStats } from "./stats";

const own = [
  { value: "14+", label: "Років" },
  { value: "170+", label: "Міст" },
  { value: "700+", label: "Турів" },
];
const ownStats = own.map(({ value, label }) => ({ value, description: label }));

it("uses three valid counters from Sanity", () => {
  expect(
    benefitStats(
      [
        { value: " 15+ ", label: "Роки" },
        { value: "200", label: "Міста" },
        { value: "999999 км", label: "Шлях" },
      ],
      own,
    ),
  ).toEqual([
    { value: "15+", description: "Роки" },
    { value: "200", description: "Міста" },
    { value: "999999 км", description: "Шлях" },
  ]);
});

it.each([
  ["no document", null],
  ["no counters", []],
  ["null counters", [null, null, null]],
])("keeps the page's own counters with %s", (_, stats) => {
  expect(benefitStats(stats, own)).toEqual(ownStats);
});

it.each([
  ["no number", { value: "багато", label: "Міст" }],
  ["a suffix before the number", { value: "+200", label: "Міст" }],
  ["seven digits", { value: "1000000", label: "Міст" }],
  ["a blank value", { value: "  ", label: "Міст" }],
  ["a blank label", { value: "200", label: " " }],
  ["a missing label", { value: "200", label: null }],
])("keeps the page's own counter at its place for %s", (_, stat) => {
  expect(benefitStats([{ value: "15+", label: "Роки" }, stat], own)).toEqual([
    { value: "15+", description: "Роки" },
    ownStats[1],
    ownStats[2],
  ]);
});

it("ignores counters beyond the third", () => {
  const stats = [...own, { value: "1", label: "Зайвий" }];
  expect(benefitStats(stats, own)).toHaveLength(3);
});
