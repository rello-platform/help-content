/**
 * Prompt 426: a picture has one set of outlines, whoever shows it. When several steps show the same outlined picture, the
 * outline can be on the wrong thing for some of them. `check:content` prints one LOOK line per such picture, naming the
 * steps, for a person to read. A report only: it adds no refusal and never changes an exit code.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { shownShots } from "../src/build/markdown.js";
import type { AppContent } from "./load-content.js";

type Outlined = { markers?: readonly unknown[] };
export interface GuideBody {
  file: string;
  body: string;
  /** The file line of the body's first line. */
  bodyLine: number;
}

/** The pictures with an outline: in the manifest, or given by a guide's own `markers`. */
export function outlinedPictures(manifest: Record<string, Outlined>, listed: readonly (Outlined & { id: string })[]): Set<string> {
  const all = [...Object.entries(manifest), ...listed.map((s) => [s.id, s] as const)];
  return new Set(all.filter(([, s]) => (s.markers?.length ?? 0) > 0).map(([id]) => id));
}

/** One line per outlined picture that two or more steps show, by picture id. A figure has no instruction, so it isn't counted. */
export function sharedOutlines(app: string, guides: readonly GuideBody[], outlined: ReadonlySet<string>): string[] {
  const steps = new Map<string, string[]>();
  for (const g of guides) {
    for (const s of shownShots(g.body)) {
      if (s.title === null || !outlined.has(s.id)) continue;
      steps.set(s.id, [...(steps.get(s.id) ?? []), `${g.file}:${g.bodyLine + s.line - 1} ${JSON.stringify(s.title)}`]);
    }
  }
  return [...steps]
    .filter(([, at]) => at.length > 1)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([id, at]) => `LOOK ${app} ${id}: one outline for ${at.length} steps · ${at.join(" · ")}`);
}

/** The lines for one app as loaded. An unreadable manifest is said, never read as "no outlines". */
export function sharedOutlineLines(root: string, content: AppContent): string[] {
  const { app, library } = content;
  if (!library) return [];
  const file = `images/${app}/manifest.json`;
  let manifest: Record<string, Outlined> = {};
  if (existsSync(join(root, file))) {
    try {
      manifest = (JSON.parse(readFileSync(join(root, file), "utf8")) as { shots: Record<string, Outlined> }).shots;
    } catch (err) {
      return [`LOOK ${app}: ${file} can't be read, so shared outlines weren't looked for: ${err instanceof Error ? err.message : String(err)}`];
    }
  }
  const guides = library.articles.map((a) => ({ file: a.file, body: content.bodies[a.slug] ?? "", bodyLine: content.bodyLines[a.slug] ?? 1 }));
  return sharedOutlines(app, guides, outlinedPictures(manifest, library.articles.flatMap((a) => a.frontMatter.shots)));
}
