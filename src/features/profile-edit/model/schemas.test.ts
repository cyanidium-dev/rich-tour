import { describe, expect, it } from "vitest";

import { agencyProfileSchema, agentProfileRequestSchema } from "./schemas";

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
  it("preserves masked EDRPOU validation, stripping only for profile persistence — profile", () => {
    const value = { ...agent, edrpou: "12 345 678" };
    expect(agentProfileRequestSchema.parse(value).edrpou).toBe("12345678");
  });
  it("accepts only the stored tax forms in a profile update", () => {
    for (const taxForm of ["fop", "tov", "other"])
      expect(agentProfileRequestSchema.parse({ ...agent, taxForm }).taxForm).toBe(taxForm);
    for (const taxForm of ["", "llc", 1, undefined])
      expect(agentProfileRequestSchema.safeParse({ ...agent, taxForm }).success).toBe(false);
  });
  it("strips profile unknown fields and keeps optional empty agency fields", () => {
    expect(
      agencyProfileSchema.parse({ ...agency, agencyEdrpou: "", password: "secret" }),
    ).not.toHaveProperty("password");
    expect(agencyProfileSchema.safeParse({ ...agency, agencyEdrpou: "123" }).success).toBe(false);
  });
});
