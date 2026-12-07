import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, expect, it } from "vitest";

import { checkServerOnly } from "./check-server-only.mts";

const parent = path.resolve(tmpdir());
const roots: string[] = [];
async function fixture(files: Record<string, string>) {
  const root = await mkdtemp(path.join(parent, "rich-tour-server-only-"));
  roots.push(root);
  for (const [file, source] of Object.entries(files)) {
    const target = path.join(root, file);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, source);
  }
  return root;
}
afterEach(async () => {
  for (const root of roots.splice(0)) {
    if (path.dirname(root) !== parent || !path.basename(root).startsWith("rich-tour-server-only-"))
      throw new Error("Unexpected temporary path");
    await rm(root, { recursive: true, force: true });
  }
});
it("finds private environment reads while allowing marked modules, public variables and NODE_ENV", async () => {
  const root = await fixture({
    "private.ts": "export const x = process.env.PRIVATE_FIXTURE",
    "marked.ts": "import 'server-only'; export const x = process.env.PRIVATE_FIXTURE",
    "public.ts":
      "export const x = process.env.NEXT_PUBLIC_FIXTURE; const mode = process.env.NODE_ENV",
  });
  const result = await checkServerOnly(root);
  expect(result.violations).toEqual([
    'private.ts: missing import "server-only" for PRIVATE_FIXTURE',
  ]);
});
it("excludes Next route handlers and tests by their features", async () => {
  const root = await fixture({
    "app/api/fixture/route.ts": "export const x = process.env.PRIVATE_FIXTURE",
    "private.test.ts": "const x = process.env.PRIVATE_FIXTURE",
    "__tests__/fixture.ts": "const x = process.env.PRIVATE_FIXTURE",
    "ordinary.ts": "const x = process.env.PRIVATE_FIXTURE",
  });
  expect((await checkServerOnly(root)).violations).toEqual([
    'ordinary.ts: missing import "server-only" for PRIVATE_FIXTURE',
  ]);
});
it("checks the proxy and the modules it imports like any other source file", async () => {
  const root = await fixture({
    "proxy.ts": 'import "@/lib/direct"; const own = process.env.PROXY_FIXTURE',
    "lib/direct.ts": 'export { x } from "./indirect.js"; const a = process.env.DIRECT_FIXTURE',
    "lib/indirect.ts": 'import "./direct"; export const x = process.env.INDIRECT_FIXTURE',
    "lib/marked.ts": 'import "server-only"; export const x = process.env.MARKED_FIXTURE',
  });
  expect((await checkServerOnly(root)).violations).toEqual([
    'lib/direct.ts: missing import "server-only" for DIRECT_FIXTURE',
    'lib/indirect.ts: missing import "server-only" for INDIRECT_FIXTURE',
    'proxy.ts: missing import "server-only" for PROXY_FIXTURE',
  ]);
});
it("checks bracket access and ignores comments and string literals", async () => {
  const root = await fixture({
    "private.ts": 'const x = process.env["PRIVATE_FIXTURE"]',
    "text.ts": '// process.env.PRIVATE_FIXTURE\nconst text = "process.env.PRIVATE_FIXTURE"',
  });
  expect((await checkServerOnly(root)).violations).toEqual([
    'private.ts: missing import "server-only" for PRIVATE_FIXTURE',
  ]);
});

it.each([
  ["const { PRIVATE_FIXTURE } = process.env", "PRIVATE_FIXTURE"],
  ["const { PRIVATE_FIXTURE: alias } = process.env", "PRIVATE_FIXTURE"],
  ['const { "PRIVATE_FIXTURE": alias } = process.env', "PRIVATE_FIXTURE"],
  ["const { ...rest } = process.env", "process.env (whole object)"],
  ["const { [name]: value } = process.env", "process.env (whole object)"],
  ["const x = process.env[name]", "process.env (whole object)"],
  ["const x = Object.entries(process.env)", "process.env (whole object)"],
  ["const env = process.env", "process.env (whole object)"],
])("checks private environment in %s", async (source, reason) => {
  const root = await fixture({
    "private.ts": source,
    "Client.tsx": '"use client"; import "./private";',
  });
  expect((await checkServerOnly(root)).violations).toEqual([
    `Client/server boundary: Client.tsx -> private.ts: reads private environment: ${reason}`,
    `private.ts: missing import "server-only" for ${reason}`,
  ]);
});

