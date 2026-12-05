import { TZDate } from "react-day-picker";
import { expect, it } from "vitest";

import { getBookingDepartureOptions, type TourDepartures } from "@/entities/tour";

import { getDayData, isBookableDay } from "./calendarDates";

const zone = "Europe/Kyiv";
const open = (day: number, departureId: string, price = 100) => ({
  crmNumber: "fixture",
  day,
  price,
  status: ["available"],
  departureId,
});

const departures: TourDepartures = {
  "2026-10": [
    open(26, "yesterday"),
    open(27, "today"),
    open(28, "future"),
    { ...open(29, "no-seats"), status: ["noSeats"] },
    { ...open(30, "cancelled"), status: ["available", "noDeparture"] },
    { ...open(31, "unpriced"), price: undefined },
  ],
  "2026-11": [
    open(1, "nan-price", Number.NaN),
    open(2, "negative-price", -5),
    open(3, "infinite-price", Number.POSITIVE_INFINITY),
    { ...open(4, "full-first"), status: ["noSeats"] },
    open(4, "open-second"),
    open(5, "nan-first", Number.NaN),
    { ...open(5, "full-second"), status: ["noSeats"] },
    open(6, "free", 0),
    { ...open(7, "blank-crm"), crmNumber: "  " },
    open(8, ""),
    { ...open(9, "few-hot"), status: ["fewSeats", "hot", "guaranteed"] },
  ],
};

function calendarDays(now: Date) {
  const today = new TZDate(now.getTime(), zone);
  const days: string[] = [];
  for (const [year, month, length] of [
    [2026, 10, 31],
    [2026, 11, 30],
  ] as const) {
    for (let day = 1; day <= length; day++) {
      if (isBookableDay(new TZDate(year, month - 1, day, zone), departures, today))
        days.push(`${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`);
    }
  }
  return days;
}

function bookingDays(now: Date) {
  return [
    ...new Set(getBookingDepartureOptions(departures, now).map(({ startDate }) => startDate)),
  ];
}

it.each([
  ["midday in Kyiv", "2026-10-27T09:00:00Z"],
  ["23:30 UTC, already the next day in Kyiv", "2026-10-26T23:30:00Z"],
  ["the last minute of the Kyiv day", "2026-10-27T21:59:00Z"],
])("the calendar offers exactly the booking form dates at %s", (_, now) => {
  expect(calendarDays(new Date(now))).toEqual(bookingDays(new Date(now)));
});

it("offers today by Kyiv time and the open departure of a mixed day", () => {
  expect(calendarDays(new Date("2026-10-26T23:30:00Z"))).toEqual([
    "2026-10-27",
    "2026-10-28",
    "2026-11-04",
    "2026-11-06",
    "2026-11-09",
  ]);
  expect(calendarDays(new Date("2026-10-27T22:30:00Z"))[0]).toBe("2026-10-28");
});

it("picks the open departure of a day from a date given late in another time zone", () => {
  // 23:30 in Honolulu is already the next day in Kyiv; the cell is still 27 October.
  const late = new TZDate(2026, 9, 27, 23, 30, "Pacific/Honolulu");
  const day = {
    "2026-10": [{ ...open(27, "full-first"), status: ["noSeats"] }, open(27, "open-second")],
  };
  expect(getDayData(late, day)?.departureId).toBe("open-second");
  expect(isBookableDay(late, day, new TZDate(2026, 9, 27, 12, 0, zone))).toBe(true);
});
