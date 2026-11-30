import { describe, expect, it } from "vitest";

import { agencyProfileSchema, agentProfileRequestSchema } from "@/features/profile-edit";

import {
  changePasswordRequestSchema,
  changePasswordSchema,
  loginRequestSchema,
  loginSchema,
  resetPasswordSchema,
  signUpSchema,
} from "./schemas";

export const agent = {
  email: "agent@example.com",
  companyName: "Company",
  legalCompanyName: "Legal",
  phone: "+38 (067) 123-45-67",
  edrpou: "12345678",
  city: "Kyiv",
  taxForm: "fop",
  site: "",
};
export const agency = {
  legalAgencyName: "Agency",
  login: "agency",
  agencyEmail: "agency@example.com",
  agencyPhone: agent.phone,
  mainOfficeEmail: "office@example.com",
};
describe("stage 4 validation", () => {
  it.each([
    ["email", 254],
    ["companyName", 200],
    ["legalCompanyName", 200],
    ["city", 200],
    ["site", 300],
  ] as const)("bounds registration %s to %s characters", (field, limit) => {
    const value = (size: number) =>
      field === "email"
        ? "x".repeat(size - 12) + "@example.com"
        : field === "site"
          ? "https://example.invalid/" + "x".repeat(size - 24)
          : "x".repeat(size);
    const valid = { ...agent, password: "fixture-password", [field]: value(limit) };
    expect(signUpSchema.safeParse(valid).success).toBe(true);
    const result = signUpSchema.safeParse({ ...valid, [field]: value(limit + 1) });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe(`Не більше ${limit} символів`);
  });
  it.each(["x".repeat(72), "я".repeat(36)])(
    "accepts new passwords of exactly 72 UTF-8 bytes in registration and password changes",
    (password) => {
      expect(signUpSchema.safeParse({ ...agent, password }).success).toBe(true);
      expect(
        changePasswordRequestSchema.safeParse({ currentPassword: "fixture", password }).success,
      ).toBe(true);
    },
  );
  it.each(["x".repeat(73), "я".repeat(36) + "x"])(
    "rejects new passwords of 73 UTF-8 bytes with the shared message",
    (password) => {
      for (const result of [
        signUpSchema.safeParse({ ...agent, password }),
        changePasswordRequestSchema.safeParse({ currentPassword: "fixture", password }),
      ]) {
        expect(result.success).toBe(false);
        expect(result.error?.issues[0].message).toBe("Пароль занадто довгий");
      }
    },
  );
  it("uses the registration minimum-length message and preserves password confirmation", () => {
    for (const result of [
      signUpSchema.safeParse({ ...agent, password: "short" }),
      changePasswordRequestSchema.safeParse({ currentPassword: "fixture", password: "short" }),
    ]) {
      expect(result.error?.issues[0].message).toBe("password must be at least 6 characters");
    }
    const result = changePasswordSchema.safeParse({
      currentPassword: "fixture",
      password: "fixture-one",
      repeatPassword: "fixture-two",
    });
    expect(result.error?.issues[0].message).toBe("Паролі повинні співпадати");
  });
  it.each([
    ["email", 254],
    ["password", 200],
  ] as const)("bounds login %s to %s characters in client and API schemas", (field, limit) => {
    for (const schema of [loginSchema, loginRequestSchema]) {
      const body = { email: "fixture-agency", password: "fixture-password" };
      expect(schema.safeParse({ ...body, [field]: "x".repeat(limit) }).success).toBe(true);
      expect(schema.safeParse({ ...body, [field]: "x".repeat(limit + 1) }).success).toBe(false);
    }
  });
  it("preserves agent email and agency login, without imposing client rules on the API", () => {
    expect(loginSchema.safeParse({ email: "agency", password: "x" }).success).toBe(true);
    expect(loginSchema.safeParse({ email: "a b", password: "x" }).success).toBe(false);
    expect(loginRequestSchema.parse({ email: " A B ", password: "x" }).email).toBe("a b");
  });
  it("keeps required and matching-password messages", () => {
    expect(
      resetPasswordSchema.safeParse({ password: "x", repeatPassword: "y" }).error?.issues[0]
        .message,
    ).toBe("Паролі повинні співпадати");
    expect(
      resetPasswordSchema.safeParse({ password: "", repeatPassword: "" }).error?.issues[0].message,
    ).toBe("Дане поле обов'язкове до заповнення");
  });
  it("preserves masked EDRPOU validation, stripping only for profile persistence", () => {
    const value = { ...agent, edrpou: "12 345 678" };
    expect(signUpSchema.safeParse({ ...value, password: "123456" }).success).toBe(true);
    expect(agentProfileRequestSchema.parse(value).edrpou).toBe("12345678");
  });
  it("strips profile unknown fields and keeps optional empty agency fields", () => {
    expect(
      agencyProfileSchema.parse({ ...agency, agencyEdrpou: "", password: "secret" }),
    ).not.toHaveProperty("password");
    expect(agencyProfileSchema.safeParse({ ...agency, agencyEdrpou: "123" }).success).toBe(false);
  });
  it("retains site and phone restrictions", () => {
    expect(
      signUpSchema.safeParse({ ...agent, password: "123456", site: "http://example.com" }).success,
    ).toBe(false);
    expect(
      signUpSchema.safeParse({ ...agent, password: "123456", phone: "0671234567" }).success,
    ).toBe(false);
  });
});
