import "server-only";

import type { ZodIssue } from "zod";

import { normalizeUserIdentity } from "@/shared/lib/server";
import { redactJournalValues } from "@/entities/error-journal/server";

const registrationFields = [
  "email",
  "companyName",
  "legalCompanyName",
  "phone",
  "edrpou",
  "city",
  "taxForm",
  "site",
] as const;

export function readFormString(form: unknown, key: string): string | undefined {
  try {
    if (!form || typeof form !== "object" || !Object.hasOwn(form, key)) return undefined;
    const value: unknown = Reflect.get(form, key);
    return typeof value === "string" ? value : undefined;
  } catch {
    return undefined;
  }
}

export function formSecrets(form: unknown, keys: readonly string[]) {
  return keys.flatMap((key) => {
    const value = readFormString(form, key);
    return value ? [value] : [];
  });
}

export function registrationJournalFields(form: unknown, secrets: readonly string[]) {
  const fields: Partial<Record<(typeof registrationFields)[number], string>> = {};
  for (const key of registrationFields) {
    const value = readFormString(form, key);
    if (value !== undefined) fields[key] = redactJournalValues(value, secrets);
  }
  return fields;
}

export function invalidFields(issues: readonly ZodIssue[], shape: object) {
  return [
    ...new Set(
      issues.flatMap(({ path: [field] }) =>
        typeof field === "string" && Object.hasOwn(shape, field) ? [field] : [],
      ),
    ),
  ];
}

export function journalIdentity(identity: string | undefined, secrets: readonly string[]) {
  if (!identity) return undefined;
  const normalized = normalizeUserIdentity(identity);
  const secure = redactJournalValues(normalized, secrets.map(normalizeUserIdentity));
  return normalized && secure === normalized ? normalized : undefined;
}

/** The value itself, or nothing when it contains one of the entered secrets in any form. */
export function journalValue(value: string, secrets: readonly string[]) {
  return redactJournalValues(value, secrets) === value ? value : undefined;
}
