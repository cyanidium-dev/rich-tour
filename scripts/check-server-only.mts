import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const codeExtensions = [".ts", ".tsx", ".mts", ".cts", ".js", ".jsx", ".mjs", ".cjs"];
async function walk(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(file)));
    else if (codeExtensions.includes(path.extname(file))) files.push(file);
  }
  return files;
}
const wholeEnvironment = "process.env (whole object)";

function isProcessEnv(node: ts.Node): node is ts.PropertyAccessExpression {
  return (
    ts.isPropertyAccessExpression(node) &&
    node.name.text === "env" &&
    ts.isIdentifier(node.expression) &&
    node.expression.text === "process"
  );
}

function envNames(node: ts.PropertyAccessExpression): string[] {
  let use: ts.Expression = node;
  while (
    ts.isParenthesizedExpression(use.parent) ||
    ts.isNonNullExpression(use.parent) ||
    ts.isAsExpression(use.parent) ||
    ts.isSatisfiesExpression(use.parent) ||
    ts.isTypeAssertionExpression(use.parent)
  )
    use = use.parent;
  const parent = use.parent;
  if (ts.isPropertyAccessExpression(parent) && parent.expression === use) return [parent.name.text];
  if (
    ts.isElementAccessExpression(parent) &&
    parent.expression === use &&
    ts.isStringLiteral(parent.argumentExpression)
  )
    return [parent.argumentExpression.text];
  if (
    ts.isVariableDeclaration(parent) &&
    parent.initializer === use &&
    ts.isObjectBindingPattern(parent.name)
  ) {
    return parent.name.elements.map(({ dotDotDotToken, name, propertyName = name }) =>
      !dotDotDotToken && (ts.isIdentifier(propertyName) || ts.isStringLiteral(propertyName))
        ? propertyName.text
        : wholeEnvironment,
    );
  }
  return [wholeEnvironment];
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

function privateEnvNames(ast: ts.SourceFile) {
  const names = new Set<string>();
  const visit = (node: ts.Node) => {
    if (isProcessEnv(node)) {
      for (const name of envNames(node))
        if (name !== "NODE_ENV" && !name.startsWith("NEXT_PUBLIC_")) names.add(name);
    }
    ts.forEachChild(node, visit);
  };
  visit(ast);
  return names;
}

function hasClientDirective(ast: ts.SourceFile) {
  for (const statement of ast.statements) {
    if (!ts.isExpressionStatement(statement) || !ts.isStringLiteral(statement.expression))
      return false;
    if (statement.expression.text === "use client") return true;
  }
  return false;
}

function isTest(file: string) {
  return /\.(test|spec)\.[cm]?[jt]sx?$/.test(file) || file.split("/").includes("__tests__");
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
    [...asts].map(([file, ast]) => [
      process.platform === "win32" ? file.toLowerCase() : file,
      { file, ast },
    ]),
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
    return undefined;
  }
  const violations: string[] = [];
  let checked = 0;
  for (const [file, ast] of asts) {
    const relative = path.relative(srcRoot, file).split(path.sep).join("/");
    if (isTest(relative)) continue;
    checked++;
    if (relative.startsWith("app/") && path.basename(file) === "route.ts") continue;
    const marked = ast.statements.some(
      (node) =>
        ts.isImportDeclaration(node) &&
        ts.isStringLiteral(node.moduleSpecifier) &&
        node.moduleSpecifier.text === "server-only",
    );
    if (marked) continue;
    const names = privateEnvNames(ast);
    if (names.size)
      violations.push(
        `${relative}: missing import "server-only" for ${[...names].sort().join(", ")}`,
      );
  }
  const relativePath = (file: string) => path.relative(srcRoot, file).split(path.sep).join("/");
  const clients = [...asts].filter(
    ([file, ast]) => !isTest(relativePath(file)) && hasClientDirective(ast),
  );
  const reachable = new Set<string>();
  const clientQueue = clients.map(([file, ast]) => ({ file, ast, chain: [relativePath(file)] }));
  // The array iterator re-reads the length, so entries pushed below are visited too.
  for (const { file, ast, chain } of clientQueue) {
    if (reachable.has(file)) continue;
    reachable.add(file);
    const imports = runtimeImports(ast);
    const reasons: string[] = [];
    if (imports.includes("server-only")) reasons.push('imports "server-only"');
    const names = privateEnvNames(ast);
    if (names.size) reasons.push(`reads private environment: ${[...names].sort().join(", ")}`);
    const serverImports = imports.filter(
      (specifier) => specifier.startsWith("node:") || specifier === "next/headers",
    );
    for (const specifier of serverImports) reasons.push(`imports "${specifier}"`);
    if (
      /^(widgets|features|entities|shared)\/[^/]+\/(server|token|[^/]+-server)\.[cm]?tsx?$/.test(
        relativePath(file),
      )
    ) {
      reasons.push("is a server slice entry");
    }
    for (const reason of reasons) {
      violations.push(`Client/server boundary: ${chain.join(" -> ")}: ${reason}`);
    }
    for (const specifier of imports) {
      const target = resolve(file, specifier);
      if (target && !reachable.has(target.file))
        clientQueue.push({ ...target, chain: [...chain, relativePath(target.file)] });
    }
  }
  return {
    checked,
    clientFiles: reachable.size,
    violations: violations.sort(),
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const result = await checkServerOnly();
    for (const violation of result.violations) console.error(violation);
    console.log(
      `Server-only: checked ${result.checked} source files; ${result.violations.length} violations.`,
    );
    console.log(`Client graph: checked ${result.clientFiles} reachable source files.`);
    if (result.violations.length) process.exitCode = 1;
  } catch {
    console.error("Server-only check could not read source files.");
    process.exitCode = 1;
  }
}
