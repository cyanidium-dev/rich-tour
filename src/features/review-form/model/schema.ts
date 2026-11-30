import { z } from "zod";

import { nameRegex, phoneRegex } from "@/shared/lib";

export const reviewValidation = z.object({
  name: z
    .string()
    .min(1, "Дане поле обов'язкове до заповнення")
    .min(2, "Ім’я повинно містити від 2 до 30 символів")
    .max(30, "Ім’я повинно містити від 2 до 30 символів")
    .regex(nameRegex, "Допустимі літери та дефіс, апостроф, лапки"),
  phone: z
    .string()
    .min(1, "Дане поле обов'язкове до заповнення")
    .regex(phoneRegex, "Вкажіть правильний номер телефону")
    .refine((value) => value.length >= 6 && value[5] === "0", "Після +38 має бути цифра 0"),
  message: z
    .string()
    .trim()
    .min(1, "Напишіть текст відгуку")
    .max(200, "Відгук не повинен містити більше 200 символів"),
  website: z.string().optional(),
});

export type ValuesReviewFormType = z.infer<typeof reviewValidation>;
