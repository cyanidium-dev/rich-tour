import { z } from "zod";

import { edrpouRegex, emailRegex, phoneRegex } from "@/shared/lib";

const required = "Дане поле обов'язкове до заповнення";
const text = z.string().min(1, required);
const email = text.regex(emailRegex, "Введіть валідний email").max(254, "Не більше 254 символів");
const phone = text.regex(phoneRegex, "Вкажіть правильний номер телефону");
const name = text.min(2, "Має бути не менше 2 символів").max(200, "Не більше 200 символів");
// Preserve the profile API's conversion of JSON numbers and booleans to strings.
function castRequestStrings(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, field]) => [
      key,
      typeof field === "number" || typeof field === "boolean" ? String(field) : field,
    ]),
  );
}
export const agentProfileSchema = z.object({
  email,
  companyName: name,
  legalCompanyName: z
    .string()
    .max(200, "Не більше 200 символів")
    .optional()
    .refine((value) => !!value, required)
    .refine((value) => !value || value.length >= 2, "Має бути не менше 2 символів"),
  phone,
  edrpou: z
    .string()
    .optional()
    .refine((value) => !!value, required)
    .refine(
      (value) => !value || edrpouRegex.test(value.replace(/\D/g, "")),
      "ЄДРПОУ має містити 8–10 цифр",
    ),
  city: name,
  site: z
    .string()
    .max(300, "Не більше 300 символів")
    .optional()
    .refine(
      (value) => !value || /^(https:\/\/|www\.)/.test(value),
      "Посилання має починатися з https:// або www.",
    ),
  taxForm: z
    .string()
    .optional()
    .refine((value) => !!value, "taxForm is a required field"),
});
export const agentProfileRequestSchema = z.preprocess(
  castRequestStrings,
  agentProfileSchema.extend({
    legalCompanyName: name,
    edrpou: text
      .transform((value) => value.replace(/\D/g, ""))
      .pipe(z.string().regex(edrpouRegex, "ЄДРПОУ має містити 8–10 цифр")),
    // The stored profile accepts only these values, as sign-up does.
    taxForm: z.enum(["fop", "tov", "other"], { error: "taxForm is a required field" }),
    site: agentProfileSchema.shape.site.nullable(),
  }),
);
export const agencyProfileSchema = z.object({
  legalAgencyName: name,
  marketingAgencyName: z.string().max(200, "Не більше 200 символів").optional(),
  login: text
    .max(100, "Не більше 100 символів")
    .min(4, "Логін має містити не менше 4 символів")
    .regex(
      /^[a-zA-Z0-9._-]+$/,
      "Логін може містити лише латинські літери, цифри, крапку, дефіс або нижнє підкреслення",
    ),
  agencyEdrpou: z
    .string()
    .optional()
    .refine((value) => !value || edrpouRegex.test(value), "ЄДРПОУ має містити від 8 до 10 цифр"),
  agencyCity: z.string().max(200, "Не більше 200 символів").optional(),
  agencyLegalAddress: z.string().max(300, "Не більше 300 символів").optional(),
  agencyEmail: email,
  agencyPhone: phone,
  mainOfficeEmail: email,
});
export const agencyProfileRequestSchema = z.preprocess(
  castRequestStrings,
  agencyProfileSchema.extend({
    marketingAgencyName: agencyProfileSchema.shape.marketingAgencyName.nullable(),
    agencyEdrpou: agencyProfileSchema.shape.agencyEdrpou.nullable(),
    agencyCity: agencyProfileSchema.shape.agencyCity.nullable(),
    agencyLegalAddress: agencyProfileSchema.shape.agencyLegalAddress.nullable(),
  }),
);
