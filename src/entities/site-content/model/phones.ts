import { footerPhoneRegex } from "@/shared/lib";

import type { SiteContacts } from "./types";

type ContactPhones = Partial<Pick<SiteContacts, "phone_1" | "phone_2" | "phone_3">>;

// Empty, null and missing phones are all skipped.
export function getContactPhoneNumbers(contacts: ContactPhones | null) {
  return [contacts?.phone_1, contacts?.phone_2, contacts?.phone_3].filter(
    (number): number is string => Boolean(number),
  );
}

export function getPhoneHref(number: string) {
  return `tel:+${number.replace(/\D/g, "")}`;
}

export function formatContactPhone(number: string) {
  return number.replace(footerPhoneRegex, "($1) $2 $3 $4");
}
