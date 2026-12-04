import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

import { checkCrmEnvironment, checkImport } from "./check-architecture.mts";

const src = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src");
const file = path.join(src, "shared/api/fixture.ts");
it.each([
  "const value = process.env.CRM_LOGIN;",
  'const value = process.env["CRM_LOGIN"];',
  "const { CRM_LOGIN } = process.env;",
  "const { CRM_LOGIN: login } = process.env;",
  'const { ["CRM_LOGIN"]: login } = process.env;',
])("rejects a CRM environment read outside the transport: %s", (source) => {
  expect(checkCrmEnvironment(file, source)).toHaveLength(1);
  expect(checkCrmEnvironment(path.join(src, "shared/api/crm/fixture.ts"), source)).toEqual([]);
});
it("ignores other variables and examples inside strings", () => {
  expect(
    checkCrmEnvironment(
      file,
      'const value = process.env.OTHER; const example = "process.env.CRM_LOGIN";',
    ),
  ).toEqual([]);
});
it.each(["@/shared/api/crm/getCrmToken", "./crm/getCrmToken", "@/shared/api/crm"])(
  "rejects a private CRM import within shared/api: %s",
  (specifier) => {
    expect(checkImport(file, specifier)).toContain("private CRM import");
  },
);
it("allows the public CRM facade and internal imports", () => {
  expect(checkImport(file, "@/shared/api/crm-server")).toBeNull();
  expect(checkImport(path.join(src, "shared/api/crm-server.ts"), "./crm/crmRequest")).toBeNull();
  expect(checkImport(path.join(src, "shared/api/crm/crmRequest.ts"), "./getCrmToken")).toBeNull();
});
