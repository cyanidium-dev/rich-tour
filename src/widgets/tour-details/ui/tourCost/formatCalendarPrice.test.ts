import { describe, expect, it } from "vitest";

import { formatCalendarPrice } from "./formatCalendarPrice";

describe("calendar presentation prices", () => {
  it("converts and rounds each displayed price exactly once", () => {
    expect(formatCalendarPrice(211, "EUR", (amount) => amount)).toBe("211€");
    expect(formatCalendarPrice(211, "USD", (amount) => amount * 1.115)).toBe("236$");
    expect(formatCalendarPrice(0, "USD", (amount) => amount * 1.115)).toBe("0$");
  });
});
