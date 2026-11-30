import { z } from "zod";

import { edrpouRegex, emailRegex, phoneRegex } from "@/regex/regex";

const required = "Дане поле обов'язкове до заповнення";
const signupRequired = "Обовʼязкове поле";
const email = (message: string) =>
  z.string().min(1, message).regex(emailRegex, "Введіть валідний email");
export const loginSchema = z.object({
  email: z
    .string()
    .min(1, required)
    .max(254, "Не більше 254 символів")
    .refine(
      (value) => emailRegex.test(value) || /^[a-zA-Z0-9._-]{3,}$/.test(value),
      "Введіть валідний email або login",
    ),
  password: z.string().min(1, required).max(200, "Не більше 200 символів"),
});
export const loginRequestSchema = z.object({
  email: z.string().trim().toLowerCase().min(1).max(254),
  password: z.string().min(1).max(200),
  rememberMe: z.boolean().optional(),
});
export const forgotPasswordSchema = z.object({ email: email(required) });
export const resetPasswordSchema = z
  .object({ password: z.string().min(1, required), repeatPassword: z.string().min(1, required) })
  .refine((value) => value.password === value.repeatPassword, {
    message: "Паролі повинні співпадати",
    path: ["repeatPassword"],
  });
export const newPasswordSchema = z
  .string()
  .min(1, signupRequired)
  .min(6, "password must be at least 6 characters")
  .refine((value) => new TextEncoder().encode(value).length <= 72, "Пароль занадто довгий");
export const changePasswordRequestSchema = z.object({
  currentPassword: z.string().min(1, required),
  password: newPasswordSchema,
});
export const changePasswordSchema = changePasswordRequestSchema
  .extend({ repeatPassword: z.string().min(1, required) })
  .refine((value) => value.password === value.repeatPassword, {
    message: "Паролі повинні співпадати",
    path: ["repeatPassword"],
  });
export const signUpSchema = z.object({
  email: email(signupRequired).max(254, "Не більше 254 символів"),
  companyName: z
    .string()
    .min(1, signupRequired)
    .min(2, "companyName must be at least 2 characters")
    .max(200, "Не більше 200 символів"),
  legalCompanyName: z
    .string()
    .min(1, signupRequired)
    .min(2, "legalCompanyName must be at least 2 characters")
    .max(200, "Не більше 200 символів"),
  phone: z.string().min(1, signupRequired).regex(phoneRegex, "Некоректний номер"),
  edrpou: z
    .string()
    .min(1, signupRequired)
    .refine((value) => edrpouRegex.test(value.replace(/\D/g, "")), "ЄДРПОУ має містити 8–10 цифр"),
  city: z
    .string()
    .min(1, signupRequired)
    .min(2, "city must be at least 2 characters")
    .max(200, "Не більше 200 символів"),
  taxForm: z.enum(["fop", "tov", "other"], {
    error: "taxForm must be one of the following values: fop, tov, other",
  }),
  password: newPasswordSchema,
  site: z
    .string()
    .max(300, "Не більше 300 символів")
    .optional()
    .refine(
      (value) => !value || /^(https:\/\/|www\.)/.test(value),
      "Посилання має починатися з https:// або www.",
    ),
  website: z.string().optional(),
});
export const signUpRequestSchema = signUpSchema.extend({
  site: signUpSchema.shape.site.nullable(),
});
