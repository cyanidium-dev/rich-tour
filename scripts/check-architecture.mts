import { statSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const srcRoot = path.join(root, "src");
const crmRoot = path.join(srcRoot, "shared", "api", "crm");
const crmEntry = path.join(srcRoot, "shared", "api", "crm-server.ts");
const insideCrm = (file: string) => file === crmRoot || file.startsWith(crmRoot + path.sep);
const layers = ["app", "widgets", "features", "entities", "shared"];
const extensions = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".mts", ".cts", ".cjs", ".css"]);

function location(file: string) {
  const relative = path.relative(srcRoot, file);
  if (relative.startsWith("..") || path.isAbsolute(relative)) return null;
  const parts = relative.split(path.sep);
  // split always returns at least one part.
  const [first = "", second] = parts;
  if (layers.includes(first)) {
    return { layer: first, slice: first === "app" ? null : second, parts };
  }
  if (parts.length === 1 && first === "proxy.ts") {
    return { layer: "app", slice: "proxy", parts };
  }
  return { layer: "unclassified", slice: null, parts };
}

function targetPath(sourceFile: string, specifier: string) {
  if (specifier.startsWith("@/")) return path.resolve(srcRoot, specifier.slice(2));
  if (specifier.startsWith(".")) return path.resolve(path.dirname(sourceFile), specifier);
  return null;
}

export function checkImport(sourceFile: string, specifier: string) {
  const source = location(sourceFile);
  const targetFile = targetPath(sourceFile, specifier);
  const target = targetFile ? location(targetFile) : null;
  if (!source) return null;
  if (targetFile && insideCrm(targetFile) && !insideCrm(sourceFile) && sourceFile !== crmEntry)
    return "private CRM import; use shared/api/crm-server";
  if (source.layer === "unclassified" || target?.layer === "unclassified")
    return "unclassified source path";
  if (specifier.endsWith("/index")) return "explicit /index import; use the slice entry path";
  if (!target) return null;
  const sourceRank = layers.indexOf(source.layer);
  const targetRank = layers.indexOf(target.layer);
  if (targetRank < sourceRank) return `upward import into ${target.layer}`;
  if (target.layer === "app") return null;
  if (!target.slice) return `missing slice in ${target.layer}`;
  if (source.layer === target.layer && source.slice === target.slice) return null;
  if (source.layer === target.layer && ["widgets", "features"].includes(source.layer))
    return `cross-slice import within ${source.layer}`;

  const tail = target.parts.slice(2);
  const [onlyPart] = tail;
  const entry =
    tail.length === 0 ||
    (tail.length === 1 &&
      onlyPart !== undefined &&
      /^(index|server|token|.+-server)$/.test(onlyPart.replace(/\.[^.]+$/, "")));
  if (!entry) return `import through a private file of ${target.layer}/${target.slice}`;
  return null;
}

async function* sourceFiles(directory: string): AsyncGenerator<string> {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) yield* sourceFiles(file);
    else if (entry.isFile() && extensions.has(path.extname(file))) yield file;
  }
}

