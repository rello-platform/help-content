/**
 * R-145: a mask in shots/ names a thing, never its state. The picture tool covers what a mask matches when the covers go on; a
 * mask such as `.rate:not([hidden])` starts to match, or stops, when an attribute changes, and the tool doesn't watch
 * attributes (a caret, an animation and focus change them all the time). `check:content` refuses one.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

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
  line: number;
  path: string;
  message: string;
}
interface Masked {
  at: string;
  mask: readonly string[];
}

/** Every mask of a list, with what holds it: a shot by its id, a video's scene by its article and step. */
function masksOf(list: unknown): Masked[] {
  const { shots, videos } = (list ?? {}) as { shots?: { id: string; mask: string[] }[]; videos?: { article: string; scenes: { step: number; mask: string[] }[] }[] };
  if (!Array.isArray(shots) && !Array.isArray(videos)) throw new Error("its default export has no shots and no videos");
  return [
    ...(shots ?? []).map((s) => ({ at: `${s.id} mask`, mask: s.mask })),
    ...(videos ?? []).flatMap((v) => v.scenes.map((s) => ({ at: `${v.article} step ${s.step} mask`, mask: s.mask }))),
  ];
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
      const lines = readFileSync(join(dir, name), "utf8").split("\n");
      const { default: list } = (await import(pathToFileURL(join(dir, name)).href)) as { default?: unknown };
      for (const { at, mask } of masksOf(list)) {
        for (const selector of mask) {
          masks += 1;
          const form = stateIn(selector);
          // The line that writes the selector, which can be a constant several shots share.
          if (form !== null) issues.push({ file, line: Math.max(1, lines.findIndex((l) => l.includes(selector)) + 1), path: at, message: `the mask ${JSON.stringify(selector)} names a state (${JSON.stringify(form)}): name the thing itself, so it stays covered whatever its state (R-145)` });
        }
      }
    } catch (err) {
      issues.push({ file, line: 1, path: "(file)", message: `can't be read, so its masks weren't checked: ${err instanceof Error ? err.message : String(err)}` });
    }
  }
  return { lists: files.length, masks, issues };
}
