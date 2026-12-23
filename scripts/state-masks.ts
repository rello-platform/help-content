/**
 * R-145: a mask in shots/ names a thing, never its state. The picture tool covers what a mask matches when the covers go on; a
 * mask such as `.rate:not([hidden])` starts to match, or stops, when an attribute changes, and the tool doesn't watch
 * attributes (a caret, an animation and focus change them all the time). `check:content` refuses one.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";

const STATES: readonly [form: string, find: RegExp][] = [
  [":not(", /:not\(/i],
  ["[hidden", /\[\s*hidden\b/i],
  [":visible", /:visible\b/i],
  ["[aria-", /\[\s*aria-/i],
  ["[data-state", /\[\s*data-state\b/i],
];

/** The form of a state the mask names, or null. */
export function stateIn(mask: string): string | null {
  return STATES.find(([, find]) => find.test(mask))?.[0] ?? null;
}

export interface MaskIssue {
  file: string;
  /** Null when no one place in the file is sure to have written it (HA-1712). */
  line: number | null;
  path: string;
  message: string;
}
/** The values that tell one shot or scene from the others, outermost first: `id`, or `article` and `step`. */
type Within = readonly (readonly [key: string, value: string | number])[];
interface Masked {
  at: string;
  within: Within;
  mask: readonly string[];
}

/** Every mask of a list, with what holds it: a shot by its id, a video's scene by its article and step. */
function masksOf(list: unknown): Masked[] {
  const { shots, videos } = (list ?? {}) as { shots?: { id: string; mask: string[] }[]; videos?: { article: string; scenes: { step: number; mask: string[] }[] }[] };
  if (!Array.isArray(shots) && !Array.isArray(videos)) throw new Error("its default export has no shots and no videos");
  return [
    ...(shots ?? []).map((s) => ({ at: `${s.id} mask`, within: [["id", s.id]] as Within, mask: s.mask })),
    ...(videos ?? []).flatMap((v) => v.scenes.map((s) => ({ at: `${v.article} step ${s.step} mask`, within: [["article", v.article], ["step", s.step]] as Within, mask: s.mask }))),
  ];
}

const textOf = (n: ts.Node): string | null => (ts.isStringLiteralLike(n) || ts.isNumericLiteral(n) ? n.text : null);

/** Every node inside `node` that `is` wants. */
function all<T extends ts.Node>(node: ts.Node, is: (n: ts.Node) => n is T): T[] {
  const found: T[] = [];
  const walk = (n: ts.Node): void => {
    if (is(n)) found.push(n);
    ts.forEachChild(n, walk);
  };
  walk(node);
  return found;
}

/**
 * HA-1712: the line that writes the mask: in the shot or scene itself or, when it isn't there, the one place in the file that
 * writes it (a constant several share). Null when it is put together in code or could be in more than one place.
 */
function lineOf(file: ts.SourceFile, selector: string, within: Within): number | null {
  let own: ts.Node | undefined = file;
  for (const [key, value] of within) {
    own = own && all(own, ts.isObjectLiteralExpression).find((o) => o.properties.some((p) => ts.isPropertyAssignment(p) && p.name.getText(file) === key && textOf(p.initializer) === String(value)));
  }
  const writes = (n: ts.Node): n is ts.StringLiteralLike => ts.isStringLiteralLike(n) && n.text === selector;
  const mask = own && all(own, ts.isPropertyAssignment).find((p) => p.name.getText(file) === "mask");
  const everywhere = all(file, writes);
  const at = (mask && all(mask, writes)[0]) ?? (everywhere.length === 1 ? everywhere[0] : undefined);
  return at ? file.getLineAndCharacterOfPosition(at.getStart(file)).line + 1 : null;
}

/** Reads the app's lists (`shots/<app>.shots.ts`, `<app>.<other app>.shots.ts`, `<app>.videos.ts`). A list that can't be read is an issue. */
export async function checkMasks(root: string, app: string): Promise<{ lists: number; masks: number; issues: MaskIssue[] }> {
  const dir = join(root, "shots");
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.startsWith(`${app}.`) && /\.(shots|videos)\.ts$/.test(f)).sort() : [];
  const issues: MaskIssue[] = [];
  let masks = 0;
  for (const name of files) {
    const file = `shots/${name}`;
    try {
      const source = ts.createSourceFile(name, readFileSync(join(dir, name), "utf8"), ts.ScriptTarget.Latest, true);
      const { default: list } = (await import(pathToFileURL(join(dir, name)).href)) as { default?: unknown };
      for (const { at, within, mask } of masksOf(list)) {
        for (const selector of mask) {
          masks += 1;
          const form = stateIn(selector);
          if (form !== null) issues.push({ file, line: lineOf(source, selector, within), path: at, message: `the mask ${JSON.stringify(selector)} names a state (${JSON.stringify(form)}): name the thing itself, so it stays covered whatever its state (R-145)` });
        }
      }
    } catch (err) {
      issues.push({ file, line: 1, path: "(file)", message: `can't be read, so its masks weren't checked: ${err instanceof Error ? err.message : String(err)}` });
    }
  }
  return { lists: files.length, masks, issues };
}