function moduleSpecifiers(node: ts.Node, found: Array<{ specifier: string; start: number }>) {
  if (
    (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
    node.moduleSpecifier &&
    ts.isStringLiteral(node.moduleSpecifier)
  ) {
    found.push({ specifier: node.moduleSpecifier.text, start: node.moduleSpecifier.getStart() });
  }
  const [argument] = ts.isCallExpression(node) ? node.arguments : [];
  if (
    ts.isCallExpression(node) &&
    node.arguments.length === 1 &&
    argument !== undefined &&
    ts.isStringLiteral(argument) &&
    (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
      (ts.isIdentifier(node.expression) && node.expression.text === "require"))
  ) {
    found.push({ specifier: argument.text, start: argument.getStart() });
  }
  ts.forEachChild(node, (child) => moduleSpecifiers(child, found));
}

export function checkMockTargets(sourceFile: string, source: string, sourceRoot = srcRoot) {
  const ast = ts.createSourceFile(sourceFile, source, ts.ScriptTarget.Latest, true);
  const violations: string[] = [];
  let checked = 0;
  const methods = new Set(["mock", "doMock", "unmock", "importActual", "importMock"]);
  const visit = (node: ts.Node) => {
    if (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression) &&
      ts.isIdentifier(node.expression.expression) &&
      node.expression.expression.text === "vi" &&
      ["mock", "doMock"].includes(node.expression.name.text) &&
      node.arguments[0] &&
      (ts.isStringLiteral(node.arguments[0]) ||
        ts.isNoSubstitutionTemplateLiteral(node.arguments[0])) &&
      node.arguments[0].text.endsWith("/index")
    ) {
      const line = ast.getLineAndCharacterOfPosition(node.arguments[0].getStart(ast)).line + 1;
      violations.push(
        path.relative(root, sourceFile) +
          ":" +
          String(line) +
          ": " +
          node.arguments[0].text +
          ": explicit /index mock target; use the slice entry path",
      );
    }
    if (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression) &&
      ts.isIdentifier(node.expression.expression) &&
      node.expression.expression.text === "vi" &&
      methods.has(node.expression.name.text) &&
      node.arguments[0] &&
      (ts.isStringLiteral(node.arguments[0]) ||
        ts.isNoSubstitutionTemplateLiteral(node.arguments[0]))
    ) {
      const specifier = node.arguments[0].text;
      if (specifier.startsWith("@/") || specifier.startsWith(".")) {
        checked++;
        const base = specifier.startsWith("@/")
          ? path.resolve(sourceRoot, specifier.slice(2))
          : path.resolve(path.dirname(sourceFile), specifier);
        const stem = base.replace(/\.(js|jsx|mjs)$/, "");
        const candidates = [
          base,
          ...[".ts", ".tsx", ".mts"].map((extension) => stem + extension),
          ...[".ts", ".tsx", ".mts"].map((extension) => path.join(base, "index" + extension)),
        ];
        const exists = candidates.some((candidate) => {
          try {
            return statSync(candidate).isFile();
          } catch {
            return false;
          }
        });
        if (!exists) {
          const line = ast.getLineAndCharacterOfPosition(node.arguments[0].getStart()).line + 1;
          violations.push(
            `${path.relative(path.dirname(sourceRoot), sourceFile)}:${line}: ${specifier}: mock target does not exist`,
          );
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(ast);
  return { checked, violations };
}

export function checkPublicImagePaths(sourceFile: string, source: string) {
  const relative = path.relative(srcRoot, sourceFile);
  if (
    relative.startsWith("..") ||
    path.isAbsolute(relative) ||
    !/\.(ts|tsx|css)$/.test(sourceFile) ||
    /\.(test|spec)\.[^.]+$/.test(sourceFile)
  )
    return [];
  return [...source.matchAll(/["'\x60(]\/images\//g)].map((match) => {
    const line = source.slice(0, match.index).split("\n").length;
    return (
      path.relative(root, sourceFile) +
      ":" +
      String(line) +
      ": public image path; import the file from the slice assets"
    );
  });
}

const colorFunction = String.raw`(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(`;
const paletteName =
  "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";
const colorUtility =
  "text|bg|border(?:-[xytrblse])?|ring|ring-offset|outline|fill|stroke|from|via|to|decoration|divide|accent|caret|placeholder|shadow|inset-shadow|drop-shadow";
/** A class with a raw color value, e.g. text-[#fff], or a Tailwind palette color, e.g. bg-gray-50. */
const rawColorClass = new RegExp(
  String.raw`(?<![\w-])(?:[\w-]+:)*(?:[\w-]+-\[[^\]\s"'\x60]*(?:#[0-9a-fA-F]{3,8}\b|${colorFunction})[^\]\s"'\x60]*\]` +
    String.raw`|(?:${colorUtility})-(?:${paletteName})-(?:50|[1-9]00|950)\b)`,
  "g",
);
const rawColorValue = new RegExp(String.raw`#[0-9a-fA-F]{3,8}\b|${colorFunction}`);
/** CSS named colors except transparent and currentColor. */
const namedColor = new RegExp(
  String.raw`(?<![\w-])(?:aliceblue|antiquewhite|aqua|aquamarine|azure|beige|bisque|black|blanchedalmond|blue|blueviolet|brown|burlywood|cadetblue|chartreuse|chocolate|coral|cornflowerblue|cornsilk|crimson|cyan|darkblue|darkcyan|darkgoldenrod|darkgray|darkgreen|darkgrey|darkkhaki|darkmagenta|darkolivegreen|darkorange|darkorchid|darkred|darksalmon|darkseagreen|darkslateblue|darkslategray|darkslategrey|darkturquoise|darkviolet|deeppink|deepskyblue|dimgray|dimgrey|dodgerblue|firebrick|floralwhite|forestgreen|fuchsia|gainsboro|ghostwhite|gold|goldenrod|gray|green|greenyellow|grey|honeydew|hotpink|indianred|indigo|ivory|khaki|lavender|lavenderblush|lawngreen|lemonchiffon|lightblue|lightcoral|lightcyan|lightgoldenrodyellow|lightgray|lightgreen|lightgrey|lightpink|lightsalmon|lightseagreen|lightskyblue|lightslategray|lightslategrey|lightsteelblue|lightyellow|lime|limegreen|linen|magenta|maroon|mediumaquamarine|mediumblue|mediumorchid|mediumpurple|mediumseagreen|mediumslateblue|mediumspringgreen|mediumturquoise|mediumvioletred|midnightblue|mintcream|mistyrose|moccasin|navajowhite|navy|oldlace|olive|olivedrab|orange|orangered|orchid|palegoldenrod|palegreen|paleturquoise|palevioletred|papayawhip|peachpuff|peru|pink|plum|powderblue|purple|rebeccapurple|red|rosybrown|royalblue|saddlebrown|salmon|sandybrown|seagreen|seashell|sienna|silver|skyblue|slateblue|slategray|slategrey|snow|springgreen|steelblue|tan|teal|thistle|tomato|turquoise|violet|wheat|white|whitesmoke|yellow|yellowgreen)(?![\w-])`,
  "i",
);
/** Properties whose value is a color or contains one. */
const colorProperty =
  /^(?:color|background(?:-color)?|border(?:-(?:top|right|bottom|left|block|inline)(?:-(?:start|end))?)?(?:-color)?|outline(?:-color)?|fill|stroke|(?:box|text)-shadow|text-decoration(?:-color)?|caret-color|accent-color|column-rule(?:-color)?|stop-color|flood-color|lighting-color|scrollbar-color)$/i;
const cssDeclaration = /([\w-]+)\s*:\s*([^;{}]+)(?=[;}])/g;
const cssApply = /@apply\s+([^;{}]+)(?=[;}])/g;

/** Blanks out comments and the inside of url(...), keeping offsets: they may hold # and color words. */
function blankNonColorText(text: string, isCss: boolean) {
  const blank = (part: string) => part.replace(/[^\n]/g, " ");
  const withoutComments = isCss ? text.replace(/\/\*[\s\S]*?\*\//g, blank) : text;
  return withoutComments.replace(
    /url\([^)]*\)/g,
    (part) => "url(" + blank(part.slice(4, -1)) + ")",
  );
}

/** Colors in classes and CSS modules come from the theme in src/app/globals.css. */
export function checkColorTokens(sourceFile: string, source: string) {
  const relative = path.relative(srcRoot, sourceFile).split(path.sep).join("/");
  if (
    relative.startsWith("..") ||
    path.isAbsolute(relative) ||
    relative === "app/globals.css" ||
    !/\.(ts|tsx|css)$/.test(sourceFile) ||
    /\.(test|spec)\.[^.]+$/.test(sourceFile) ||
    relative.endsWith("sanity.types.ts")
  )
    return [];
  const isCss = sourceFile.endsWith(".css");
  const text = blankNonColorText(source, isCss);
  const found: Array<{ index: number; value: string }> = [];
  if (isCss) {
    for (const match of text.matchAll(cssDeclaration)) {
      const property = match[1] ?? "";
      const value = (match[2] ?? "").trim();
      if (rawColorValue.test(value) || (colorProperty.test(property) && namedColor.test(value)))
        found.push({ index: match.index, value });
    }
    // @apply takes classes, so the class rule applies to it.
    for (const match of text.matchAll(cssApply)) {
      const classes = match[1] ?? "";
      for (const inner of classes.matchAll(rawColorClass))
        found.push({ index: match.index, value: inner[0] });
    }
  } else {
    for (const match of text.matchAll(rawColorClass))
      found.push({ index: match.index, value: match[0] });
  }
  return found
    .sort((a, b) => a.index - b.index)
    .map(({ index, value }) => {
      const line = text.slice(0, index).split("\n").length;
      return `${path.relative(root, sourceFile)}:${line}: ${value}: raw color; use a theme color from src/app/globals.css`;
    });
}

const classJoinOperators = new Set([
  ts.SyntaxKind.PlusToken,
  ts.SyntaxKind.AmpersandAmpersandToken,
  ts.SyntaxKind.BarBarToken,
]);

/**
 * Classes are joined with cn() from @/shared/lib: it drops empty values and resolves
 * Tailwind conflicts, so a className passed from outside wins. A template literal,
 * a conditional, +, && or || or .join() directly in a class prop (className, *ClassName,
 * the values of a classNames object) keeps both conflicting classes. clsx and
 * tailwind-merge are used only inside cn().
 */
export function checkClassNameJoins(sourceFile: string, source: string) {
  const relative = path.relative(srcRoot, sourceFile).split(path.sep).join("/");
  if (
    relative.startsWith("..") ||
    path.isAbsolute(relative) ||
    !/\.(ts|tsx)$/.test(sourceFile) ||
    /\.(test|spec)\.[^.]+$/.test(sourceFile) ||
    relative.endsWith("sanity.types.ts")
  )
    return [];
  const ast = ts.createSourceFile(
    sourceFile,
    source,
    ts.ScriptTarget.Latest,
    true,
    sourceFile.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const violations: string[] = [];
  const report = (node: ts.Node, message: string) => {
    const line = ast.getLineAndCharacterOfPosition(node.getStart(ast)).line + 1;
    violations.push(`${path.relative(root, sourceFile)}:${line}: ${message}`);
  };
  const isClassName = (name: string) => name === "className" || name.endsWith("ClassName");
  const check = (name: string, value: ts.Expression | undefined) => {
    if (!value) return;
    let inner = value;
    while (ts.isParenthesizedExpression(inner)) inner = inner.expression;
    if (
      ts.isTemplateExpression(inner) ||
      ts.isConditionalExpression(inner) ||
      (ts.isBinaryExpression(inner) && classJoinOperators.has(inner.operatorToken.kind)) ||
      (ts.isCallExpression(inner) &&
        ts.isPropertyAccessExpression(inner.expression) &&
        inner.expression.name.text === "join")
    )
      report(inner, `${name} joins classes by hand; use cn() from @/shared/lib`);
  };
  const checkProp = (name: string, value: ts.Expression | undefined) => {
    if (isClassName(name)) check(name, value);
    let inner = value;
    while (inner && ts.isParenthesizedExpression(inner)) inner = inner.expression;
    if (name === "classNames" && inner && ts.isObjectLiteralExpression(inner))
      for (const slot of inner.properties)
        if (
          ts.isPropertyAssignment(slot) &&
          (ts.isIdentifier(slot.name) || ts.isStringLiteral(slot.name))
        )
          check(`classNames.${slot.name.text}`, slot.initializer);
  };
  const ownsMerge = relative === "shared/lib/cn.ts";
  const visit = (node: ts.Node) => {
    if (ts.isJsxAttribute(node) && node.initializer && ts.isJsxExpression(node.initializer))
      checkProp(node.name.getText(ast), node.initializer.expression);
    if (
      ts.isPropertyAssignment(node) &&
      (ts.isIdentifier(node.name) || ts.isStringLiteral(node.name))
    )
      checkProp(node.name.text, node.initializer);
    if (
      !ownsMerge &&
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier) &&
      ["clsx", "tailwind-merge"].includes(node.moduleSpecifier.text)
    )
      report(
        node,
        `${node.moduleSpecifier.text} is used only inside cn(); import cn from @/shared/lib`,
      );
    ts.forEachChild(node, visit);
  };
  visit(ast);
  return violations;
}

export function checkSanityClientImports(sourceFile: string, source: string) {
  const relative = path.relative(srcRoot, sourceFile).split(path.sep).join("/");
  if (
    relative.startsWith("../") ||
    path.isAbsolute(relative) ||
    !/\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/.test(relative) ||
    /\.(test|spec)\.[^.]+$/.test(relative)
  )
    return [];
  if (/^(shared\/api\/|(?:entities|features)\/[^/]+\/api\/)/.test(relative)) return [];
  const ast = ts.createSourceFile(sourceFile, source, ts.ScriptTarget.Latest, true);
  const violations: string[] = [];
  const clients = new Set(["sanityClient", "sanityUsersClient", "getSanityTokenClient"]);
  const sharedEntry = (specifier: string) => {
    const target = targetPath(sourceFile, specifier);
    if (!target) return false;
    const tail = path
      .relative(path.join(srcRoot, "shared/api"), target)
      .split(path.sep)
      .join("/")
      .replace(/\.(ts|tsx|mts)$/, "");
    return tail === "" || /^(index|server|token|.+-server)$/.test(tail);
  };
  const report = (node: ts.Node, specifier: string) => {
    const line = ast.getLineAndCharacterOfPosition(node.getStart(ast)).line + 1;
    violations.push(
      path.relative(root, sourceFile) +
        ":" +
        String(line) +
        ": " +
        specifier +
        ": Sanity client access is restricted to API modules",
    );
  };
  const visit = (node: ts.Node) => {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      const specifier = node.moduleSpecifier.text;
      const sdk = specifier === "@sanity/client" || specifier.startsWith("@sanity/client/");
      let importsClient = false;
      if (sharedEntry(specifier)) {
        if (ts.isImportDeclaration(node)) {
          const bindings = node.importClause?.namedBindings;
          importsClient =
            !!bindings &&
            (ts.isNamespaceImport(bindings) ||
              bindings.elements.some((item) => clients.has((item.propertyName ?? item.name).text)));
        } else {
          importsClient =
            !node.exportClause ||
            (ts.isNamedExports(node.exportClause) &&
              node.exportClause.elements.some((item) =>
                clients.has((item.propertyName ?? item.name).text),
              ));
        }
      }
      if (sdk || importsClient) report(node.moduleSpecifier, specifier);
    }
    const [argument] = ts.isCallExpression(node) ? node.arguments : [];
    if (
      ts.isCallExpression(node) &&
      node.arguments.length === 1 &&
      argument !== undefined &&
      ts.isStringLiteral(argument) &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        (ts.isIdentifier(node.expression) && node.expression.text === "require"))
    ) {
      const specifier = argument.text;
      if (
        specifier === "@sanity/client" ||
        specifier.startsWith("@sanity/client/") ||
        sharedEntry(specifier)
      )
        report(argument, specifier);
    }
    ts.forEachChild(node, visit);
  };
  visit(ast);
  return violations;
}

