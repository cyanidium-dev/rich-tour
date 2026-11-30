import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, expect, it } from "vitest";

import { scanClientSecrets } from "./check-client-secrets.mts";

const roots: string[] = [];
const parent = path.resolve(tmpdir());
async function fixture() {
  const root = await mkdtemp(path.join(parent, "rich-tour-client-scan-"));
  roots.push(root);
  return root;
}
afterEach(async () => {
  for (const root of roots.splice(0)) {
    if (path.dirname(root) !== parent || !path.basename(root).startsWith("rich-tour-client-scan-"))
      throw new Error("Unexpected temporary path");
    await rm(root, { recursive: true, force: true });
  }
});
it("fails with exit 1 and a clear message when .env.local is absent", async () => {
  const root = await fixture();
  const result = spawnSync(
    process.execPath,
    [fileURLToPath(new URL("./check-client-secrets.mts", import.meta.url))],
    { cwd: root, encoding: "utf8", windowsHide: true },
  );
  expect(result.status).toBe(1);
  expect(result.stderr).toContain("requires .env.local");
});
it("requires a build instead of silently scanning no artifacts", async () => {
  const root = await fixture();
  await writeFile(path.join(root, "fixture-values.txt"), "PRIVATE_FIXTURE=ignored\n");
  await expect(scanClientSecrets(root, {}, "fixture-values.txt")).rejects.toThrow(
    "run npm run build first",
  );
});
it.each([
  ".next/static/data.css",
  ".next/static/data.bin",
  ".next/server/app/page.html",
  ".next/server/app/page.rsc",
  ".next/server/app/page.body",
])("finds a private fixture value in %s without returning the value", async (file) => {
  const root = await fixture();
  const value = "fixture-private-value-for-scanning";
  await mkdir(path.join(root, ".next/static"), { recursive: true });
  await mkdir(path.dirname(path.join(root, file)), { recursive: true });
  await writeFile(
    path.join(root, "fixture-values.txt"),
    "PRIVATE_FIXTURE=ignored\nNEXT_PUBLIC_FIXTURE=ignored\n",
  );
  await writeFile(path.join(root, file), value);
  const result = await scanClientSecrets(
    root,
    { PRIVATE_FIXTURE: value, NEXT_PUBLIC_FIXTURE: value },
    "fixture-values.txt",
  );
  expect(result.matches).toEqual(["PRIVATE_FIXTURE"]);
  expect(result.values).toBe(1);
  expect(JSON.stringify(result)).not.toContain(value);
});
it("allows private values in server-only JavaScript while scanning all static file types", async () => {
  const root = await fixture();
  const value = "fixture-server-only-private-value";
  await mkdir(path.join(root, ".next/static"), { recursive: true });
  await mkdir(path.join(root, ".next/server/app"), { recursive: true });
  await writeFile(path.join(root, "fixture-values.txt"), "PRIVATE_FIXTURE=ignored\n");
  await writeFile(path.join(root, ".next/static/data.map"), "public fixture");
  await writeFile(path.join(root, ".next/server/app/page.js"), value);
  expect(await scanClientSecrets(root, { PRIVATE_FIXTURE: value }, "fixture-values.txt")).toEqual({
    files: 1,
    values: 1,
    matches: [],
  });
});
