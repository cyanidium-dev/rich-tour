import { expect, it } from "vitest";

import { formatContactPhone, getContactPhoneNumbers, getPhoneHref } from "./phones";

it("keeps phone order and removes only empty values", () => {
  expect(getContactPhoneNumbers({ phone_1: "+380001112233", phone_2: "", phone_3: null })).toEqual([
    "+380001112233",
  ]);
  expect(getContactPhoneNumbers(null)).toEqual([]);
  expect(getContactPhoneNumbers({ phone_1: " ", phone_3: "+380009998877" })).toEqual([
    " ",
    "+380009998877",
  ]);
});

it("builds a tel link from the same digits", () => {
  expect(getPhoneHref("+38 (000) 111-22-33")).toBe("tel:+380001112233");
});

it("formats the company phone and preserves unmatched values", () => {
  expect(formatContactPhone("+380001112233")).toBe("(000) 111 22 33");
  expect(formatContactPhone("123")).toBe("123");
});
