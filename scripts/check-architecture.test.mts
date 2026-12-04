import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

import {
  checkArchitecture,
  checkClassNameJoins,
  checkColorTokens,
  checkImport,
  checkLintDirectives,
  checkMockTargets,
  checkPublicImagePaths,
  checkSanityClientImports,
  checkSliceEntryExports,
} from "./check-architecture.mts";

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
    ).toMatch(/cross-slice/);
    expect(checkImport(source("shared/ui/Button.tsx"), "@/app/page")).toMatch(/upward/);
  });

  it("rejects legacy sources and targets as unclassified", () => {
    const cases = [
      ["lib/sanity/users/getAuthUser.ts", "./repository"],
      ["shared/ui/Button.tsx", "@/lib/sanity/users/getAuthUser"],
      ["widgets/header/ui/Header.tsx", "@/components/shared/icons/IconCross"],
      ["components/shared/icons/IconCross.tsx", "@/features/auth"],
      ["shared/ui/Button.tsx", "@/components/tours/Tours"],
      ["components/search/Search.tsx", "@/entities/tour/model/types"],
      ["lib/sanity/users/repository.ts", "@/widgets/account-menu"],
      ["schemas/loginFormValidation.ts", "@/features/auth/model/schemas"],
      ["unknown/logic.ts", "@/shared/ui"],
    ];
    for (const [file, specifier] of cases) {
      expect(checkImport(source(file!), specifier!)).toMatch(/unclassified/);
    }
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

describe("slice entry exports", () => {
  it.each(["index", "server", "token", "users-server"])(
    "rejects wildcard value and type re-exports in a root %s entry",
    (entry) => {
      const file = source(`entities/example/${entry}.ts`);
      expect(
        checkSliceEntryExports(file, 'export * from "./model";\nexport type * from "./types";'),
      ).toEqual([
        `${path.relative(path.dirname(src), file)}:1: export * in a slice entry; list the exported names`,
        `${path.relative(path.dirname(src), file)}:2: export * in a slice entry; list the exported names`,
      ]);
    },
  );
  it("rejects a namespace re-export, which also exposes the whole module", () => {
    const file = source("entities/example/index.ts");
    expect(checkSliceEntryExports(file, 'export * as model from "./model";')).toEqual([
      `${path.relative(path.dirname(src), file)}:1: export * in a slice entry; list the exported names`,
    ]);
  });
  it("allows explicit value and type re-exports", () => {
    expect(
      checkSliceEntryExports(
        source("shared/example/index.ts"),
        'export { value } from "./model";\nexport type { Value } from "./types";',
      ),
    ).toEqual([]);
  });
  it("checks every slice layer and ignores comments and strings", () => {
    for (const layer of ["widgets", "features", "entities", "shared"]) {
      const file = source(`${layer}/example/index.ts`);
      expect(checkSliceEntryExports(file, 'export * from "./model";')).toHaveLength(1);
      expect(
        checkSliceEntryExports(
          file,
          '// export * from "./model";\nconst text = \'export type * from "./types";\';',
        ),
      ).toEqual([]);
    }
  });
  it("does not apply the entry rule to internal or app modules", () => {
    for (const file of [
      "entities/example/model/index.ts",
      "entities/example/model.ts",
      "app/example/index.ts",
      "unexpected/index.ts",
    ]) {
      expect(checkSliceEntryExports(source(file), 'export * from "./model";')).toEqual([]);
    }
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

describe("public image paths", () => {
  it.each([
    {
      name: "quoted JSX src",
      file: "widgets/example/ui/Example.tsx",
      text: '<img src="/images/x.svg" />',
    },
    {
      name: "unquoted CSS url",
      file: "shared/ui/example.css",
      text: "a { background: url(/images/x.svg); }",
    },
    {
      name: "quoted CSS url",
      file: "shared/ui/example.css",
      text: 'a { background: url("/images/x.svg"); }',
    },
    {
      name: "Tailwind url",
      file: "widgets/example/ui/Example.tsx",
      // Keep the runtime fixture intact without emitting a production Tailwind utility.
      text: "bg-" + "[url('/images/x.svg')]",
    },
    {
      name: "template literal",
      file: "widgets/example/model/example.ts",
      text: String.fromCharCode(96) + "/images/x.svg" + String.fromCharCode(96),
    },
  ])("rejects $name", ({ file, text }) => {
    expect(checkPublicImagePaths(source(file), text)).toEqual([
      expect.stringContaining("public image path; import the file from the slice assets"),
    ]);
  });
  it.each([
    {
      name: "relative asset",
      file: "widgets/example/ui/Example.tsx",
      text: 'const src = "./assets/images/x.svg";',
    },
    {
      name: "Sanity CDN",
      file: "widgets/example/ui/Example.tsx",
      text: 'const src = "https://cdn.sanity.io/images/x.svg";',
    },
    {
      name: "test fixture",
      file: "widgets/example/ui/Example.test.tsx",
      text: 'const src = "/images/x.svg";',
    },
  ])("allows $name", ({ file, text }) => {
    expect(checkPublicImagePaths(source(file), text)).toEqual([]);
  });
});

// Class fixtures are built from parts so that Tailwind does not see them as utilities.
const cls = (...parts: string[]) => parts.join("-");

describe("color tokens", () => {
  it.each([
    {
      name: "hex class",
      file: "widgets/example/ui/Example.tsx",
      text: `<p className="${cls("text", "[#E43A3A]")}" />`,
    },
    {
      name: "rgb class with a variant",
      file: "widgets/example/ui/Example.tsx",
      text: `"md:${cls("bg", "[rgb(0_0_0/50%)]")}"`,
    },
    {
      name: "color inside another arbitrary value",
      file: "widgets/example/ui/Example.tsx",
      text: `"${cls("sha" + "dow", "[0_0_4px_#000]")}"`,
    },
    {
      name: "palette class",
      file: "widgets/example/ui/Example.tsx",
      text: `"hover:${cls("bg", "gray", "50")}"`,
    },
    {
      name: "palette border side",
      file: "widgets/example/model/example.ts",
      text: `"${cls("border", "l", "amber", "300")}"`,
    },
    {
      name: "hex in a CSS module",
      file: "widgets/example/ui/Example.module.css",
      text: ".a {\n  color: #07152c;\n}",
    },
    {
      name: "color function in a CSS module",
      file: "widgets/example/ui/Example.module.css",
      text: ".a { box-shadow: 0 3px 22px rgb(7 21 44 / 25%); }",
    },
    {
      name: "named color in a CSS module",
      file: "widgets/example/ui/Example.module.css",
      text: ".a {\n  color: Red;\n}",
    },
    {
      name: "named color in a shorthand",
      file: "widgets/example/ui/Example.module.css",
      text: ".a { border: 1px solid white }",
    },
    {
      name: "palette class in @apply",
      file: "widgets/example/ui/Example.module.css",
      text: `.a { @apply rounded-xl ${cls("bg", "gray", "50")}; }`,
    },
  ])("rejects $name", ({ file, text }) => {
    expect(checkColorTokens(source(file), text)).toEqual([
      expect.stringContaining("raw color; use a theme color from src/app/globals.css"),
    ]);
  });
  it.each([
    {
      name: "theme classes",
      file: "widgets/example/ui/Example.tsx",
      text: `"${cls("text", "main")} ${cls("bg", "panel")} ${cls("border", "line")} ${cls("text", "red")}"`,
    },
    {
      name: "SVG attribute",
      file: "widgets/example/ui/Example.tsx",
      text: '<path fill="#E43A3A" />',
    },
    {
      name: "theme variable in a CSS module",
      file: "widgets/example/ui/Example.module.css",
      text: ".a:hover { color: var(--color-main); }",
    },
    {
      name: "comment in a CSS module",
      file: "widgets/example/ui/Example.module.css",
      text: "/* was #e43a3a */ .a { color: var(--color-main); }",
    },
    {
      name: "url fragment in a CSS module",
      file: "widgets/example/ui/Example.module.css",
      text: ".a { fill: url(#abc); mask: url(#fade) }",
    },
    {
      name: "url fragment in a class",
      file: "widgets/example/ui/Example.tsx",
      text: `"${cls("fill", "[url(#abc)]")}"`,
    },
    {
      name: "transparent, currentColor and variables in a CSS module",
      file: "widgets/example/ui/Example.module.css",
      text: ".a { background: transparent; border-color: currentColor; color: var(--color-white); }",
    },
    {
      name: "color word in a property without colors",
      file: "widgets/example/ui/Example.module.css",
      text: ".a { animation-name: tan; grid-area: gold; }",
    },
    {
      name: "pseudo-class in a selector",
      file: "widgets/example/ui/Example.module.css",
      text: ".a:hover .red { color: var(--color-main); }",
    },
    { name: "globals.css", file: "app/globals.css", text: "@theme { --color-main: #e43a3a; }" },
    {
      name: "test fixture",
      file: "widgets/example/ui/Example.test.tsx",
      text: `"${cls("text", "[#fff]")}"`,
    },
  ])("allows $name", ({ file, text }) => {
    expect(checkColorTokens(source(file), text)).toEqual([]);
  });
});

describe("className joins", () => {
  const file = source("widgets/example/ui/Example.tsx");
  it.each([
    { name: "template literal", text: "<p className={`item ${open ? 'item-open' : ''}`} />" },
    { name: "conditional", text: '<p className={open ? "item-open" : "item"} />' },
    { name: "parenthesized conditional", text: '<p className={(open ? "item-open" : "item")} />' },
    { name: "+ join", text: '<p className={"item " + extra} />' },
    { name: "prop ending in ClassName", text: "<Card titleClassName={`item ${extra}`} />" },
    { name: "object property", text: "const styles = { className: `item ${extra}` };" },
    { name: "&& join", text: '<p className={open && "item-open"} />' },
    { name: "|| join", text: '<p className={extra || "item"} />' },
    { name: ".join()", text: '<p className={["item", extra].join(" ")} />' },
    {
      name: "conditional in a classNames slot",
      text: '<Calendar classNames={{ months: open ? "item-open" : "item" }} />',
    },
    {
      name: "template literal in a classNames object property",
      text: "const slots = { classNames: { day: `item ${extra}` } };",
    },
  ])("rejects $name", ({ text }) => {
    expect(checkClassNameJoins(file, text)).toEqual([
      expect.stringContaining("joins classes by hand; use cn() from @/shared/lib"),
    ]);
  });
  it.each([
    { name: "clsx", text: 'import { clsx } from "clsx";' },
    { name: "tailwind-merge", text: 'import { twMerge } from "tailwind-merge";' },
  ])("rejects $name outside cn()", ({ text }) => {
    expect(checkClassNameJoins(file, text)).toEqual([
      expect.stringContaining("is used only inside cn(); import cn from @/shared/lib"),
    ]);
  });
  it.each([
    { name: "plain string", file, text: '<p className="item" />' },
    {
      name: "cn() call",
      file,
      text: '<p className={cn("item", open && "item-open", className)} />',
    },
    { name: "identifier", file, text: "<p className={styles.item} />" },
    { name: "template literal without values", file, text: "<p className={`item`} />" },
    { name: "conditional in another prop", file, text: '<p title={open ? "a" : "b"} />' },
    {
      name: "cn() in a classNames slot",
      file,
      text: '<Calendar classNames={{ months: cn(open ? "item-open" : "item") }} />',
    },
    {
      name: "clsx and tailwind-merge inside cn()",
      file: source("shared/lib/cn.ts"),
      text: 'import { clsx } from "clsx";\nimport { extendTailwindMerge } from "tailwind-merge";',
    },
    {
      name: "a file whose name contains test",
      file: source("widgets/example/ui/latest.tsx"),
      text: '<p className="item" />',
    },
    {
      name: "test file",
      file: source("widgets/example/ui/Example.test.tsx"),
      text: "<p className={`item ${extra}`} />",
    },
  ])("allows $name", ({ file: target, text }) => {
    expect(checkClassNameJoins(target, text)).toEqual([]);
  });
});

describe("Sanity client ownership", () => {
  it.each([
    {
      name: "SDK from a widget",
      file: "widgets/example/ui/Example.tsx",
      text: 'import { createClient } from "@sanity/client";',
    },
    {
      name: "SDK from a page",
      file: "app/example/page.tsx",
      text: 'import * as sanity from "@sanity/client";',
    },
    {
      name: "aliased client from a page",
      file: "app/example/page.tsx",
      text: 'import { sanityClient as client } from "@/shared/api/server";',
    },
    {
      name: "users client from a widget",
      file: "widgets/example/ui/Example.tsx",
      text: 'import { sanityUsersClient } from "@/shared/api/users-server";',
    },
    {
      name: "token factory from a widget",
      file: "widgets/example/ui/Example.tsx",
      text: 'import { getSanityTokenClient as client } from "@/shared/api/server";',
    },
    {
      name: "relative public entry",
      file: "widgets/example/ui/Example.tsx",
      text: 'import { sanityClient } from "../../../shared/api/server";',
    },
    {
      name: "namespace entry",
      file: "widgets/example/ui/Example.tsx",
      text: 'import * as api from "@/shared/api/server";',
    },
    {
      name: "dynamic SDK import",
      file: "app/example/page.tsx",
      text: 'const client = import("@sanity/client");',
    },
    {
      name: "client re-export",
      file: "widgets/example/index.ts",
      text: 'export { sanityClient } from "@/shared/api/server";',
    },
    {
      name: "SDK type import",
      file: "widgets/example/model/types.ts",
      text: 'import type { SanityClient } from "@sanity/client";',
    },
  ])("rejects $name", ({ file, text }) => {
    expect(checkSanityClientImports(source(file), text)).toEqual([
      expect.stringContaining("Sanity client access is restricted to API modules"),
    ]);
  });
  it.each([
    {
      name: "entity API",
      file: "entities/example/api/content.ts",
      text: 'import { sanityClient } from "@/shared/api/server"; import { createClient } from "@sanity/client";',
    },
    {
      name: "feature API",
      file: "features/example/api/content.ts",
      text: 'import { getSanityTokenClient } from "@/shared/api/server";',
    },
    {
      name: "shared API",
      file: "shared/api/sanity/client.ts",
      text: 'import { createClient } from "@sanity/client";',
    },
    {
      name: "test fixture",
      file: "widgets/example/ui/Example.test.tsx",
      text: 'import { sanityClient } from "@/shared/api/server";',
    },
    {
      name: "cache tags only",
      file: "widgets/example/ui/Example.tsx",
      text: 'import { SANITY_CACHE_TAGS, sanityFetchOptions } from "@/shared/api/server";',
    },
    {
      name: "comments and strings",
      file: "app/example/page.tsx",
      text: '// import { createClient } from "@sanity/client";\nconst text = "import(@sanity/client)";',
    },
  ])("allows $name", ({ file, text }) => {
    expect(checkSanityClientImports(source(file), text)).toEqual([]);
  });
});

describe("strict layer boundaries", () => {
  it.each([
    "components/Example.tsx",
    "lib/example.ts",
    "schemas/example.ts",
    "hooks/example.ts",
    "context/example.tsx",
    "contracts/example.ts",
    "constants/example.ts",
    "regex/example.ts",
    "utils/example.ts",
    "types/example.ts",
  ])("rejects the old source and target path %s", (file) => {
    expect(checkImport(source(file), "@/shared/ui")).toMatch(/unclassified/);
    expect(checkImport(source("app/page.tsx"), "@/" + file)).toMatch(/unclassified/);
    expect(checkImport(source(file), "react")).toMatch(/unclassified/);
  });
  it.each([
    ["widgets/first/ui/Example.tsx", "@/widgets/second"],
    ["widgets/first/ui/Example.tsx", "@/widgets/second/ui/Example"],
    ["features/first/api/example.ts", "@/features/second/server"],
    ["features/first/model/example.ts", "@/features/second/model/example"],
  ])("rejects a neighbouring slice from %s to %s", (file, specifier) => {
    expect(checkImport(source(file), specifier)).toMatch(/cross-slice/);
  });
  it.each(["@/entities/user", "@/entities/user/server"])(
    "allows an entity to import the public entry %s",
    (specifier) => {
      expect(checkImport(source("entities/session/api/example.ts"), specifier)).toBeNull();
    },
  );
  it("requires entry paths without an explicit index", () => {
    expect(checkImport(source("widgets/example/ui/Example.tsx"), "@/shared/ui/index")).toBe(
      "explicit /index import; use the slice entry path",
    );
    expect(checkImport(source("widgets/example/ui/Example.tsx"), "../index")).toBe(
      "explicit /index import; use the slice entry path",
    );
    expect(checkImport(source("widgets/example/ui/Example.tsx"), "@/shared/ui")).toBeNull();
  });
  it("allows the existing root proxy convention and rejects an arbitrary root file", () => {
    expect(checkImport(source("proxy.ts"), "@/entities/session/token")).toBeNull();
    expect(checkImport(source("unexpected.ts"), "react")).toMatch(/unclassified/);
  });
});

it.each(["mock", "doMock"])("rejects explicit /index targets of vi.%s", (method) => {
  const file = source("widgets/example/ui/Example.test.tsx");
  const bad = checkMockTargets(file, `vi.${method}("@/shared/ui/index");`);
  expect(bad.checked).toBe(1);
  expect(bad.violations).toEqual([
    expect.stringContaining("explicit /index mock target; use the slice entry path"),
  ]);
  const quote = String.fromCharCode(96);
  const badTemplate = checkMockTargets(
    file,
    "vi." + method + "(" + quote + "@/shared/ui/index" + quote + ");",
  );
  expect(badTemplate.checked).toBe(1);
  expect(badTemplate.violations).toEqual([
    expect.stringContaining("explicit /index mock target; use the slice entry path"),
  ]);
  const good = checkMockTargets(file, `vi.${method}("@/shared/ui");`);
  expect(good.checked).toBe(1);
  expect(good.violations).toEqual([]);
});

describe("lint directives", () => {
  const file = source("entities/example/model/example.test.tsx");
  const violation = (line: number) =>
    `${path.relative(path.dirname(src), file)}:${line}: eslint-disable must be a next-line directive with rules and a reason`;

  it.each([
    "/* eslint-disable example -- reason */",
    "// eslint-disable-line example -- reason",
    "// eslint-disable example -- reason",
    "// eslint-disable-next-line",
    "// eslint-disable-next-line -- reason",
    "// eslint-disable-next-line example",
    "// eslint-disable-next-line example --",
    "/* eslint-disable-next-line example -- reason */",
  ])("rejects %s", (text) => {
    expect(checkLintDirectives(file, text)).toEqual([violation(1)]);
  });

  it("accepts next-line directives with rules and a reason", () => {
    for (const text of [
      "// eslint-disable-next-line @next/next/no-img-element -- тест подменяет next/image",
      "// eslint-disable-next-line one, @plugin/rule-name -- fixture reason",
    ])
      expect(checkLintDirectives(file, text)).toEqual([]);
  });

  it("ignores directive-like strings and reports the comment line, including JSX comments", () => {
    const text = [
      'const s = "// eslint-disable";',
      "const t = `text ${s} // eslint-disable`;",
      'const a = <div title="eslint-disable" />;',
      "// eslint-disable example",
      "const b = <div>{/* eslint-disable-next-line example */}</div>;",
    ].join("\n");
    expect(checkLintDirectives(file, text)).toEqual([violation(4), violation(5)]);
  });

  it.each([
    "const a = <div>// eslint-disable foo</div>;",
    "const b = <div>/* eslint-disable foo */</div>;",
  ])("ignores directive-like JSX text: %s", (text) => {
    expect(checkLintDirectives(file, text)).toEqual([]);
  });
});
