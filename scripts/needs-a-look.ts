/**
 * `images/<app>/needs-a-look.json` (platform spec §4.6): the shots whose last run changed more than 2 % of their
 * pixels, or are new, with the articles that use them. The screenshot runner writes it; the build prints it as
 * NEEDS A LOOK lines. It is the auditor's queue and a report only: nothing here refuses a build (no new gate,
 * Kelly 2026-10-08). One module reads and writes it, so the two sides can't disagree about its shape.
 */
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { HelpShotWidthName } from "../src/types.js";

export interface NeedsALookEntry {
  id: string;
  width: HelpShotWidthName;
  /** Share of pixels that changed, 0–1, rounded to 4 places; null for a shot with no earlier picture. */
  changed: number | null;
  /** The new picture, relative to images/<app>/. */
  file: string;
  /** Slugs of the articles whose front matter names this shot, sorted. */
  articles: string[];
}

export interface NeedsALookFile {
  app: string;
  shots: NeedsALookEntry[];
}

export function needsALookPath(root: string, app: string): string {
  return join(root, "images", app, "needs-a-look.json");
}

const WIDTHS: readonly HelpShotWidthName[] = ["desktop", "phone"];

/** Writes this run's list (it replaces the last run's), sorted by shot id then width, through a rename. */
export function writeNeedsALook(root: string, app: string, entries: NeedsALookEntry[]): void {
  const shots = [...entries]
    .sort((a, b) => (a.id === b.id ? WIDTHS.indexOf(a.width) - WIDTHS.indexOf(b.width) : a.id < b.id ? -1 : 1))
    .map((e) => ({ id: e.id, width: e.width, changed: e.changed, file: e.file, articles: [...e.articles].sort() }));
  const body: NeedsALookFile = { app, shots };
  const file = needsALookPath(root, app);
  const tmp = `${file}.tmp-${process.pid}`;
  writeFileSync(tmp, `${JSON.stringify(body, null, 2)}\n`);
  renameSync(tmp, file);
}

function isEntry(v: unknown): v is NeedsALookEntry {
  if (!v || typeof v !== "object") return false;
  const e = v as Record<string, unknown>;
  return (
    typeof e.id === "string" &&
    (e.width === "desktop" || e.width === "phone") &&
    (e.changed === null || (typeof e.changed === "number" && e.changed >= 0 && e.changed <= 1)) &&
    typeof e.file === "string" &&
    Array.isArray(e.articles) &&
    e.articles.every((a) => typeof a === "string")
  );
}

/** "3.45 %" from 0.0345; never more than two decimals. */
export function percent(changed: number): string {
  return `${Number((changed * 100).toFixed(2))} %`;
}

/**
 * The build's NEEDS A LOOK lines for one app: one per entry, or one line saying the file can't be read. Never throws:
 * a broken list must not stop a build, and must not pass silently either.
 */
export function needsALookLines(root: string, app: string): string[] {
  const file = needsALookPath(root, app);
  const rel = `images/${app}/needs-a-look.json`;
  try {
    if (!existsSync(file)) return [];
    const raw = JSON.parse(readFileSync(file, "utf8")) as unknown;
    const shots = raw && typeof raw === "object" ? (raw as { shots?: unknown }).shots : undefined;
    if (!Array.isArray(shots) || !shots.every(isEntry)) throw new Error("it is not { app, shots: [{ id, width, changed, file, articles }] }");
    return shots.map((e) => {
      const what = e.changed === null ? "new picture" : `${percent(e.changed)} changed`;
      const articles = e.articles.length > 0 ? e.articles.join(", ") : "none yet";
      return `NEEDS A LOOK ${app} ${e.id} ${e.width}: ${what} → images/${app}/${e.file} · articles: ${articles}`;
    });
  } catch (err) {
    return [`NEEDS A LOOK ${app}: ${rel} can't be read (${err instanceof Error ? err.message : String(err)}); open it by hand`];
  }
}
