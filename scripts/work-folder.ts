/**
 * HA-1947: where the video recorder's work folder really lies. The recorder deletes what an earlier run left there, so a link must not make
 * it a folder of the repository. Asked before anything is deleted or written, by the command and again by the run itself.
 */
import { lstatSync, readlinkSync, realpathSync, statSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";

/** As many links after each other as the system itself follows. */
const MAX_LINKS = 32;
const notThere = (err: unknown): boolean => (err as NodeJS.ErrnoException | null)?.code === "ENOENT";

/** The place a path leads to with every link followed, also when the last folders of it, or what a link leads to, aren't there yet. */
function liesAt(path: string, links = 0): string {
  if (links > MAX_LINKS) throw new Error(`${path} leads round in a ring of links`);
  try {
    return realpathSync(path);
  } catch (err) {
    if (!notThere(err)) throw err;
  }
  const up = liesAt(dirname(path), links);
  const here = join(up, basename(path));
  try {
    if (lstatSync(here).isSymbolicLink()) return liesAt(resolve(up, readlinkSync(here)), links + 1);
  } catch (err) {
    if (!notThere(err)) throw err;
  }
  return here;
}

/** What tells one folder from every other, however its path is written (in other letters, say); null when it isn't there. */
function sameness(path: string): string | null {
  const at = statSync(path, { bigint: true, throwIfNoEntry: false });
  return at ? `${at.dev}:${at.ino}` : null;
}

function liesIn(folder: string, path: string): boolean {
  const root = liesAt(folder);
  const its = sameness(root);
  for (let at = liesAt(path); ; at = dirname(at)) {
    if (at === root || (its !== null && sameness(at) === its)) return true;
    if (at === dirname(at)) return false;
  }
}

/** Why the recorder may not work in `work`; null when it may. The article's own folder and the list of frames in it are looked at too. */
export function workFolderError(root: string, work: string, article: string): string | null {
  try {
    const inside = [work, join(work, article), join(work, article, "frames.txt")].some((p) => liesIn(root, resolve(p)));
    return inside ? "--work must be outside the repo (the frames are not committed), links followed" : null;
  } catch (err) {
    return `--work can't be looked up: ${err instanceof Error ? err.message : String(err)}`;
  }
}
