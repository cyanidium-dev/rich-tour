import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

// Server components import `@/shared/ui`, and `next dev` evaluates every module this index
// re-exports. framer-motion 13 creates motion components only on the client, so a module that
// uses framer-motion values must be a client module, or every page fails with a server error.
const directory = path.dirname(fileURLToPath(import.meta.url));

function resolveModule(specifier: string) {
  const base = path.join(directory, specifier);
  const candidates = [".ts", ".tsx", "/index.ts", "/index.tsx"].map((suffix) => base + suffix);
  const file = candidates.find((candidate) => existsSync(candidate));
  if (!file) throw new Error(`Cannot resolve ${specifier}`);
  return file;
}

const reexported = [
  ...readFileSync(path.join(directory, "index.ts"), "utf8").matchAll(/from "(\.\/[^"]+)"/g),
]
  .map(([, specifier]) => specifier ?? "")
  // Images and other assets are not code modules.
  .filter((specifier) => !/\.(svg|png|jpe?g|webp|gif)$/.test(specifier))
  .map(resolveModule);

const usesFramerMotionValues = (source: string) =>
  /^import\s+(?!type\s)[^;]*from\s+"framer-motion"/m.test(source);

const isClientModule = (source: string) => /^\s*["']use client["'];/.test(source);

it("finds the modules re-exported from the shared UI index", () => {
  expect(reexported.map((file) => path.basename(file))).toContain("motionTags.ts");
});

it("marks every re-exported module that uses framer-motion values as a client module", () => {
  const serverModules = reexported
    .filter((file) => {
      const source = readFileSync(file, "utf8");
      return usesFramerMotionValues(source) && !isClientModule(source);
    })
    .map((file) => path.relative(directory, file).replaceAll("\\", "/"));
  expect(serverModules).toEqual([]);
});