export function checkSliceEntryExports(sourceFile: string, source: string) {
  const entry = location(sourceFile);
  if (
    !entry ||
    !layers.includes(entry.layer) ||
    entry.layer === "app" ||
    entry.parts.length !== 3 ||
    !/^(index|server|token|.+-server)\.ts$/.test(path.basename(sourceFile))
  )
    return [];
  const ast = ts.createSourceFile(sourceFile, source, ts.ScriptTarget.Latest, true);
  return ast.statements.flatMap((node) => {
    // `export * as name from` also exposes the whole module, so only named lists pass.
    if (
      !ts.isExportDeclaration(node) ||
      !node.moduleSpecifier ||
      (node.exportClause && !ts.isNamespaceExport(node.exportClause))
    )
      return [];
    const line = ast.getLineAndCharacterOfPosition(node.getStart(ast)).line + 1;
    return [
      `${path.relative(root, sourceFile)}:${line}: export * in a slice entry; list the exported names`,
    ];
  });
}

const lintRule = "[@A-Za-z0-9_][@A-Za-z0-9_./-]*";
const allowedLintDirective = new RegExp(
  String.raw`^//\s*eslint-disable-next-line\s+${lintRule}(?:\s*,\s*${lintRule})*\s+--\s*\S.*$`,
);

