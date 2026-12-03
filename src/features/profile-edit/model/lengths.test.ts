import { expect, it } from "vitest";

import {
  agencyProfileRequestSchema,
  agencyProfileSchema,
  agentProfileRequestSchema,
  agentProfileSchema,
} from "./schemas";

const agent = {
  email: "fixture@example.com",
  companyName: "Fixture",
  legalCompanyName: "Fixture",
  phone: "+38 (067) 123-45-67",
  edrpou: "12345678",
  city: "Fixture",
  taxForm: "fop",
  site: "",
};
const agency = {
  legalAgencyName: "Fixture",
  login: "fixture-agency",
  agencyEmail: "fixture@example.com",
  agencyPhone: agent.phone,
  mainOfficeEmail: "office@example.com",
};
function text(field: string, size: number) {
  if (/email/i.test(field)) return "a".repeat(size - 12) + "@example.com";
  if (field === "site") {
    const prefix = "https://example.com/";
    return prefix + "a".repeat(size - prefix.length);
  }
  return "A".repeat(size);
}
it.each([
  ["email", 254],
  ["companyName", 200],
  ["legalCompanyName", 200],
  ["city", 200],
  ["site", 300],
] as const)("bounds agent profile %s to %s characters in the form and API", (field, limit) => {
  for (const schema of [agentProfileSchema, agentProfileRequestSchema]) {
    expect(schema.safeParse({ ...agent, [field]: text(field, limit) }).success).toBe(true);
    const result = schema.safeParse({ ...agent, [field]: text(field, limit + 1) });
    expect(result.success).toBe(false);
    expect(result.error!.issues[0]!.message).toBe(`Не більше ${limit} символів`);
  }
});
it.each([
  ["legalAgencyName", 200],
  ["marketingAgencyName", 200],
  ["login", 100],
  ["agencyCity", 200],
  ["agencyLegalAddress", 300],
  ["agencyEmail", 254],
  ["mainOfficeEmail", 254],
] as const)("bounds agency profile %s to %s characters in the form and API", (field, limit) => {
  for (const schema of [agencyProfileSchema, agencyProfileRequestSchema]) {
    expect(schema.safeParse({ ...agency, [field]: text(field, limit) }).success).toBe(true);
    const result = schema.safeParse({ ...agency, [field]: text(field, limit + 1) });
    expect(result.success).toBe(false);
    expect(result.error!.issues[0]!.message).toBe(`Не більше ${limit} символів`);
  }
});
