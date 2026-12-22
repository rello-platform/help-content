/**
 * `npm run shoot -- --app <app> [--only <shotId>] [--db-branch <id>] [--branch-expires <ISO>]`
 * For a list that names a local run (Rallyroo): `npm run shoot -- --app rello --sessions <the demo's folder> [--only <shotId>]`
 * For the app's screens another app draws (a homeowner's page): the same with `--from <that app>`, from `shots/<app>.<that app>.shots.ts`
 *
 * Shoots the app's screens from `shots/<app>.shots.ts` into `images/<app>/` (platform spec §4.6; the runner is
 * scripts/shoot-core.ts). Run it by hand per article wave against the app running locally on its demo branch; never
 * against production and never on a timer. Commit what it writes as a normal pull request and read the NEEDS A LOOK
 * lines the build prints before merging.
 *
 * Exit 0: every shot it ran was shot. 1: refused, or a shot failed (its old pictures stay). 2: bad arguments or list.
 */
import { existsSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { loadApp, todayUtc } from "./load-content.js";
import type { HelpShotList } from "../src/types.js";
import { parseShootArgs, runShoot, validateShotList, type Checked } from "./shoot-core.js";
import { localRunOf } from "./shoot-local.js";

const USAGE = "usage: npm run shoot -- --app <app> [--only <shotId>] [--db-branch <br-…>] [--branch-expires <ISO>]\n       npm run shoot -- --app <app with a localRun list> --sessions <folder> [--from <the app that draws them>] [--only <shotId>]";

/** Shot id → the slugs of the articles whose front matter lists it. */
function articleUses(root: string, app: string): Record<string, string[]> {
  const uses: Record<string, string[]> = {};
  const content = loadApp(root, app, todayUtc());
  if (!content.library) {
    console.warn(`shoot: ${app}'s articles have ${content.issues.length} content issues (npm run check:content), so needs-a-look.json can't name the articles per shot`);
    return uses;
  }
  for (const a of content.library.articles) for (const s of a.frontMatter.shots) (uses[s.id] ??= []).push(a.slug);
  return uses;
}

/**
 * The list a run shoots, and the shot ids of the app's other lists (`<app>.shots.ts`, `<app>.<other app>.shots.ts`), which
 * the run must leave alone. Every list is read, so one that is broken, or an id that is in two of them, stops the run.
 */
export async function loadShotLists(root: string, app: string, from?: string): Promise<Checked<{ list: HelpShotList; otherShots: string[] }>> {
  const dir = join(root, "shots");
  const wanted = from === undefined ? `${app}.shots.ts` : `${app}.${from}.shots.ts`;
  if (!existsSync(join(dir, wanted))) return { ok: false, errors: [`there is no shot list at shots/${wanted}`] };
  const errors: string[] = [];
  const seen = new Map<string, string>();
  let list: HelpShotList | null = null;
  const otherShots: string[] = [];
  for (const f of readdirSync(dir).filter((name) => name.startsWith(`${app}.`) && name.endsWith(".shots.ts")).sort()) {
    const mod = (await import(pathToFileURL(join(dir, f)).href)) as { default?: unknown };
    const checked = validateShotList(mod.default, app);
    if (!checked.ok) {
      errors.push(...checked.errors.map((e) => `shots/${f}: ${e}`));
      continue;
    }
    const drawnBy = f === `${app}.shots.ts` ? undefined : f.slice(app.length + 1, -".shots.ts".length);
    if (localRunOf(checked.value)?.servedBy !== drawnBy) errors.push(`shots/${f}: localRun.servedBy must be ${drawnBy === undefined ? "left out" : JSON.stringify(drawnBy)}, as the file's name says`);
    for (const { id } of checked.value.shots) {
      const first = seen.get(id);
      if (first !== undefined) errors.push(`shots/${f}: ${id} is in shots/${first} too`);
      seen.set(id, f);
      if (f !== wanted) otherShots.push(id);
    }
    if (f === wanted) list = checked.value;
  }
  return errors.length > 0 || !list ? { ok: false, errors } : { ok: true, value: { list, otherShots } };
}

async function main(argv: string[]): Promise<number> {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const args = parseShootArgs(argv);
  if (!args.ok) {
    for (const e of args.errors) console.error(`shoot: ${e}`);
    console.error(USAGE);
    return 2;
  }
  const { app, from, ...options } = args.value;
  const lists = await loadShotLists(root, app, from);
  if (!lists.ok) {
    for (const e of lists.errors) console.error(`shoot: ${e}`);
    return 2;
  }
  const run = await runShoot({ root, ...lists.value, ...options, articleUses: articleUses(root, app) });
  return run.code;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).then(
    (code) => process.exit(code),
    (err: unknown) => {
      console.error(`shoot: ${err instanceof Error ? (err.stack ?? err.message) : String(err)}`);
      process.exit(1);
    },
  );
}
