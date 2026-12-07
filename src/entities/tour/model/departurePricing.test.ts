import { describe, expect, it } from "vitest";

import { getDeparturePricing } from "./departurePricing";
import type { TourDepartureDay } from "./types";

const departure: TourDepartureDay = {
  day: 31,
  price: 300,
  earlyBookingPrice: 250,
  earlyBookingUntil: "2026-10-27",
  status: ["available", "guaranteed", "discount", "hot"],
  departureId: "date-1",
  crmNumber: "123",
};
const before = new Date("2026-10-26T12:00:00Z");

describe("calendar presentation prices", () => {
  it("uses the early price through the last second of the deadline in Kyiv", () => {
    const result = getDeparturePricing(departure, new Date("2026-10-27T21:59:59Z"));
    expect(result.price).toBe(250);
    expect(result.status).toContain("discount");
    expect(result.earlyBookingUntil).toBe("2026-10-27");
    expect(result).toMatchObject({ price: 250, regularPrice: 300, discounted: true });
  });

  it("returns to regular prices at midnight in Kyiv and hides the expired badge", () => {
    const result = getDeparturePricing(departure, new Date("2026-10-27T22:00:00Z"));
    expect(result.price).toBe(300);
    expect(result.status).toEqual(["available", "guaranteed", "hot"]);
    expect(result.discounted).toBe(false);
  });

  it("never applies a stored early price when the flag is disabled", () => {
    expect(getDeparturePricing({ ...departure, status: ["available"] }, before).price).toBe(300);
  });

  it.each([undefined, "", "2026-02-30", "not-a-date"])(
    "does not apply an early price without a valid deadline (%s)",
    (earlyBookingUntil) => {
      const result = getDeparturePricing({ ...departure, earlyBookingUntil }, before);
      expect(result.price).toBe(300);
      expect(result.status).not.toContain("discount");
    },
  );

  it.each([-1, NaN, Infinity, 300, 350])(
    "ignores invalid or non-discounted early prices (%s)",
    (earlyBookingPrice) => {
      expect(getDeparturePricing({ ...departure, earlyBookingPrice }, before).price).toBe(300);
    },
  );

  it("preserves a manually set label without fabricating a discounted price", () => {
    const result = getDeparturePricing(
      { ...departure, earlyBookingPrice: undefined, earlyBookingUntil: undefined },
      before,
    );
    expect(result.status).toContain("discount");
    expect(result.price).toBe(300);
    expect(result.discounted).toBe(false);
  });

  it("supports zero prices and unpriced drafts", () => {
    expect(getDeparturePricing({ ...departure, earlyBookingPrice: 0 }, before).price).toBe(0);
    expect(getDeparturePricing({ ...departure, price: 0 }, before).price).toBe(0);
    expect(getDeparturePricing({ ...departure, price: undefined }, before)).toMatchObject({
      price: undefined,
      regularPrice: undefined,
      discounted: false,
    });
  });
});

it("reads empty Sanity values (null) like missing ones", () => {
  const empty = { ...departure, earlyBookingPrice: undefined, earlyBookingUntil: undefined };
  const fromSanity = { ...departure, earlyBookingPrice: null, earlyBookingUntil: null };
  const actual = getDeparturePricing(fromSanity, before);
  expect(actual).toEqual(getDeparturePricing(empty, before));
  expect(actual.earlyBookingUntil).toBeUndefined();
});
