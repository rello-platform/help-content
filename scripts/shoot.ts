/**
 * `npm run shoot -- --app <app> [--only <shotId>] [--db-branch <id>] [--branch-expires <ISO>]`
 * For a list that names a local run (Rallyroo): `npm run shoot -- --app rello --sessions <the demo's folder> [--only <shotId>]`
 *
 * Shoots the app's screens from `shots/<app>.shots.ts` into `images/<app>/` (platform spec §4.6; the runner is
 * scripts/shoot-core.ts). Run it by hand per article wave against the app running locally on its demo branch; never
 * against production and never on a timer. Commit what it writes as a normal pull request and read the NEEDS A LOOK
 * lines the build prints before merging.
 *
 * Exit 0: every shot it ran was shot. 1: refused, or a shot failed (its old pictures stay). 2: bad arguments or list.
 */
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { loadApp, todayUtc } from "./load-content.js";
import { parseShootArgs, runShoot, validateShotList } from "./shoot-core.js";

const USAGE = "usage: npm run shoot -- --app <app> [--only <shotId>] [--db-branch <br-…>] [--branch-expires <ISO>]\n       npm run shoot -- --app <app with a localRun list> --sessions <folder> [--only <shotId>]";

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

async function main(argv: string[]): Promise<number> {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const args = parseShootArgs(argv);
  if (!args.ok) {
    for (const e of args.errors) console.error(`shoot: ${e}`);
    console.error(USAGE);
    return 2;
  }
  const { app } = args.value;
  const file = join(root, "shots", `${app}.shots.ts`);
  if (!existsSync(file)) {
    console.error(`shoot: there is no shot list at shots/${app}.shots.ts`);
    return 2;
  }
  const mod = (await import(pathToFileURL(file).href)) as { default?: unknown };
  const list = validateShotList(mod.default, app);
  if (!list.ok) {
    for (const e of list.errors) console.error(`shots/${app}.shots.ts: ${e}`);
    return 2;
  }
  const run = await runShoot({ root, list: list.value, ...args.value, articleUses: articleUses(root, app) });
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
