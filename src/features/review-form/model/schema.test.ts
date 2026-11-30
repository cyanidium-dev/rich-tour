import { expect, it } from "vitest";

import { reviewValidation } from "./schema";

it("accepts the existing name and phone mask for a review", () => {
  expect(
    reviewValidation.safeParse({
      name: "Test",
      phone: "+38 (000) 111-22-33",
      message: "Вигаданий відгук",
    }).success,
  ).toBe(true);
});

it("rejects empty, malformed and overlong review values", () => {
  expect(reviewValidation.safeParse({ name: "", phone: "", message: "" }).success).toBe(false);
  expect(
    reviewValidation.safeParse({
      name: "Test",
      phone: "+38 (100) 111-22-33",
      message: "Вигаданий відгук",
    }).success,
  ).toBe(false);
  expect(
    reviewValidation.safeParse({
      name: "Test",
      phone: "+38 (000) 111-22-33",
      message: "x".repeat(201),
    }).success,
  ).toBe(false);
  expect(
    reviewValidation.safeParse({ name: "Test", phone: "+38 (000) 111-22-33", message: "   " })
      .success,
  ).toBe(false);
});
