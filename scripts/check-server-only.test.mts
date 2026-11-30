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
it("follows direct and transitive proxy imports, aliases, JS extensions and cycles without excluding unrelated files", async () => {
  const root = await fixture({
    "proxy.ts": 'import "@/lib/direct"',
    "lib/direct.ts": 'export { x } from "./indirect.js"; const a = process.env.DIRECT_FIXTURE',
    "lib/indirect.ts": 'import "./direct"; export const x = process.env.INDIRECT_FIXTURE',
    "unrelated.ts": "const x = process.env.PRIVATE_FIXTURE",
  });
  const result = await checkServerOnly(root);
  expect(result.proxyFiles).toBe(3);
  expect(result.violations).toEqual([
    'unrelated.ts: missing import "server-only" for PRIVATE_FIXTURE',
  ]);
});
it.each(['import type { T } from "./private"', 'export { type T } from "./private"'])(
  "does not treat a type-only import/export as a runtime proxy dependency: %s",
  async (statement) => {
    const root = await fixture({
      "proxy.ts": statement,
      "private.ts": "export type T = string; const x = process.env.PRIVATE_FIXTURE",
    });
    expect((await checkServerOnly(root)).violations).toHaveLength(1);
  },
);
it("checks bracket access and ignores comments and string literals", async () => {
  const root = await fixture({
    "private.ts": 'const x = process.env["PRIVATE_FIXTURE"]',
    "text.ts": '// process.env.PRIVATE_FIXTURE\nconst text = "process.env.PRIVATE_FIXTURE"',
  });
  expect((await checkServerOnly(root)).violations).toEqual([
    'private.ts: missing import "server-only" for PRIVATE_FIXTURE',
  ]);
});
