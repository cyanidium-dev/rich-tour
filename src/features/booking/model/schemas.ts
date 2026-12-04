import { z } from "zod";

import {
  emailRegex,
  isValidBirthDate,
  isValidPassportExpirationDate,
  latinNameRegex,
  phoneRegex,
} from "@/shared/lib";

import { insuranceCodeFormatError, validateInsuranceTravelers } from "./insurance";
import { validateUniquePassports } from "./uniquePassports";

const required = (message: string) => z.string({ error: message }).min(1, message);
export const travelerBase = z.object({
  name: z
    .string({ error: "Вкажіть ім’я" })
    .regex(latinNameRegex, "Ім’я повинне бути латиницею")
    .min(1, "Вкажіть ім’я")
    .max(50, "Не більше 50 символів"),
  surname: z
    .string({ error: "Вкажіть прізвище" })
    .regex(latinNameRegex, "Прізвище повинне бути латиницею")
    .min(1, "Вкажіть прізвище")
    .max(50, "Не більше 50 символів"),
  phone: z.string().regex(phoneRegex, "Вкажіть правильний номер телефону").nullable().optional(),
  passport: z.string(),
  birthDate: z.string({ error: "Вкажіть дату народження" }),
  passportExpiration: z.string(),
  boardingCity: required("Вкажіть місто посадки").max(200, "Не більше 200 символів"),
  insurance: z.boolean(),
  identificationCode: z.string({ error: insuranceCodeFormatError }).optional(),
  frontSeats: z.boolean(),
  passportInProgress: z.boolean(),
});
export function validateTraveler(
  v: Omit<
    z.infer<typeof travelerBase>,
    "insurance" | "frontSeats" | "passportInProgress" | "passport" | "passportExpiration"
  > & {
    passportInProgress?: unknown;
    passport?: (string | null) | undefined;
    passportExpiration?: (string | null) | undefined;
  },
  ctx: z.RefinementCtx,
) {
  const issue = (path: string, message: string) =>
    ctx.addIssue({ code: "custom", path: [path], message });
  if (!v.birthDate) issue("birthDate", "Вкажіть дату народження");
  if (!isValidBirthDate(v.birthDate)) issue("birthDate", "Дата народження некоректна");
  if (v.passportInProgress === false) {
    if (!v.passport) issue("passport", "Вкажіть номер паспорта");
    if (!/^[A-Z]{2}[0-9]{6}$/.test(v.passport ?? ""))
      issue("passport", "Формат паспорта: AA123456");
    if (!v.passportExpiration) issue("passportExpiration", "Вкажіть дату закінчення дії паспорта");
    if (!isValidPassportExpirationDate(v.passportExpiration ?? undefined))
      issue("passportExpiration", "Паспорт має бути дійсний щонайменше 6 місяців");
  }
}
export const travelerSchema = travelerBase.superRefine(validateTraveler);
const common = {
  date: z.string(),
  travelersQty: z
    .number({
      error: (issue) =>
        issue.input === undefined
          ? "Вкажіть кількість туристів"
          : "Кількість туристів повинна бути числом",
    })
    .nullable()
    .superRefine((v, ctx) => {
      if (v === null) ctx.addIssue({ code: "custom", message: "Вкажіть кількість туристів" });
    })
    .refine(
      (v) => v === null || Number.isInteger(v),
      "Кількість туристів повинна бути цілим числом",
    )
    .refine((v) => v === null || v > 0, "Кількість туристів повинна бути додатньою")
    .refine((v) => v === null || v <= 50, "Не більше 50 туристів в одній заявці"),
  companyName: z.string().max(200, "Не більше 200 символів").optional(),
  website: z.string().optional(),
  email: z
    .string({ error: "Дане поле обов'язкове до заповнення" })
    .regex(emailRegex, "Введіть валідний email")
    .min(1, "Дане поле обов'язкове до заповнення")
    .max(254, "Не більше 254 символів"),
  phone: z
    .string({ error: "Дане поле обов'язкове до заповнення" })
    .regex(phoneRegex, "Вкажіть правильний номер телефону")
    .refine((v) => v.length >= 6 && v[5] === "0", "Після +38 має бути цифра 0")
    .min(1, "Дане поле обов'язкове до заповнення"),
  message: z.string().max(200, "Повинно містити не більше 200 символів"),
};
export const bookingSchema = z.object({
  ...common,
  date: required("Оберіть дату виїзду"),
  travelers: z
    .array(travelerSchema, { error: "Має бути хоча б один турист" })
    .min(1, "Має бути хоча б один турист")
    .max(50, "Не більше 50 туристів в одній заявці")
    .superRefine(validateInsuranceTravelers)
    .superRefine(validateUniquePassports),
});
export type BookingValues = z.infer<typeof bookingSchema>;
export type TravelerInfo = z.infer<typeof travelerBase>;
export const emptyTraveler = (): TravelerInfo => ({
  name: "",
  surname: "",
  phone: "",
  passport: "",
  birthDate: "",
  passportExpiration: "",
  boardingCity: "",
  insurance: false,
  identificationCode: "",
  frontSeats: false,
  passportInProgress: false,
});
