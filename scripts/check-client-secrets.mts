import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

async function walk(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(file)));
    else files.push(file);
  }
  return files;
}

// Environment values are never returned or included in diagnostics.
export async function scanClientSecrets(
  root = process.cwd(),
  environment: NodeJS.ProcessEnv = process.env,
  envFileName = ".env.local",
) {
  const envFile = path.resolve(root, envFileName);
  if (!existsSync(envFile)) throw new Error("Client secret scan requires .env.local.");
  const build = path.resolve(root, ".next");
  const staticDirectory = path.join(build, "static");
  if (!existsSync(build) || !existsSync(staticDirectory))
    throw new Error("run npm run build first");
  const keys = [...(await readFile(envFile, "utf8")).matchAll(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=/gm)]
    // The key group is not optional, so every match has it.
    .flatMap(([, key]) => (key === undefined ? [] : [key]))
    .filter((key) => !key.startsWith("NEXT_PUBLIC_"));
  const values = keys
    .map((key): [string, string | undefined] => [key, environment[key]])
    .filter((item): item is [string, string] => Boolean(item[1] && item[1].length >= 12));
  const appDirectory = path.join(build, "server", "app");
  const files = [
    ...(await walk(staticDirectory)),
    ...(existsSync(appDirectory)
      ? (await walk(appDirectory)).filter((file) => /\.(html|rsc|body)$/.test(file))
      : []),
  ];
  const chunks = await Promise.all(files.map((file) => readFile(file)));
  const matches = values.filter(([, value]) =>
    chunks.some((chunk) => chunk.includes(Buffer.from(value))),
  );
  return { files: files.length, values: values.length, matches: matches.map(([key]) => key) };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const result = await scanClientSecrets();
    console.log(
      `Client secret scan: ${result.files} files; ${result.values} private environment values checked; ${result.matches.length} matches.`,
    );
    for (const key of result.matches) console.error(`Value for ${key} found in browser artifacts.`);
    if (result.matches.length) process.exitCode = 1;
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Client secret scan failed.");
    process.exitCode = 1;
  }
}
