/**
 * The reach query (platform spec §4.7, P-10; R-14 D-1): how many of an app's dashboard pages have at least one help
 * article tagged to them, measured from the app repo's origin/main and the help bundle readers get.
 *
 *   Y = `src/app/(dashboard)/**\/page.tsx` at the app's origin/main, minus the help pages themselves, minus
 *       redirect-only pages, and (R-70, D-1 amended) minus pages no plan on sale can open. A redirect-only page is found
 *       structurally on every run (every path through its default export calls `redirect(…)`), never from a typed list,
 *       and each one is printed as `EXCLUDED (redirect-only)`. A page no plan on sale can open is read from the app's
 *       route map (`ROUTE_MAP_FILE`), also structurally: its row's cell for every gateway mode sends that mode elsewhere
 *       (`upgrade`, `home`, or `gateway-home` on a page below the row's own). Each is printed as
 *       `EXCLUDED (no plan on sale opens it)` with the row and its cells. An app without a route map excludes nothing
 *       this way. A route-map shape reach can't read (R-74) is `REACH <app>: UNKNOWN (route map: <shape> at <row>)`
 *       and exit 1: an unread cell, spread, computed key or row override is never "open" and never "absent".
 *   X = those pages for which `articlesForPath` gives ≥ 1 article, for the page itself, any `?tab=` of it, or a literal
 *       path tagged in the bundle that Next.js serves from this page (`/dashboard/locked/check-your-rate` →
 *       `/dashboard/locked/[slug]`, unless a literal page of that name exists).
 *
 * The bundle comes from the help Worker (1 GET current.json + 1 GET bundle, one pass, sha256 checked) or a local file.
 * Unknown is not absent: a bundle that can't be read is `REACH <app>: UNKNOWN (bundle unreadable: <reason>)` and exit 1,
 * never "0 of Y".
 */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { withoutGitLocation } from "./git-env.mjs";
import ts from "typescript";
import { articlesForPath } from "../src/routes.js";
import type { HelpBundle, HelpPointer } from "../src/types.js";

/** Where the dashboard pages live in a Next.js app repo (spec §4.7). */
export const DASHBOARD_DIR = "src/app/(dashboard)";
/** The help Worker's custom domain (wrangler.jsonc, R-17): where readers get the bundle. */
export const DEFAULT_BASE = "https://help-content.hellorallyroo.com";
/** How long each of the two Worker GETs may take. */
export const READ_TIMEOUT_MS = 15_000;

export interface Page {
  /** The file at the app's origin/main, e.g. `src/app/(dashboard)/dashboard/leads/[id]/page.tsx`. */
  file: string;
  /** The URL path Next.js serves it at, e.g. `/dashboard/leads/[id]`. */
  route: string;
}

