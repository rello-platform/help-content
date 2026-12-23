/**
 * `npm run check:content [-- --app <slug>]`: validates every app's content files and prints one line per issue as
 * `file:line  path  message`, then one summary line per app. Exit 1 when any issue exists. Run by .husky/pre-push.
 * After the summary, a LOOK line per outlined picture that several steps show (shared-outlines.ts): a report, never an exit 1.
 * It also reads the app's picture and video lists: a mask that names a state is refused (R-145, state-masks.ts).
 */
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { listApps, loadApp, todayUtc } from "./load-content.js";
import { sharedOutlineLines } from "./shared-outlines.js";
import { checkMasks } from "./state-masks.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const argIdx = process.argv.indexOf("--app");
const only = argIdx >= 0 ? process.argv[argIdx + 1] : undefined;
if (argIdx >= 0 && !only) {
  console.error("check:content: --app needs an app slug");
  process.exit(2);
}

let failed = false;
try {
  const apps = only ? [only] : listApps(root);
  if (apps.length === 0) {
    console.error("check:content: no apps found under apps/ or articles/");
    process.exit(1);
  }
  for (const app of apps) {
    const content = loadApp(root, app, todayUtc());
    for (const i of content.issues) console.error(`${i.file}:${i.line}  ${i.path || "(file)"}  ${i.message}`);
    const lib = content.library;
    const shared = lib?.synonyms.filter((s) => s.app === null).reduce((n, s) => n + Object.keys(s.synonyms).length, 0) ?? 0;
    const own = lib?.synonyms.filter((s) => s.app !== null).reduce((n, s) => n + Object.keys(s.synonyms).length, 0) ?? 0;
    console.log(
      `CONTENT ${app}: ${lib?.articles.length ?? 0} articles, ${lib?.glossary.terms.length ?? 0} terms, ` +
        `${lib?.topics.topics.length ?? 0} topics, ${own} synonyms (+${shared} shared), ${content.issues.length} refusals`,
    );
    for (const line of sharedOutlineLines(root, content)) console.log(line);
    const { lists, masks, issues } = await checkMasks(root, app);
    for (const i of issues) console.error(`${i.file}${i.line === null ? "" : `:${i.line}`}  ${i.path}  ${i.message}`);
    console.log(`MASKS ${app}: ${masks} in ${lists} lists, ${issues.length} name a state`);
    if (content.issues.length + issues.length > 0) failed = true;
  }
} catch (err) {
  console.error(`check:content: could not read the content: ${err instanceof Error ? err.stack ?? err.message : String(err)}`);
  process.exit(1);
}
process.exit(failed ? 1 : 0);
