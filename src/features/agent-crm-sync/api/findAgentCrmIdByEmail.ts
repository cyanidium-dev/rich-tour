import { z } from "zod";

import { crmRead } from "@/shared/api/crm-server";

const responseSchema = z.object({ dataArray: z.unknown().optional() });
const contactSchema = z.object({
  id: z.union([z.string(), z.number()]),
  phones: z.array(z.unknown()).nullish(),
});

type EmailCrmContact = {
  id: z.infer<typeof contactSchema>["id"];
  phones?: unknown;
};

function isEmailCrmContact(row: unknown): row is EmailCrmContact {
  if (row === null || row === undefined) {
    throw new TypeError("CRM contact row must not be null or undefined");
  }
  return typeof row === "object" && "id" in row && contactSchema.shape.id.safeParse(row.id).success;
}

function rowsFromResponse(response: unknown): unknown[] {
  const parsed = responseSchema.safeParse(response);
  const rows = parsed.success ? parsed.data.dataArray : undefined;
  return Array.isArray(rows) ? z.array(z.unknown()).parse(rows) : [];
}

export class CrmIdentityConflictError extends Error {
  constructor() {
    super("Multiple active CRM contacts match the agent identity");
    this.name = "CrmIdentityConflictError";
  }
}

function normalizeEmail(email: unknown): string {
  return String(email ?? "")
    .trim()
    .toLowerCase();
}

function normalizePhone(phone: unknown): string {
  const digits = String(phone ?? "").replace(/\D/g, "");
  return digits.length === 10 && digits.startsWith("0") ? `38${digits}` : digits;
}

function matchesPhone(phones: unknown, phone: string): boolean {
  const parsed = contactSchema.shape.phones.safeParse(phones);
  if (!parsed.success) throw new TypeError("CRM contact phones must be an array");
  return parsed.data?.some((value) => normalizePhone(value) === phone) ?? false;
}

async function isDeletedCrmContact(contactId: string | number): Promise<boolean> {
  const data = await crmRead("contact/get/", {
    limit: 1,
    filter: { deleted: "1", id: contactId },
  });
  // Deletion is indicated by any row, even one without an id.
  return rowsFromResponse(data).length > 0;
}

export async function findAgentCrmIdByEmail(email: string, phone?: string): Promise<string | null> {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail) return null;

  const data = await crmRead("contact/get/", {
    fields: ["id", "phones", "emails"],
    limit: 50,
    filter: { emails: [normalizedEmail] },
  });
  const contacts = rowsFromResponse(data).filter(isEmailCrmContact);
  const activeContacts: EmailCrmContact[] = [];
  for (const contact of contacts) {
    if (!(await isDeletedCrmContact(contact.id))) activeContacts.push(contact);
  }
  if (!activeContacts.length) return null;

  const normalizedPhone = normalizePhone(phone);
  const phoneMatchedContacts = normalizedPhone
    ? activeContacts.filter((contact) => matchesPhone(contact.phones, normalizedPhone))
    : [];
  const [phoneMatchedContact] = phoneMatchedContacts;
  if (phoneMatchedContacts.length === 1 && phoneMatchedContact)
    return String(phoneMatchedContact.id);
  if (phoneMatchedContacts.length > 1 || activeContacts.length > 1)
    throw new CrmIdentityConflictError();

  const [selectedContact] = activeContacts;
  return selectedContact?.id ? String(selectedContact.id) : null;
}

export async function findAgentCrmId({
  externalId,
  email,
  phone,
}: {
  externalId: string;
  email: string;
  phone?: string;
}): Promise<string | null> {
  const data = await crmRead("contact/get/", {
    fields: ["id"],
    limit: 1,
    filter: { externalid: externalId },
  });
  const [first] = rowsFromResponse(data);
  const parsed = contactSchema.safeParse(first);
  if (parsed.success) return String(parsed.data.id);
  return findAgentCrmIdByEmail(email, phone);
}