/** `src/app/(dashboard)/dashboard/x/[id]/page.tsx` → `/dashboard/x/[id]`: route groups `(…)` and slots `@…` dropped. */
export function routeOf(file: string): string {
  const parts = file
    .replace(/^src\/app\//, "")
    .replace(/(^|\/)page\.tsx$/, "")
    .split("/")
    .filter((s) => s !== "" && !/^\(.*\)$/.test(s) && !s.startsWith("@"));
  return `/${parts.join("/")}`;
}

/** The help pages themselves (`/dashboard/help`, `/dashboard/help/[slug]`, …): help on help is not reach. */
export const isHelpPage = (route: string): boolean => route === "/dashboard/help" || route.startsWith("/dashboard/help/");

/**
 * True only when EVERY path through the module's default export ends in `redirect(…)` / `permanentRedirect(…)` (HA-303):
 * such a page can never render a screen. Anything else is a screen, conservatively: a path that returns any value (JSX,
 * `createElement(…)`, null, a call), falls off the end, or runs through a statement this check doesn't follow (a loop,
 * try, switch) keeps the page in Y. Read from the syntax tree, so a comment or string saying "redirect(" counts for
 * nothing. Next.js's `redirect()` throws, so the statements after one are never reached.
 */
export function isRedirectOnly(source: string, file = "page.tsx"): boolean {
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const local = new Map<string, ts.Node>();
  for (const st of sf.statements) {
    if (ts.isFunctionDeclaration(st) && st.name) local.set(st.name.text, st);
    if (ts.isVariableStatement(st)) for (const d of st.declarationList.declarations) if (ts.isIdentifier(d.name) && d.initializer) local.set(d.name.text, d.initializer);
  }
  let target: ts.Node | undefined;
  for (const st of sf.statements) {
    const mods = ts.canHaveModifiers(st) ? ts.getModifiers(st) : undefined;
    const isDefault = mods?.some((m) => m.kind === ts.SyntaxKind.DefaultKeyword) && mods.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
    if (ts.isFunctionDeclaration(st) && isDefault) target = st;
    if (ts.isExportAssignment(st) && !st.isExportEquals) target = ts.isIdentifier(st.expression) ? local.get(st.expression.text) : st.expression;
  }
  while (target !== undefined && ts.isParenthesizedExpression(target)) target = target.expression;
  if (target === undefined || !(ts.isFunctionDeclaration(target) || ts.isFunctionExpression(target) || ts.isArrowFunction(target)) || target.body === undefined) return false;
  if (!ts.isBlock(target.body)) return isRedirectCall(target.body);
  return alwaysRedirects(target.body.statements);
}

/** `redirect(…)` / `permanentRedirect(…)`, optionally awaited or parenthesised. */
function isRedirectCall(e: ts.Expression): boolean {
  let x: ts.Expression = e;
  while (ts.isParenthesizedExpression(x) || ts.isAwaitExpression(x)) x = x.expression;
  return ts.isCallExpression(x) && ts.isIdentifier(x.expression) && (x.expression.text === "redirect" || x.expression.text === "permanentRedirect");
}

/** True when running `stmts` in order can only end in a redirect (never a return of anything else, never the end). */
function alwaysRedirects(stmts: readonly ts.Statement[]): boolean {
  return blockOutcome(stmts) === "redirects"; // "continues" = fell off the end: undefined, not a redirect
}

/**
 * "redirects": every path through `st` redirects. "may-render": some path returns (anything but a redirect) or can't be
 * followed. "continues": no path returns or redirects for certain; the next statement decides.
 */
function statementOutcome(st: ts.Statement): "redirects" | "may-render" | "continues" {
  if (ts.isExpressionStatement(st)) return isRedirectCall(st.expression) ? "redirects" : "continues";
  if (ts.isReturnStatement(st)) return st.expression !== undefined && isRedirectCall(st.expression) ? "redirects" : "may-render";
  if (ts.isBlock(st)) return blockOutcome(st.statements);
  if (ts.isIfStatement(st)) {
    const a = statementOutcome(st.thenStatement);
    const b = st.elseStatement ? statementOutcome(st.elseStatement) : "continues";
    if (a === "may-render" || b === "may-render") return "may-render";
    return a === "redirects" && b === "redirects" ? "redirects" : "continues";
  }
  if (ts.isVariableStatement(st) || ts.isEmptyStatement(st) || ts.isFunctionDeclaration(st) || ts.isClassDeclaration(st) || ts.isTypeAliasDeclaration(st) || ts.isInterfaceDeclaration(st)) return "continues";
  // try / switch / loops / throw / labelled: not followed; conservatively a screen.
  return "may-render";
}

function blockOutcome(stmts: readonly ts.Statement[]): "redirects" | "may-render" | "continues" {
  for (const st of stmts) {
    const o = statementOutcome(st);
    if (o !== "continues") return o;
  }
  return "continues";
}

/**
 * R-70: where an app keeps its plan route map (PathfinderPro's `src/lib/gateway/route-map.ts`, §4.6). An app without
 * this file excludes no page by plan.
 */
export const ROUTE_MAP_FILE = "src/lib/gateway/route-map.ts";
/** R-77: the name the route-map module exports its table under (PathfinderPro route-map.ts:320 @ 4841c1d5). */
export const ROUTE_MAP_EXPORT = "ROUTE_MAP";
/** R-70: the route map's columns for the plans on sale are its gateway modes (PFP: gateway-rates, -signature, -cyr). */
const ON_SALE_MODE = /^gateway-/;
/** Cells that send a mode away from the page: the upgrade page, or the mode's home. */
const CLOSED_CELLS: ReadonlySet<string> = new Set(["upgrade", "home"]);
/** `gateway-home`: the row's own page is the mode's home and renders; a page below it does not (MAP §2). */
const OWN_PAGE_ONLY_CELL = "gateway-home";

/** One route-map row as reach reads it. Every cell is a string: a gateway cell reach can't read makes the map unreadable. */
export interface RouteMapRow {
  key: string;
  path: string;
  /** The identifier the row's cells are, when the whole `cells` is one (e.g. `TODAY_ONLY`); else null. */
  cellsName: string | null;
  /** The cells reach read. A non-literal cell in a column that isn't a gateway mode is left out (the rule never reads it). */
  cells: Record<string, string>;
}

/**
 * R-74 (HA-740): a shape in the route map reach can't read, so the page set can't be known. `shape` names it with its
 * source text; `where` names the row (and its cells or cell). runReach prints it as one
 * `REACH <app>: UNKNOWN (route map: <shape> at <where>)` and exits 1: never "open", never "absent".
 */
export class RouteMapUnreadable extends Error {
  constructor(
    readonly shape: string,
    readonly where: string,
  ) {
    super(`${shape} at ${where}`);
    this.name = "RouteMapUnreadable";
  }
}

/** A page left out of Y with the reason printed beside it. */
export interface ExcludedPage extends Page {
  reason: string;
}

export interface AppPages {
  /** The app repo's origin/main commit the pages were read at. */
  commit: string;
  /** Y: the pages that count. */
  pages: Page[];
  redirectOnly: Page[];
  help: Page[];
  /** R-70: pages whose route-map row sends every plan on sale elsewhere. */
  notOnSale: ExcludedPage[];
}

const unwrap = (e: ts.Expression): ts.Expression => {
  let x = e;
  while (ts.isParenthesizedExpression(x) || ts.isAsExpression(x) || ts.isSatisfiesExpression(x) || ts.isTypeAssertionExpression(x)) x = x.expression;
  return x;
};

const propName = (n: ts.PropertyName): string | null => (ts.isIdentifier(n) || ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isNumericLiteral(n) ? n.text : null);

/**
 * R-70, R-74, R-77: the route table in a route-map module, read from the syntax tree (never run, never imported). The
 * table is what the module exports as `export const ROUTE_MAP` (PathfinderPro route-map.ts:320 @ 4841c1d5:
 * `export const ROUTE_MAP: … = ROUTE_MAP_DATA`), followed to the const object it names; never a const that merely looks
 * like a table. No exported const `ROUTE_MAP`, or one that isn't a const object, throws `RouteMapUnreadable`.
 *
 * Supported, and resolved: string literals, `const` strings, `const` objects, spreads of `const` objects (later keys
 * win), and computed keys from a `const` string, in the table, in a row and in its cells. A row whose `path` is null (a
 * section inside another page) is skipped. A non-literal cell in a column that isn't a gateway mode is left out: the
 * rule reads only gateway columns.
 *
 * Anything else throws `RouteMapUnreadable`: a spread, a computed key or a name that doesn't resolve, a call, a
 * condition, a method, a path that isn't a string, or a gateway cell that isn't one. Each of those could open, close or
 * move a page, so the whole answer is unknown.
 */
export function readRouteMap(source: string, file = "route-map.ts"): RouteMapRow[] {
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const consts = new Map<string, ts.Expression>();
  /** R-78: ROUTE_MAP and every const the table resolves through; a write to any of them changes the table. */
  const watched = new Set<string>();
  /** R-83 context 5: the spreads reach followed while reading the table (R-74), the only spreads of a watched name that read. */
  const tableSpreads = new Set<ts.Node>();
  for (const st of sf.statements) {
    if (!ts.isVariableStatement(st) || (st.declarationList.flags & ts.NodeFlags.Const) === 0) continue;
    for (const d of st.declarationList.declarations) if (ts.isIdentifier(d.name) && d.initializer) consts.set(d.name.text, unwrap(d.initializer));
  }
  const text = (n: ts.Node): string => {
    const t = n.getText(sf).replace(/\s+/g, " ");
    return t.length > 60 ? `${t.slice(0, 57)}...` : t;
  };
  /** What an expression reach can't read is, for the UNKNOWN line. */
  const kindOf = (e: ts.Expression): string => {
    const x = unwrap(e);
    if (ts.isCallExpression(x)) return "a call";
    if (ts.isConditionalExpression(x)) return "a condition";
    if (ts.isIdentifier(x)) return "a name that is no const in this file";
    return "an expression";
  };
  const fail = (shape: string, where: string): never => {
    throw new RouteMapUnreadable(shape, where);
  };

  /** A string literal, or a `const` naming one (followed through other consts). null otherwise. */
  const stringOf = (e: ts.Expression, seen: ReadonlySet<string> = new Set()): string | null => {
    const x = unwrap(e);
    if (ts.isStringLiteral(x) || ts.isNoSubstitutionTemplateLiteral(x)) return x.text;
    if (ts.isIdentifier(x) && !seen.has(x.text)) {
      const v = consts.get(x.text);
      return v === undefined ? null : stringOf(v, new Set([...seen, x.text]));
    }
    return null;
  };
  /**
   * The object's properties, key → value expression, in order, later keys winning: spreads of `const` objects followed,
   * computed keys from a `const` string resolved. Throws on any shape it can't read (`where` names the place).
   */
  const entriesOf = (e: ts.Expression, where: string, seen: ReadonlySet<string> = new Set()): Map<string, ts.Expression> => {
    const x = unwrap(e);
    if (ts.isIdentifier(x)) {
      if (seen.has(x.text)) return fail(`a cycle (${x.text})`, where);
      const v = consts.get(x.text);
      if (v === undefined) return fail(`a name that is no const in this file (${x.text})`, where);
      watched.add(x.text); // R-78: the table resolves through this const, so a write to it changes the table.
      return entriesOf(v, where, new Set([...seen, x.text]));
    }
    if (!ts.isObjectLiteralExpression(x)) return fail(`${kindOf(x)} (${text(x)})`, where);
    const out = new Map<string, ts.Expression>();
    for (const p of x.properties) {
      if (ts.isSpreadAssignment(p)) {
        let inner: Map<string, ts.Expression>;
        try {
          inner = entriesOf(p.expression, where, seen);
        } catch (err) {
          if (err instanceof RouteMapUnreadable) return fail(`a spread reach can't resolve (${text(p)})`, where);
          throw err;
        }
        for (const [k, v] of inner) out.set(k, v);
        tableSpreads.add(p);
        continue;
      }
      if (!ts.isPropertyAssignment(p)) return fail(`a property reach can't read (${text(p)})`, where);
      const k = ts.isComputedPropertyName(p.name) ? stringOf(p.name.expression) : propName(p.name);
      if (k === null) return fail(`a computed key reach can't resolve (${text(p.name)})`, where);
      out.set(k, p.initializer);
    }
    return out;
  };
  // R-83: a second module-level value binding named ROUTE_MAP (any declaration, import or re-export) is ambiguous,
  // whichever one a reader picks. Type-only declarations bind no value and are ignored.
  let declared = 0;
  for (const st of sf.statements) {
    for (const n of valueBindings(st)) if (n.text === ROUTE_MAP_EXPORT && ++declared > 1) return fail(`${ROUTE_MAP_EXPORT} declared more than once`, lineOf(n));
  }
  // R-77: the table is the exported const ROUTE_MAP, never the first table-shaped const (a helper of rows declared
  // before the real table would be read in its place, and the table's own spreads and overrides never seen).
  let table: ts.Expression | undefined;
  for (const st of sf.statements) {
    if (!ts.isVariableStatement(st) || (st.declarationList.flags & ts.NodeFlags.Const) === 0) continue;
    if (!ts.getModifiers(st)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) continue;
    for (const d of st.declarationList.declarations) if (ts.isIdentifier(d.name) && d.name.text === ROUTE_MAP_EXPORT && d.initializer) table = d.initializer;
  }
  if (table === undefined) return fail(`no exported const ${ROUTE_MAP_EXPORT}`, "the module");
  watched.add(ROUTE_MAP_EXPORT);

  const rows: RouteMapRow[] = [];
  for (const [key, rowExpr] of entriesOf(table, "the route table")) {
    const where = `row "${key}"`;
    const row = entriesOf(rowExpr, where);
    const pathExpr = row.get("path");
    const cellsExpr = row.get("cells");
    if (pathExpr === undefined || cellsExpr === undefined) return fail("a row without path and cells", where);
    if (unwrap(pathExpr).kind === ts.SyntaxKind.NullKeyword) continue;
    const path = stringOf(pathExpr);
    if (path === null) return fail(`a path reach can't read (${text(pathExpr)})`, where);
    const cells: Record<string, string> = {};
    for (const [mode, cellExpr] of entriesOf(cellsExpr, `${where} cells`)) {
      const cell = stringOf(cellExpr);
      if (cell !== null) cells[mode] = cell;
      else if (ON_SALE_MODE.test(mode)) return fail(`a gateway cell reach can't read (${mode}: ${text(cellExpr)})`, `${where} cells`);
    }
    const c = unwrap(cellsExpr);
    rows.push({ key, path, cellsName: ts.isIdentifier(c) ? c.text : null, cells });
  }
  const use = firstUnreadUse(sf, watched, tableSpreads);
  if (use !== null) return fail(`${use.name} used as ${use.kind}`, lineOf(use.node));
  return rows;
}

/** The identifiers a declaration name binds: the name itself, or every name in a destructuring pattern. */
function boundNames(name: ts.BindingName): ts.Identifier[] {
  if (ts.isIdentifier(name)) return [name];
  return name.elements.flatMap((el) => (ts.isBindingElement(el) ? boundNames(el.name) : []));
}

const lineOf = (n: ts.Node): string => `line ${n.getSourceFile().getLineAndCharacterOfPosition(n.getStart()).line + 1}`;

/** Strips parentheses, `as`, `satisfies`, `!` and `<T>` casts: none of them changes what is read or written. */
const bare = (e: ts.Expression): ts.Expression => {
  let x = e;
  while (ts.isParenthesizedExpression(x) || ts.isAsExpression(x) || ts.isSatisfiesExpression(x) || ts.isTypeAssertionExpression(x) || ts.isNonNullExpression(x)) x = x.expression;
  return x;
};

/**
 * R-78: the name a chain is rooted in (`R` for `R`, `R.r.cells`, `R["r"]`, `R[key].x`), or null. With `literalKeysOnly`,
 * an element access must have a literal key (`R["r"]`): that is how an alias is formed. `ROUTE_MAP[key]` with a key only
 * known at run time is a read (R-78's KA check: PathfinderPro route-map.ts:380, :735), not an alias.
 */
function rootOf(e: ts.Expression, literalKeysOnly = false): string | null {
  let x = bare(e);
  for (;;) {
    if (ts.isPropertyAccessExpression(x)) x = bare(x.expression);
    else if (ts.isElementAccessExpression(x)) {
      const k = bare(x.argumentExpression);
      if (literalKeysOnly && !(ts.isStringLiteral(k) || ts.isNoSubstitutionTemplateLiteral(k) || ts.isNumericLiteral(k))) return null;
      x = bare(x.expression);
    } else break;
  }
  return ts.isIdentifier(x) ? x.text : null;
}

/** R-83 context 3: calls that only read their sole argument. */
const READERS: ReadonlySet<string> = new Set(["Object.keys", "Object.values", "Object.entries", "Object.freeze", "Object.isFrozen", "JSON.stringify"]);

/** R-83 context 4: the comparison operators (an operand of one is only read). */
const COMPARISONS: ReadonlySet<ts.SyntaxKind> = new Set([
  ts.SyntaxKind.EqualsEqualsEqualsToken,
  ts.SyntaxKind.ExclamationEqualsEqualsToken,
  ts.SyntaxKind.EqualsEqualsToken,
  ts.SyntaxKind.ExclamationEqualsToken,
  ts.SyntaxKind.LessThanToken,
  ts.SyntaxKind.GreaterThanToken,
  ts.SyntaxKind.LessThanEqualsToken,
  ts.SyntaxKind.GreaterThanEqualsToken,
  ts.SyntaxKind.InstanceOfKeyword,
  ts.SyntaxKind.InKeyword,
]);

/**
 * R-83: the value bindings a module-level statement introduces: variables (also destructured), functions, classes, enums,
 * namespaces, imports and re-exports (`export { x as ROUTE_MAP }`, `export * as ROUTE_MAP from …`, also with the name
 * quoted, `export { x as "ROUTE_MAP" }`: R-87). Interfaces, type
 * aliases and type-only imports and exports bind no value.
 */
function valueBindings(st: ts.Statement): (ts.Identifier | ts.StringLiteral)[] {
  if (ts.isVariableStatement(st)) return st.declarationList.declarations.flatMap((d) => boundNames(d.name));
  if ((ts.isFunctionDeclaration(st) || ts.isClassDeclaration(st) || ts.isEnumDeclaration(st)) && st.name) return [st.name];
  if (ts.isModuleDeclaration(st) && ts.isIdentifier(st.name)) return [st.name];
  if (ts.isImportEqualsDeclaration(st)) return st.isTypeOnly ? [] : [st.name];
  if (ts.isImportDeclaration(st)) {
    const c = st.importClause;
    if (c === undefined || c.isTypeOnly) return [];
    const out: ts.Identifier[] = c.name ? [c.name] : [];
    const b = c.namedBindings;
    if (b !== undefined && ts.isNamespaceImport(b)) out.push(b.name);
    if (b !== undefined && ts.isNamedImports(b)) for (const el of b.elements) if (!el.isTypeOnly) out.push(el.name);
    return out;
  }
  if (ts.isExportDeclaration(st) && !st.isTypeOnly && st.exportClause !== undefined) {
    const c = st.exportClause;
    // R-87: an export name may be written as a string (`export * as "ROUTE_MAP"`); it is the same name, compared by text.
    const named = (n: ts.ModuleExportName): (ts.Identifier | ts.StringLiteral)[] => (ts.isIdentifier(n) || ts.isStringLiteral(n) ? [n] : []);
    if (ts.isNamespaceExport(c)) return named(c.name);
    return c.elements.flatMap((el) => (el.isTypeOnly ? [] : named(el.name)));
  }
  return [];
}

/** True when `id` names something rather than referring to a binding: a declared name, a property key, a label. */
function isNameNotReference(id: ts.Identifier): boolean {
  const p = id.parent;
  if (ts.isShorthandPropertyAssignment(p)) return false; // `{ R }` reads R
  if (ts.isExportSpecifier(p)) return p.parent.parent.moduleSpecifier !== undefined || (p.propertyName ?? p.name) !== id;
  if (ts.isLabeledStatement(p) || ts.isBreakOrContinueStatement(p)) return true;
  if (ts.isQualifiedName(p)) return p.right === id;
  const named = p as ts.Node & { name?: ts.Node; propertyName?: ts.Node };
  return named.name === id || named.propertyName === id;
}

/** True when `n` sits in a type position (`typeof X`, `keyof typeof X`, an annotation); a class's `extends X` is a value. */
function inTypePosition(n: ts.Node): boolean {
  for (let a: ts.Node | undefined = n.parent; a !== undefined && !ts.isSourceFile(a); a = a.parent) {
    if (ts.isExpressionWithTypeArguments(a) && ts.isHeritageClause(a.parent) && a.parent.token === ts.SyntaxKind.ExtendsKeyword && ts.isClassLike(a.parent.parent)) return false;
    if (ts.isTypeNode(a)) return true;
  }
  return false;
}

/**
 * R-83: the first reference to a watched name, in source order, that is not in a read context, or null. Watched names:
 * ROUTE_MAP, every const the table resolved through, and their `const` aliases (R-78: a name or a literal-key chain
 * rooted in one, also destructured; to a fixed point). A reference reads only as
 *   1. a declaration's own name, or the ROUTE_MAP export's initializer (a const initializer, 4);
 *   2. inside a type position;
 *   3. the sole argument of one of READERS;
 *   4. the object of a property/element chain (or the bare name) whose value is a const's initializer, a comparison
 *      operand, a condition, a return value or concise arrow body, an untagged template's ${…}, or a value in an
 *      object/array literal that itself sits in one of these places (a literal passed to a call is a call argument);
 *   5. a spread reach followed while reading the table (R-74; R-86 confirms: in any const the table resolves through);
 *   6. the iterable of a for…of whose loop variable is a const declaration (R-86; not let/var/using, an existing
 *      target or for await). A write through such a loop variable, like one through a run-time-key const, is not seen.
 * Everything else is `<chain> used as <kind>`: callee, tagged-template tag or argument, new-expression, assignment or
 * update target, delete, a for-in/of target, any other for-in/of iterable, a let/var initializer, any other spread, a decorator, a call
 * argument. A local that shadows a watched name reads as the watched name (accepted: no scope analysis).
 */
function firstUnreadUse(sf: ts.SourceFile, watched: Set<string>, tableSpreads: ReadonlySet<ts.Node>): { name: string; kind: string; node: ts.Node } | null {
  const text = (n: ts.Node): string => {
    const t = n.getText(sf).replace(/\s+/g, " ");
    return t.length > 60 ? `${t.slice(0, 57)}...` : t;
  };
  const declarations: ts.VariableDeclaration[] = [];
  const collect = (n: ts.Node): void => {
    if (ts.isVariableDeclaration(n) && n.initializer) declarations.push(n);
    ts.forEachChild(n, collect);
  };
  collect(sf);
  // Const aliases join the watched names until nothing new joins.
  for (let grew = true; grew; ) {
    grew = false;
    for (const d of declarations) {
      if ((d.parent.flags & ts.NodeFlags.Const) === 0) continue;
      const root = rootOf(d.initializer as ts.Expression, true);
      if (root === null || !watched.has(root)) continue;
      for (const n of boundNames(d.name)) if (!watched.has(n.text)) grew = watched.add(n.text) !== undefined;
    }
  }
  const isWrapper = (n: ts.Node): n is ts.ParenthesizedExpression | ts.AsExpression | ts.SatisfiesExpression | ts.NonNullExpression | ts.TypeAssertion =>
    ts.isParenthesizedExpression(n) || ts.isAsExpression(n) || ts.isSatisfiesExpression(n) || ts.isNonNullExpression(n) || ts.isTypeAssertionExpression(n);
  /** Why the value `e` is not only read where it sits, or null when it is (contexts 1, 3, 4, 5). */
  const unread = (e: ts.Expression): string | null => {
    const p = e.parent;
    if (ts.isVariableDeclaration(p) && p.initializer === e) {
      if ((p.parent.flags & ts.NodeFlags.Const) !== 0) return null;
      return (p.parent.flags & ts.NodeFlags.Let) !== 0 ? "a let initializer" : "a var initializer";
    }
    if (ts.isCallExpression(p)) {
      if (p.expression === e) return "a callee";
      return p.arguments.length === 1 && READERS.has(text(bare(p.expression))) ? null : "a call argument";
    }
    if (ts.isSpreadAssignment(p)) return tableSpreads.has(p) ? null : "a spread outside the table";
    if (ts.isBinaryExpression(p)) {
      if (COMPARISONS.has(p.operatorToken.kind)) return null;
      if (p.operatorToken.kind >= ts.SyntaxKind.FirstAssignment && p.operatorToken.kind <= ts.SyntaxKind.LastAssignment) return p.left === e ? "an assignment target" : "an assigned value";
      return `an operand of ${p.operatorToken.getText(sf)}`;
    }
    if ((ts.isIfStatement(p) || ts.isWhileStatement(p) || ts.isDoStatement(p)) && p.expression === e) return null;
    if (ts.isForStatement(p) && p.condition === e) return null;
    if (ts.isConditionalExpression(p)) return p.condition === e ? null : "a conditional branch";
    if (ts.isPrefixUnaryExpression(p) && p.operator === ts.SyntaxKind.ExclamationToken) return null;
    if (ts.isReturnStatement(p)) return null;
    if (ts.isArrowFunction(p) && p.body === e) return null;
    if (ts.isTemplateSpan(p)) return ts.isTaggedTemplateExpression(p.parent.parent) ? "a tagged-template argument" : null;
    if (ts.isPropertyAssignment(p) && p.initializer === e && ts.isObjectLiteralExpression(p.parent)) return unread(p.parent);
    if (ts.isShorthandPropertyAssignment(p)) return unread(p.parent);
    if (ts.isArrayLiteralExpression(p)) return unread(p);
    if (isWrapper(p)) return unread(p);
    if (ts.isTaggedTemplateExpression(p)) return "a tagged-template tag";
    if (ts.isNewExpression(p)) return "a new-expression";
    if (ts.isPrefixUnaryExpression(p) || ts.isPostfixUnaryExpression(p)) {
      return p.operator === ts.SyntaxKind.PlusPlusToken || p.operator === ts.SyntaxKind.MinusMinusToken ? "an update target" : `an operand of ${ts.tokenToString(p.operator)}`;
    }
    if (ts.isDeleteExpression(p)) return "a delete operand";
    if (ts.isForOfStatement(p) && p.expression === e) {
      // R-86 context 6: a const loop variable (identifier or pattern) only reads the iterable. let / var / using, an
      // existing name or chain as the target, and for await are not reads.
      if (p.awaitModifier !== undefined) return "the iterable of a for await";
      if (ts.isVariableDeclarationList(p.initializer) && (p.initializer.flags & ts.NodeFlags.BlockScoped) === ts.NodeFlags.Const) return null;
    }
    if (ts.isForOfStatement(p) || ts.isForInStatement(p)) return `${p.initializer === e ? "a" : "the iterable of a"} ${ts.isForOfStatement(p) ? "for-of" : "for-in"}${p.initializer === e ? " target" : ""}`;
    if (ts.isSpreadElement(p)) return "a spread outside the table";
    if (ts.isDecorator(p)) return "a decorator";
    if (ts.isExpressionWithTypeArguments(p)) return "a class heritage";
    if (ts.isExportAssignment(p)) return "an export default";
    if (ts.isExpressionStatement(p)) return "an expression statement";
    return `an expression in ${ts.SyntaxKind[p.kind]}`;
  };
  let found: { name: string; kind: string; node: ts.Node } | null = null;
  const visit = (n: ts.Node): void => {
    if (found !== null) return;
    if (ts.isIdentifier(n) && watched.has(n.text) && !isNameNotReference(n) && !inTypePosition(n)) {
      if (ts.isExportSpecifier(n.parent)) {
        found = { name: n.text, kind: "an export specifier", node: n };
        return;
      }
      // The chain the reference is the object of: R, R.r, R["r"].cells, (R.r as X).cells …
      let top: ts.Expression = n;
      for (;;) {
        const p = top.parent;
        if ((ts.isPropertyAccessExpression(p) || ts.isElementAccessExpression(p)) && p.expression === top) top = p;
        else if (isWrapper(p) && p.expression === top) top = p;
        else break;
      }
      const kind = unread(top);
      if (kind !== null) found = { name: text(bare(top)), kind, node: top };
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return found;
}

/** The row a page belongs to: the longest row path equal to the page's route or above it (PFP routeKeyForPath). */
function rowFor(route: string, rows: readonly RouteMapRow[]): RouteMapRow | null {
  let best: RouteMapRow | null = null;
  for (const r of rows) if ((route === r.path || route.startsWith(`${r.path}/`)) && (best === null || r.path.length > best.path.length)) best = r;
  return best;
}

/** R-70: whether any plan on sale can open the page, from its row's gateway cells. "closed" carries the reason line. */
function onSaleAccess(page: Page, rows: readonly RouteMapRow[]): { kind: "open" } | { kind: "closed"; reason: string } {
  const row = rowFor(page.route, rows);
  if (row === null) return { kind: "open" };
  const modes = Object.keys(row.cells).filter((m) => ON_SALE_MODE.test(m)).sort();
  if (modes.length === 0) return { kind: "open" };
  for (const m of modes) {
    const cell = row.cells[m] as string;
    const closed = CLOSED_CELLS.has(cell) || (cell === OWN_PAGE_ONLY_CELL && page.route !== row.path);
    if (!closed) return { kind: "open" };
  }
  const cells = modes.map((m) => `${m} ${row.cells[m]}`).join(", ");
  const ownOnly = modes.some((m) => row.cells[m] === OWN_PAGE_ONLY_CELL) ? `; only ${row.path} is their home` : "";
  return { kind: "closed", reason: `route-map row "${row.key}"${row.cellsName ? `, cells ${row.cellsName}` : ""}: ${cells}${ownOnly}` };
}

const git = (repo: string, args: string[]): string => execFileSync("git", ["-C", repo, ...args], { env: withoutGitLocation(), encoding: "utf8", maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"] });

/** Reads Y from `<repo>`'s `ref` (default origin/main; `fetch` first unless told not to). Throws when git can't. */
export function appPages(repo: string, opts: { ref?: string; fetch?: boolean } = {}): AppPages {
  const ref = opts.ref ?? "origin/main";
  if (opts.fetch !== false) git(repo, ["fetch", "--quiet", "origin", "main"]);
  const commit = git(repo, ["rev-parse", ref]).trim();
  const files = git(repo, ["ls-tree", "-r", "--name-only", commit, "--", DASHBOARD_DIR])
    .split("\n")
    .filter((f) => f === `${DASHBOARD_DIR}/page.tsx` || f.endsWith("/page.tsx"))
    .sort();
  // R-70: the route map, when the app has one. Absent (ls-tree names no such file) = no plan exclusion; present but
  // without an exported table reach can read = the whole answer is unknown (RouteMapUnreadable), never "no exclusions".
  const hasMap = git(repo, ["ls-tree", "--name-only", commit, "--", ROUTE_MAP_FILE]).trim() === ROUTE_MAP_FILE;
  const rows: RouteMapRow[] = hasMap ? readRouteMap(git(repo, ["show", `${commit}:${ROUTE_MAP_FILE}`]), ROUTE_MAP_FILE) : [];
  const out: AppPages = { commit, pages: [], redirectOnly: [], help: [], notOnSale: [] };
  for (const file of files) {
    const page = { file, route: routeOf(file) };
    if (isHelpPage(page.route)) {
      out.help.push(page);
      continue;
    }
    if (isRedirectOnly(git(repo, ["show", `${commit}:${file}`]), file)) {
      out.redirectOnly.push(page);
      continue;
    }
    const access = onSaleAccess(page, rows);
    if (access.kind === "closed") {
      out.notOnSale.push({ ...page, reason: access.reason });
      continue;
    }
    out.pages.push(page);
  }
  return out;
}

export type BundleRead = { ok: true; bundle: HelpBundle; source: string } | { ok: false; reason: string };

/** A local built bundle (`dist/<app>/bundle.json`). */
export function bundleFromFile(path: string, app: string): BundleRead {
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(path, "utf8"));
  } catch (err) {
    return { ok: false, reason: `${path}: ${err instanceof Error ? err.message : String(err)}` };
  }
  return checkBundle(parsed, app, path);
}

function checkBundle(parsed: unknown, app: string, source: string): BundleRead {
  const b = parsed as Partial<HelpBundle> | null;
  if (typeof b !== "object" || b === null || Array.isArray(b)) return { ok: false, reason: `${source} is not a bundle object` };
  if (b.app !== app) return { ok: false, reason: `${source} is the bundle of ${JSON.stringify(b.app)}, not ${app}` };
  if (typeof b.commit !== "string" || !Array.isArray(b.articles) || typeof b.routes !== "object" || b.routes === null || typeof b.images !== "object" || b.images === null) {
    return { ok: false, reason: `${source} lacks commit, articles, routes or images` };
  }
  return { ok: true, bundle: b as HelpBundle, source };
}

type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

/** The bundle readers get: GET <base>/<app>/current.json, then its bundlePath, sha256 checked. Exactly 2 GETs, no retry. */
export async function bundleFromWorker(base: string, app: string, fetchImpl: Fetch = fetch): Promise<BundleRead> {
  const root = base.replace(/\/+$/, "");
  const get = async (url: string): Promise<{ ok: true; text: string } | { ok: false; reason: string }> => {
    try {
      const res = await fetchImpl(url, { signal: AbortSignal.timeout(READ_TIMEOUT_MS) });
      const text = await res.text();
      return res.status === 200 ? { ok: true, text } : { ok: false, reason: `GET ${url} answered ${res.status}` };
    } catch (err) {
      return { ok: false, reason: `GET ${url}: ${err instanceof Error ? err.message : String(err)}` };
    }
  };
  const ptrUrl = `${root}/${app}/current.json`;
  const p = await get(ptrUrl);
  if (!p.ok) return p;
  let parsed: unknown;
  try {
    parsed = JSON.parse(p.text);
  } catch {
    return { ok: false, reason: `${ptrUrl} is not JSON` };
  }
  // HA-301: null, an array, a string or a number is not a pointer; it is UNKNOWN, never a throw.
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return { ok: false, reason: `${ptrUrl} is not a pointer object` };
  const pointer = parsed as Partial<HelpPointer>;
  if (typeof pointer.bundlePath !== "string" || !pointer.bundlePath.startsWith(`/${app}/`) || typeof pointer.bundleSha256 !== "string") {
    return { ok: false, reason: `${ptrUrl} has no usable bundlePath / bundleSha256` };
  }
  const bundleUrl = `${root}${pointer.bundlePath}`;
  const b = await get(bundleUrl);
  if (!b.ok) return b;
  const sha = createHash("sha256").update(b.text).digest("hex");
  if (sha !== pointer.bundleSha256) return { ok: false, reason: `${bundleUrl} sha256 ${sha.slice(0, 12)}… is not the pointer's ${pointer.bundleSha256.slice(0, 12)}…` };
  let bundle: unknown;
  try {
    bundle = JSON.parse(b.text);
  } catch {
    return { ok: false, reason: `${bundleUrl} is not JSON` };
  }
  return checkBundle(bundle, app, bundleUrl);
}

/** The `?tab=` values the bundle's route map uses, per pattern path. */
function tabsOf(bundle: Pick<HelpBundle, "routes">): string[] {
  const tabs = new Set<string>();
  for (const key of Object.keys(bundle.routes)) {
    const q = key.indexOf("?tab=");
    if (q !== -1) tabs.add(key.slice(q + "?tab=".length));
  }
  return [...tabs];
}

/** Left to right, the first segment where the ranks differ decides: a literal (0) beats a `[param]` (1). */
function moreSpecific(a: readonly number[], b: readonly number[]): boolean {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return (a[i] as number) < (b[i] as number);
  return false;
}

const isParamSegment = (s: string): boolean => s.length > 2 && s.startsWith("[") && s.endsWith("]");

/**
 * The page route (of `routes`) Next.js serves `path` from, or null: same segment count, each page segment equal or a
 * `[param]`; a literal segment beats a `[param]`, left to right (as `articlesForPath` ranks patterns).
 */
export function ownerPage(path: string, routes: readonly string[]): string | null {
  const segs = path === "/" ? [] : path.replace(/^\//, "").split("/");
  let best: { route: string; rank: number[] } | null = null;
  for (const route of routes) {
    const parts = route === "/" ? [] : route.replace(/^\//, "").split("/");
    if (parts.length !== segs.length) continue;
    const rank: number[] = [];
    let ok = true;
    for (let i = 0; i < parts.length && ok; i++) {
      const p = parts[i] as string;
      const s = segs[i] as string;
      if (p === s) rank.push(0);
      else if (isParamSegment(p) && s !== "") rank.push(1);
      else ok = false;
    }
    if (!ok) continue;
    if (best === null || moreSpecific(rank, best.rank)) best = { route, rank };
  }
  return best?.route ?? null;
}

/**
 * True when the page has ≥ 1 article: `articlesForPath` for the page itself or one of the bundle's tabs, or for a
 * literal path in the bundle's route map that Next.js serves from this page (R-70: `/dashboard/locked/check-your-rate`
 * credits `/dashboard/locked/[slug]`; readers there get it, since the app passes the real pathname).
 */
function tagged(bundle: Pick<HelpBundle, "articles" | "routes">, route: string, tabs: string[], allRoutes: readonly string[]): boolean {
  if (articlesForPath(bundle, route).length > 0) return true;
  if (tabs.some((t) => articlesForPath(bundle, route, `?tab=${encodeURIComponent(t)}`).length > 0)) return true;
  for (const key of Object.keys(bundle.routes)) {
    const q = key.indexOf("?tab=");
    const path = q === -1 ? key : key.slice(0, q);
    if (path === route || ownerPage(path, allRoutes) !== route) continue;
    if (articlesForPath(bundle, path, q === -1 ? undefined : key.slice(q)).length > 0) return true;
  }
  return false;
}

export interface ReachResult {
  x: number;
  y: number;
  untagged: Page[];
  /** Route patterns (with their slugs) that match none of the Y pages. */
  deadTags: { route: string; slugs: string[] }[];
  standIns: number;
  shots: number;
}

/**
 * X of Y. `allRoutes` is every page the app has (Y and the excluded ones): a literal tag is credited only to the page
 * Next.js serves it from, which may be an excluded page (then the tag is dead). Defaults to Y's own routes.
 */
export function reach(bundle: HelpBundle, pages: Page[], allRoutes: readonly string[] = pages.map((p) => p.route)): ReachResult {
  const tabs = tabsOf(bundle);
  const untagged = pages.filter((p) => !tagged(bundle, p.route, tabs, allRoutes));
  const deadTags = Object.entries(bundle.routes)
    .filter(([key, slugs]) => !pages.some((p) => tagged({ articles: bundle.articles, routes: { [key]: slugs } }, p.route, tabs, allRoutes)))
    .map(([route, slugs]) => ({ route, slugs }));
  const images = Object.values(bundle.images);
  return { x: pages.length - untagged.length, y: pages.length, untagged, deadTags, standIns: images.filter((i) => i.standIn).length, shots: images.length };
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * HA-380: every piece of the bundle that `reach` and its lines read, checked before anything is measured or printed.
 * `checkBundle` only knows the top-level fields are there; this checks what's inside them. null when every piece is
 * readable; otherwise the first unreadable piece, which makes the answer UNKNOWN.
 */
export function reachDataProblem(bundle: HelpBundle): string | null {
  const b = bundle as unknown as Record<string, unknown>;
  const articles = b.articles as unknown[];
  for (let i = 0; i < articles.length; i++) {
    const a = articles[i];
    if (!isRecord(a) || typeof a.slug !== "string") return `article ${i} has no slug`;
  }
  for (const [route, slugs] of Object.entries(b.routes as Record<string, unknown>)) {
    if (!Array.isArray(slugs) || !slugs.every((s) => typeof s === "string")) return `route ${route} is not a list of slugs`;
  }
  for (const [id, image] of Object.entries(b.images as Record<string, unknown>)) {
    if (!isRecord(image) || typeof image.standIn !== "boolean") return `image ${id} has no standIn`;
  }
  if (b.names !== undefined && (!isRecord(b.names) || (b.names.app !== undefined && typeof b.names.app !== "string"))) return "names.app is not text";
  return null;
}

/**
 * Every line of a reach answer, in order. Built whole before any is printed (HA-380): a failure anywhere in here is an
 * UNKNOWN answer, never a count followed by a crash.
 */
export function reachLines(app: string, bundle: HelpBundle, pages: AppPages, at: string): string[] {
  const allRoutes = [...pages.pages, ...pages.redirectOnly, ...pages.help, ...pages.notOnSale].map((p) => p.route);
  const r = reach(bundle, pages.pages, allRoutes);
  const label = bundle.names?.app || app;
  return [
    `REACH ${app}: ${r.x} of ${r.y} pages have ≥ 1 tagged article (bundle ${bundle.commit.slice(0, 7)}, ${label} ${pages.commit.slice(0, 7)}, ${at})`,
    ...pages.redirectOnly.map((p) => `EXCLUDED (redirect-only): ${p.route} (${p.file})`),
    ...pages.help.map((p) => `EXCLUDED (help page): ${p.route}`),
    ...pages.notOnSale.map((p) => `EXCLUDED (no plan on sale opens it): ${p.route} (${p.reason})`),
    `UNTAGGED: ${r.untagged.length} of ${r.y}`,
    ...r.untagged.map((p) => `  ${p.route}`),
    `DEAD TAGS: ${r.deadTags.length}`,
    ...r.deadTags.map((d) => `  ${d.route} (${d.slugs.join(", ")})`),
    `STAND-INS: ${r.standIns} of ${r.shots} shots`,
  ];
}

export interface ReachRunOptions {
  app: string;
  appRepo: string;
  /** A local bundle file; otherwise the Worker at `base`. */
  bundlePath?: string;
  base?: string;
  fetch?: Fetch;
  /** Skip `git fetch` (tests use a local repo with an origin/main ref). */
  noFetch?: boolean;
  now?: () => Date;
  log?: (line: string) => void;
}

/** Runs the whole query and prints its lines. 0 when a reach line was printed; 1 when the answer is unknown. */
export async function runReach(o: ReachRunOptions): Promise<number> {
  const log = o.log ?? ((l: string) => console.log(l));
  const unknown = (why: string): number => {
    log(`REACH ${o.app}: UNKNOWN (${why})`);
    return 1;
  };
  let app: AppPages;
  try {
    app = appPages(o.appRepo, { fetch: !o.noFetch });
  } catch (err) {
    // R-74: a route-map shape reach can't read is its own unknown line, naming the shape and the row.
    if (err instanceof RouteMapUnreadable) return unknown(`route map: ${err.message}`);
    return unknown(`app repo unreadable: ${err instanceof Error ? err.message.split("\n")[0] : String(err)}`);
  }
  let lines: string[];
  try {
    let read: BundleRead;
    if (o.bundlePath !== undefined) read = bundleFromFile(o.bundlePath, o.app);
    else if (o.base === undefined || o.base === "") read = { ok: false, reason: "no --bundle and no help Worker base URL (--base or HELP_CONTENT_BASE_URL)" };
    else read = await bundleFromWorker(o.base, o.app, o.fetch);
    if (!read.ok) return unknown(`bundle unreadable: ${read.reason}`);
    const problem = reachDataProblem(read.bundle);
    if (problem !== null) return unknown(`bundle unreadable: ${read.source}: ${problem}`);
    const at = (o.now ?? (() => new Date()))().toISOString().replace(/\.\d{3}Z$/, "Z");
    lines = reachLines(o.app, read.bundle, app, at);
  } catch (err) {
    // HA-301, HA-380: whatever fails while reading, measuring or preparing the lines is an unknown answer, never a
    // crash and never a count. Nothing has been printed yet: every line is built before the first is printed.
    return unknown(`bundle unreadable: ${err instanceof Error ? err.message : String(err)}`);
  }
  for (const line of lines) log(line);
  return 0;
}
