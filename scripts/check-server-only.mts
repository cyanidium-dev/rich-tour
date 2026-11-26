import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const codeExtensions = [".ts", ".tsx", ".mts", ".cts", ".js", ".jsx", ".mjs", ".cjs"];
async function walk(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  return (
    await Promise.all(
      entries.map((entry) => {
        const file = path.join(directory, entry.name);
        return entry.isDirectory()
          ? walk(file)
          : codeExtensions.includes(path.extname(file))
            ? [file]
            : [];
      }),
    )
  ).flat();
}
function envName(node: ts.Node): string | undefined {
  const parent =
    ts.isPropertyAccessExpression(node) || ts.isElementAccessExpression(node)
      ? node.expression
      : undefined;
  if (
    !parent ||
    !ts.isPropertyAccessExpression(parent) ||
    parent.name.text !== "env" ||
    !ts.isIdentifier(parent.expression) ||
    parent.expression.text !== "process"
  )
    return;
  if (ts.isPropertyAccessExpression(node)) return node.name.text;
  if (
    ts.isElementAccessExpression(node) &&
    node.argumentExpression &&
    ts.isStringLiteral(node.argumentExpression)
  )
    return node.argumentExpression.text;
}
function runtimeImports(ast: ts.SourceFile) {
  const imports: string[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const clause = node.importClause;
      const typesOnly =
        clause?.isTypeOnly ||
        (clause &&
          !clause.name &&
          clause.namedBindings &&
          ts.isNamedImports(clause.namedBindings) &&
          clause.namedBindings.elements.length > 0 &&
          clause.namedBindings.elements.every((element) => element.isTypeOnly));
      if (!typesOnly) imports.push(node.moduleSpecifier.text);
    } else if (
      ts.isExportDeclaration(node) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      const typesOnly =
        node.isTypeOnly ||
        (node.exportClause &&
          ts.isNamedExports(node.exportClause) &&
          node.exportClause.elements.length > 0 &&
          node.exportClause.elements.every((element) => element.isTypeOnly));
      if (!typesOnly) imports.push(node.moduleSpecifier.text);
    } else if (
      ts.isCallExpression(node) &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        (ts.isIdentifier(node.expression) && node.expression.text === "require")) &&
      node.arguments[0] &&
      ts.isStringLiteral(node.arguments[0])
    )
      imports.push(node.arguments[0].text);
    ts.forEachChild(node, visit);
  };
  visit(ast);
  return imports;
}

export async function checkServerOnly(
  srcRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src"),
) {
  srcRoot = path.resolve(srcRoot);
  const files = await walk(srcRoot);
  const asts = new Map(
    await Promise.all(
      files.map(
        async (file) =>
          [
            file,
            ts.createSourceFile(file, await readFile(file, "utf8"), ts.ScriptTarget.Latest, true),
          ] as const,
      ),
    ),
  );
  const lookup = new Map(
    files.map((file) => [process.platform === "win32" ? file.toLowerCase() : file, file]),
  );
  function resolve(from: string, specifier: string) {
    const base = specifier.startsWith("@/")
      ? path.resolve(srcRoot, specifier.slice(2))
      : specifier.startsWith(".")
        ? path.resolve(path.dirname(from), specifier)
        : null;
    if (
      !base ||
      path.relative(srcRoot, base).startsWith("..") ||
      path.isAbsolute(path.relative(srcRoot, base))
    )
      return;
    const stem = base.replace(/\.(js|jsx|mjs|cjs)$/, "");
    for (const candidate of [
      base,
      ...codeExtensions.map((extension) => stem + extension),
      ...codeExtensions.map((extension) => path.join(base, "index" + extension)),
    ]) {
      const found = lookup.get(process.platform === "win32" ? candidate.toLowerCase() : candidate);
      if (found) return found;
    }
  }
  const proxyFiles = new Set<string>();
  const queue = [path.join(srcRoot, "proxy.ts")];
  while (queue.length) {
    const file = queue.pop()!;
    if (proxyFiles.has(file) || !asts.has(file)) continue;
    proxyFiles.add(file);
    for (const specifier of runtimeImports(asts.get(file)!)) {
      const target = resolve(file, specifier);
      if (target) queue.push(target);
    }
  }
  const violations: string[] = [];
  let checked = 0;
  for (const [file, ast] of asts) {
    const relative = path.relative(srcRoot, file).split(path.sep).join("/");
    if (/\.(test|spec)\.[cm]?[jt]sx?$/.test(relative) || relative.split("/").includes("__tests__"))
      continue;
    checked++;
    if ((relative.startsWith("app/") && path.basename(file) === "route.ts") || proxyFiles.has(file))
      continue;
    const marked = ast.statements.some(
      (node) =>
        ts.isImportDeclaration(node) &&
        ts.isStringLiteral(node.moduleSpecifier) &&
        node.moduleSpecifier.text === "server-only",
    );
    if (marked) continue;
    const names = new Set<string>();
    const visit = (node: ts.Node) => {
      const name = envName(node);
      if (name && name !== "NODE_ENV" && !name.startsWith("NEXT_PUBLIC_")) names.add(name);
      ts.forEachChild(node, visit);
    };
    visit(ast);
    if (names.size)
      violations.push(
        `${relative}: missing import "server-only" for ${[...names].sort().join(", ")}`,
      );
  }
  return { checked, proxyFiles: proxyFiles.size, violations: violations.sort() };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const result = await checkServerOnly();
    for (const violation of result.violations) console.error(violation);
    console.log(
      `Server-only: checked ${result.checked} source files; ${result.proxyFiles} proxy files; ${result.violations.length} violations.`,
    );
    if (result.violations.length) process.exitCode = 1;
  } catch {
    console.error("Server-only check could not read source files.");
    process.exitCode = 1;
  }
}
