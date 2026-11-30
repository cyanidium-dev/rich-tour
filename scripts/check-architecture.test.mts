import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

import { checkArchitecture, checkImport, checkMockTargets } from "./check-architecture.mts";

const src = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src");
const source = (file: string) => path.join(src, file);

const parent = path.resolve(tmpdir());
const roots: string[] = [];
async function fixture(files: Record<string, string>) {
  const root = await mkdtemp(path.join(parent, "rich-tour-mock-targets-"));
  roots.push(root);
  for (const [file, text] of Object.entries(files)) {
    const target = path.join(root, file);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, text);
  }
  return root;
}
afterEach(async () => {
  for (const root of roots.splice(0)) {
    if (
      path.dirname(root) !== parent ||
      !path.basename(root).startsWith("rich-tour-mock-targets-")
    ) {
      throw new Error("Unexpected temporary path");
    }
    await rm(root, { recursive: true, force: true });
  }
});

describe("imports throughout src", () => {
  it("allows downward imports through public entries", () => {
    expect(checkImport(source("widgets/header/ui/Header.tsx"), "@/features/auth")).toBeNull();
    expect(
      checkImport(source("features/booking/ui/Form.tsx"), "@/entities/tour/server"),
    ).toBeNull();
    expect(checkImport(source("entities/tour/ui/Card.tsx"), "../model/formatTour")).toBeNull();
  });

  it("rejects upward and private cross-slice imports", () => {
    expect(checkImport(source("entities/tour/model/tour.ts"), "@/features/booking")).toMatch(
      /upward/,
    );
    expect(
      checkImport(source("features/booking/ui/Form.tsx"), "@/entities/tour/model/tour"),
    ).toMatch(/private/);
    expect(
      checkImport(source("features/booking/ui/Form.tsx"), "@/features/auth/model/session"),
    ).toMatch(/private/);
    expect(checkImport(source("shared/ui/Button.tsx"), "@/app/page")).toMatch(/upward/);
  });

  it("checks legacy sources and targets by their logical layer", () => {
    expect(checkImport(source("lib/sanity/users/getAuthUser.ts"), "./repository")).toBeNull();
    expect(checkImport(source("shared/ui/Button.tsx"), "@/lib/sanity/users/getAuthUser")).toMatch(
      /upward/,
    );
    expect(
      checkImport(source("widgets/header/ui/Header.tsx"), "@/components/shared/icons/IconCross"),
    ).toBeNull();
    expect(checkImport(source("components/shared/icons/IconCross.tsx"), "@/features/auth")).toMatch(
      /upward/,
    );
    expect(checkImport(source("shared/ui/Button.tsx"), "@/components/tours/Tours")).toMatch(
      /upward/,
    );
    expect(
      checkImport(source("components/search/Search.tsx"), "@/entities/tour/model/types"),
    ).toMatch(/private/);
    expect(checkImport(source("lib/sanity/users/repository.ts"), "@/widgets/account-menu")).toMatch(
      /upward/,
    );
    expect(
      checkImport(source("schemas/loginFormValidation.ts"), "@/features/auth/model/schemas"),
    ).toMatch(/private/);
    expect(checkImport(source("unknown/logic.ts"), "@/shared/ui")).toMatch(/unclassified/);
  });

  it("checks the current source tree", async () => {
    const result = await checkArchitecture();
    expect(result.checked).toBeGreaterThan(400);
    expect(result.mockTargets).toBeGreaterThan(60);
    expect(result.violations).toEqual([]);
  }, 20000);

  it("allows root token and suffix-server entries while rejecting an internal token", () => {
    const file = source("features/example/ui/Example.tsx");
    expect(checkImport(file, "@/entities/example/token")).toBeNull();
    expect(checkImport(file, "@/entities/example/special-server.ts")).toBeNull();
    expect(checkImport(file, "@/entities/example/model/token")).toMatch(/private/);
    expect(checkImport(file, "@/entities/example/model/special-server")).toMatch(/private/);
  });
});

it.each(["mock", "doMock", "unmock", "importActual", "importMock"])(
  "checks existing and missing local targets of vi.%s in temporary files",
  async (method) => {
    const root = await fixture({
      "src/entities/example/model.ts": "export const value = 1;",
      "src/example/index.tsx": "export const value = 1;",
      "scripts/runtime.mts": "export const value = 1;",
    });
    const result = checkMockTargets(
      path.join(root, "scripts/fixture.test.mts"),
      [
        `vi.${method}("@/entities/example/model");`,
        `vi.${method}("../src/example");`,
        `vi.${method}("./runtime.mjs");`,
        `vi.${method}("./missing");`,
        `vi.${method}("@/missing");`,
        `vi.${method}("external-package");`,
      ].join("\n"),
      path.join(root, "src"),
    );
    expect(result.checked).toBe(5);
    expect(result.violations).toHaveLength(2);
    expect(result.violations[0]).toMatch(
      /fixture\.test\.mts:4: \.\/missing: mock target does not exist/,
    );
    expect(result.violations[1]).toContain("@/missing: mock target does not exist");
  },
);

it("ignores non-vi calls, comments and strings when checking mock targets", () => {
  const result = checkMockTargets(
    source("features/example/model.test.ts"),
    '// vi.mock("./missing")\nconst text = \'vi.mock("./missing")\'; other.mock("./missing");',
  );
  expect(result).toEqual({ checked: 0, violations: [] });
});