/** Every eslint-disable must be `// eslint-disable-next-line <rules> -- <reason>`. */
export function checkLintDirectives(sourceFile: string, source: string) {
  const ast = ts.createSourceFile(sourceFile, source, ts.ScriptTarget.Latest, true);
  const comments = new Map<number, ts.CommentRange>();
  const jsxTextRanges: Array<{ start: number; end: number }> = [];
  const visit = (node: ts.Node) => {
    if (node.kind === ts.SyntaxKind.JsxText)
      jsxTextRanges.push({ start: node.getFullStart(), end: node.end });
    for (const comment of [
      ...(ts.getLeadingCommentRanges(source, node.getFullStart()) ?? []),
      ...(ts.getTrailingCommentRanges(source, node.end) ?? []),
    ])
      comments.set(comment.pos, comment);
    for (const child of node.getChildren(ast)) visit(child);
  };
  visit(ast);
  const violations: string[] = [];
  for (const comment of comments.values()) {
    if (jsxTextRanges.some(({ start, end }) => comment.pos >= start && comment.pos < end)) continue;
    const text = source.slice(comment.pos, comment.end);
    const content = text
      .slice(2)
      .replace(/\*\/$/, "")
      .replace(/^\s*\*\s?/gm, "")
      .trim();
    if (!/^eslint-disable(?:-next-line|-line)?\b/.test(content)) continue;
    if (comment.kind === ts.SyntaxKind.SingleLineCommentTrivia && allowedLintDirective.test(text))
      continue;
    const line = ast.getLineAndCharacterOfPosition(comment.pos).line + 1;
    violations.push(
      `${path.relative(root, sourceFile)}:${line}: eslint-disable must be a next-line directive with rules and a reason`,
    );
  }
  return violations.sort();
}

