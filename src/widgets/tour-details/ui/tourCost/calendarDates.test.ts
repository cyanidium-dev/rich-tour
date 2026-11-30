import { TZDate } from "react-day-picker";
import { expect, test } from "vitest";

import { formatBookingDate, getDayData, isBookableDay } from "./calendarDates";

const departures: Parameters<typeof getDayData>[1] = {
  "2026-10": [
    {
      crmNumber: "test",
      day: 27,
      price: 100,
      status: ["available", "guaranteed"],
      departureId: "open",
    },
    { crmNumber: "test", day: 28, price: 200, status: ["noSeats"], departureId: "full" },
    { crmNumber: "test", day: 29, price: 300, status: ["noDeparture"], departureId: "cancelled" },
    { crmNumber: "test", day: 30, status: ["onRequest"], departureId: "unpriced" },
    { crmNumber: "test", day: 31, price: 400, status: ["noSeats"], departureId: "full-first" },
    {
      crmNumber: "test",
      day: 31,
      price: 500,
      status: ["fewSeats", "hot"],
      departureId: "open-second",
    },
  ],
  "2026-11": [
    { crmNumber: "test", day: 1, price: 0, status: ["onRequest"], departureId: "zero-price" },
  ],
};

for (const zone of ["Europe/Kyiv", "Europe/Berlin", "Pacific/Honolulu", "Asia/Tokyo"]) {
  test(`calendar dates in ${zone}`, () => {
    const date = (month: number, day: number) => new TZDate(2026, month - 1, day, zone);
    const today = date(10, 27);
    expect(isBookableDay(date(10, 26), departures, today)).toBe(false);
    expect(isBookableDay(date(10, 27), departures, today)).toBe(true);
    expect(isBookableDay(date(10, 28), departures, today)).toBe(false);
    expect(isBookableDay(date(10, 29), departures, today)).toBe(false);
    expect(isBookableDay(date(10, 30), departures, today)).toBe(false);
    expect(getDayData(date(10, 31), departures)?.departureId).toBe("open-second");
    expect(isBookableDay(date(10, 31), departures, today)).toBe(true);
    expect(getDayData(date(11, 1), departures)?.departureId).toBe("zero-price");
    expect(isBookableDay(date(11, 1), departures, today)).toBe(true);
    expect(formatBookingDate(date(10, 31))).toBe("31.10.2026");
    expect(formatBookingDate(date(11, 1))).toBe("01.11.2026");
    expect(formatBookingDate(date(10, 25))).toBe("25.10.2026");
    expect(formatBookingDate(date(3, 29))).toBe("29.03.2026");
  });
}
