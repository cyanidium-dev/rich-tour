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
        { value: "15+", label: " Роки " },
        { value: "200", label: "Міста" },
        { value: "999999 км", label: "Шлях" },
      ],
      own,
    ),
  ).toEqual([
    { value: "15+", description: " Роки " },
    { value: "200", description: "Міста" },
    { value: "999999 км", description: "Шлях" },
  ]);
});

it.each([
  ["no document", null],
  ["no counters", []],
  ["null counters", [null, null, null]],
  ["counters of another type", [17, "15+", { value: 1 }]],
])("keeps the page's own counters with %s", (_, stats) => {
  expect(benefitStats(stats as never, own)).toEqual(ownStats);
});

it.each([
  ["no number", "багато"],
  ["a suffix before the number", "+200"],
  ["seven digits", "1000000"],
  ["a blank value", "  "],
  // Studio refuses spaces around the number with the same rule, so the site does not trim them.
  ["spaces around the number", " 15+ "],
  ["a missing value", null],
  ["a number instead of text", 17],
])("keeps the page's own value but the Sanity label for %s", (_, value) => {
  expect(
    benefitStats(
      [
        { value: "15+", label: "Роки" },
        { value, label: "Міста" },
      ],
      own,
    ),
  ).toEqual([
    { value: "15+", description: "Роки" },
    { value: "170+", description: "Міста" },
    ownStats[2],
  ]);
});

it.each([
  ["a blank label", " "],
  ["a missing label", null],
  ["a number instead of text", 17],
])("keeps the page's own label but the Sanity value for %s", (_, label) => {
  expect(
    benefitStats(
      [
        { value: "15+", label: "Роки" },
        { value: "200", label },
      ],
      own,
    ),
  ).toEqual([
    { value: "15+", description: "Роки" },
    { value: "200", description: "Міст" },
    ownStats[2],
  ]);
});

it("ignores counters beyond the third", () => {
  const stats = [...own, { value: "1", label: "Зайвий" }];
  expect(benefitStats(stats, own)).toHaveLength(3);
});
