import { expect, it } from "vitest";

import {
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signUpRequestSchema,
  signUpSchema,
} from "./schemas";

const agent = {
  email: "agent@example.com",
  companyName: "Company",
  legalCompanyName: "Legal",
  phone: "+38 (067) 123-45-67",
  edrpou: "12345678",
  city: "Kyiv",
  taxForm: "fop",
  site: "",
};

it("preserves the original Ukrainian validation messages — auth", () => {
  const cases = [
    [loginSchema, { email: "", password: "x" }, "Дане поле обов'язкове до заповнення"],
    [loginSchema, { email: "bad login", password: "x" }, "Введіть валідний email або login"],
    [forgotPasswordSchema, { email: "invalid" }, "Введіть валідний email"],
    [resetPasswordSchema, { password: "x", repeatPassword: "y" }, "Паролі повинні співпадати"],
    [signUpSchema, { ...agent, email: "", password: "123456" }, "Обовʼязкове поле"],
    [signUpSchema, { ...agent, phone: "invalid", password: "123456" }, "Некоректний номер"],
    [signUpSchema, { ...agent, edrpou: "123", password: "123456" }, "ЄДРПОУ має містити 8–10 цифр"],
    [
      signUpSchema,
      { ...agent, site: "http://example.com", password: "123456" },
      "Посилання має починатися з https:// або www.",
    ],
  ] as const;
  for (const [schema, value, expected] of cases) {
    const parsed = schema.safeParse(value);
    expect(parsed.success).toBe(false);
    expect(parsed.error!.issues[0]!.message).toBe(expected);
  }
});

it("accepts null in optional request fields — auth", () => {
  expect(signUpRequestSchema.safeParse({ ...agent, password: "123456", site: null }).success).toBe(
    true,
  );
});