it("allows destructured public names and marked whole environment reads", async () => {
  const root = await fixture({
    "public.ts": "const { NODE_ENV, NEXT_PUBLIC_A } = process.env",
    "marked.ts": 'import "server-only"; const env = process.env',
  });
  expect((await checkServerOnly(root)).violations).toEqual([]);
});

it.each([
  ['import "server-only"; export const x = 1;', 'imports "server-only"'],
  [
    'import "server-only"; export const x = process.env.PRIVATE_FIXTURE;',
    "reads private environment: PRIVATE_FIXTURE",
  ],
  [
    'import { readFile } from "node:fs/promises"; export const x = readFile;',
    'imports "node:fs/promises"',
  ],
  ['import { cookies } from "next/headers"; export const x = cookies;', 'imports "next/headers"'],
])("finds a transitive client/server violation and its chain: %s", async (code, reason) => {
  const root = await fixture({
    "Client.tsx": '"use client"; import { x } from "./middle"; export const value = x;',
    "middle.ts": 'export { x } from "./private";',
    "private.ts": code,
  });
  const result = await checkServerOnly(root);
  expect(result.violations).toContain(
    `Client/server boundary: Client.tsx -> middle.ts -> private.ts: ${reason}`,
  );
  expect(result.clientFiles).toBe(3);
});

it.each(["server", "users-server", "token"])(
  "rejects a reachable server slice entry: %s",
  async (entry) => {
    const root = await fixture({
      "Client.tsx": `"use client"; import { x } from "@/entities/example/${entry}"; export const value = x;`,
      [`entities/example/${entry}.ts`]: "export const x = 1;",
    });
    expect((await checkServerOnly(root)).violations).toContain(
      `Client/server boundary: Client.tsx -> entities/example/${entry}.ts: is a server slice entry`,
    );
  },
);

it.each([
  'import type { T } from "./private";',
  'import { type T } from "./private";',
  'export type { T } from "./private";',
  'export { type T } from "./private";',
])("does not follow type-only client dependencies: %s", async (statement) => {
  const root = await fixture({
    "Client.tsx": `"use client"; ${statement} export const value = 1;`,
    "private.ts":
      'import "server-only"; import { readFile } from "node:fs/promises"; export type T = typeof readFile;',
  });
  const result = await checkServerOnly(root);
  expect(result.violations).toEqual([]);
  expect(result.clientFiles).toBe(1);
});

it("follows dynamic imports and value re-exports through cycles", async () => {
  const root = await fixture({
    "Client.tsx": '"use client"; export const load = () => import("./middle.js");',
    "middle.ts": 'export { x } from "./private"; export { load } from "./Client";',
    "private.ts": 'import "server-only"; export const x = 1;',
  });
  const result = await checkServerOnly(root);
  expect(result.clientFiles).toBe(3);
  expect(result.violations).toEqual([
    'Client/server boundary: Client.tsx -> middle.ts -> private.ts: imports "server-only"',
  ]);
});

it("allows public environment reads and ignores test-only client roots", async () => {
  const root = await fixture({
    "Client.tsx":
      '"use client"; export const value = process.env.NEXT_PUBLIC_FIXTURE; const mode = process.env.NODE_ENV;',
    "Client.test.tsx": '"use client"; import "server-only"; import "node:fs";',
    "__tests__/Client.tsx": '"use client"; import "server-only";',
  });
  const result = await checkServerOnly(root);
  expect(result.violations).toEqual([]);
  expect(result.clientFiles).toBe(1);
});