function isProcessEnv(node: ts.Node): boolean {
  return (
    (ts.isPropertyAccessExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === "process" &&
      node.name.text === "env") ||
    (ts.isElementAccessExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === "process" &&
      ts.isStringLiteral(node.argumentExpression) &&
      node.argumentExpression.text === "env")
  );
}

/** CRM configuration belongs to the CRM transport, including destructured aliases. */
export function checkCrmEnvironment(sourceFile: string, source: string) {
  if (insideCrm(sourceFile)) return [];
  const ast = ts.createSourceFile(sourceFile, source, ts.ScriptTarget.Latest, true);
  const violations: string[] = [];
  const report = (key: string, node: ts.Node) => {
    if (!key.startsWith("CRM_")) return;
    const line = ast.getLineAndCharacterOfPosition(node.getStart(ast)).line + 1;
    violations.push(
      `${path.relative(root, sourceFile)}:${line}: ${key}: CRM environment must be read only in shared/api/crm`,
    );
  };
  const visit = (node: ts.Node) => {
    if (ts.isPropertyAccessExpression(node) && isProcessEnv(node.expression))
      report(node.name.text, node);
    if (
      ts.isElementAccessExpression(node) &&
      isProcessEnv(node.expression) &&
      ts.isStringLiteral(node.argumentExpression)
    )
      report(node.argumentExpression.text, node);
    if (
      ts.isVariableDeclaration(node) &&
      node.initializer &&
      isProcessEnv(node.initializer) &&
      ts.isObjectBindingPattern(node.name)
    ) {
      for (const element of node.name.elements) {
        const key = element.propertyName ?? element.name;
        if (ts.isIdentifier(key) || ts.isStringLiteral(key)) report(key.text, element);
        if (ts.isComputedPropertyName(key) && ts.isStringLiteral(key.expression))
          report(key.expression.text, element);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(ast);
  return violations;
}

export async function checkArchitecture() {
  const files: string[] = [];
  for await (const file of sourceFiles(srcRoot)) files.push(file);
  const results = await Promise.all(
    files.map(async (file) => {
      const sourceText = await readFile(file, "utf8");
      const violations = [
        ...checkPublicImagePaths(file, sourceText),
        ...checkColorTokens(file, sourceText),
        ...(file.endsWith(".css") ? [] : checkClassNameJoins(file, sourceText)),
        ...checkSanityClientImports(file, sourceText),
        ...checkSliceEntryExports(file, sourceText),
        ...(file.endsWith(".css") ? [] : checkLintDirectives(file, sourceText)),
        ...(file.endsWith(".css") ? [] : checkCrmEnvironment(file, sourceText)),
      ];
      if (location(file)?.layer === "unclassified")
        violations.push(`${path.relative(root, file)}: unclassified source path`);
      if ([".js", ".jsx", ".mjs", ".cjs"].includes(path.extname(file)))
        violations.push(`${path.relative(root, file)}: untyped source file`);
      if (file.endsWith(".css")) return violations;
      const ast = ts.createSourceFile(file, sourceText, ts.ScriptTarget.Latest, true);
      const imports: Array<{ specifier: string; start: number }> = [];
      moduleSpecifiers(ast, imports);
      for (const item of imports) {
        const reason = checkImport(file, item.specifier);
        if (reason) {
          const line = ast.getLineAndCharacterOfPosition(item.start).line + 1;
          violations.push(`${path.relative(root, file)}:${line}: ${item.specifier}: ${reason}`);
        }
      }
      return violations;
    }),
  );
  const mockFiles = files.filter((file) => !file.endsWith(".css"));
  for await (const file of sourceFiles(path.join(root, "scripts"))) mockFiles.push(file);
  const mockResults = await Promise.all(
    mockFiles.map(async (file) => {
      const text = await readFile(file, "utf8");
      const directives = file.startsWith(srcRoot)
        ? []
        : [...checkLintDirectives(file, text), ...checkCrmEnvironment(file, text)];
      const result = checkMockTargets(file, text);
      return { ...result, violations: [...result.violations, ...directives] };
    }),
  );
  return {
    checked: files.length,
    mockTargets: mockResults.reduce((total, result) => total + result.checked, 0),
    violations: [...results.flat(), ...mockResults.flatMap((result) => result.violations)].sort(),
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { checked, mockTargets, violations } = await checkArchitecture();
  for (const violation of violations) console.error(violation);
  console.log(`Architecture: checked ${checked} source files; ${violations.length} violations.`);
  console.log(`Mock targets: checked ${mockTargets} local paths in src and scripts.`);
  if (violations.length) process.exitCode = 1;
}
