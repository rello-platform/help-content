/**
 * R-111: `npm run record -- --app <app> --article <slug> --work <dir> [--db-branch <br-…>] [--branch-expires <ISO>] [--https] [--step <n>]`
 *        `npm run record -- --app <app> --article <slug> --work <dir> --sessions <folder> [--step <n>]`
 *        `npm run record -- --app <app> --article <slug> --work <dir> --assemble`
 *
 * A video that is filmed from more than one demo takes one more folder for each other demo it names: `--demo-<name> <folder>`
 * (scripts/record-demos.ts has the names), where that demo's own clone writes to: node_modules/.cache/help-demo in it.
 *
 * Records the article's video from `shots/<app>.videos.ts` (the recorder is scripts/record-core.ts): run it once per
 * persona the plan names, with the app running locally on its demo branch as for the pictures (never production, never
 * on a timer). The second form is for an app filmed from its own local demo (Rallyroo): one run takes every persona, signed
 * in from the files the demo writes to that folder. A step that fails leaves a covered picture and the page's words beside
 * the scenes. Then once with --assemble to write videos/<app>/<slug>.{mp4,vtt,webp} and print the front matter.
 * Needs ffmpeg with libx264 for --assemble (macOS: brew install ffmpeg). The work folder holds the frames; keep it out
 * of the repo.
 *
 * Exit 0: every scene this run could record was recorded (or the video was assembled). 1: refused or failed. 2: bad
 * arguments or plan.
 */
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { HelpShotList } from "../src/types.js";
import { buildApp, readGit } from "./build.js";
import { loadApp, todayUtc } from "./load-content.js";
import { DEMOS } from "./record-demos.js";
import { assembleVideo, runRecord, sectionMismatch, stepCounter, stepWords, validateVideoList } from "./record-core.js";
import { validateShotList } from "./shoot-core.js";
import { workFolderError } from "./work-folder.js";

const USAGE = "usage: npm run record -- --app <app> --article <slug> --work <dir> [--db-branch <br-…>] [--branch-expires <ISO>] [--https] [--step <n>] [--sessions <folder>] [--demo-<name> <folder>] [--assemble]";

/** The flags that take a value, and what that is. */
const TAKES = new Map([
  ["--app", "the app's name"],
  ["--article", "the article's slug"],
  ["--work", "a folder outside the repo"],
  ["--db-branch", "the demo branch's id (br-…)"],
  ["--branch-expires", "the time the branch ends"],
  ["--step", "a step number"],
  ["--sessions", "the folder the demo writes its sign-in files to"],
  ...Object.keys(DEMOS).map((name): [string, string] => [`--demo-${name}`, `the folder the ${name} demo writes to`]),
]);
const SWITCHES = ["--https", "--assemble"];

/**
 * Reads the command from left to right. Whatever would be passed over in silence is bad, wherever it stands: a run would start that
 * the command didn't ask for. So a flag with no value or an empty one, a flag given twice, and a word that belongs to no flag.
 */
function readFlags(argv: readonly string[]): { given: Map<string, string>; bad: string[] } {
  const given = new Map<string, string>();
  const bad: string[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i] ?? "";
    const what = TAKES.get(flag);
    if (what === undefined && !SWITCHES.includes(flag)) {
      bad.push(`unknown ${flag === "" ? "empty word" : flag}`);
      continue;
    }
    if (seen.has(flag)) bad.push(`${flag} is given twice`);
    seen.add(flag);
    if (what === undefined) {
      given.set(flag, "");
      continue;
    }
    const value = argv[i + 1];
    if (value === undefined || value.startsWith("--")) bad.push(`${flag} needs ${what}`);
    else {
      i += 1;
      if (value.trim() === "") bad.push(`${flag} needs ${what}`);
      else given.set(flag, value);
    }
  }
  return { given, bad };
}

async function main(argv: string[]): Promise<number> {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const { given, bad } = readFlags(argv);
  const arg = (name: string): string | undefined => given.get(name);
  const app = arg("--app");
  const article = arg("--article");
  const workArg = arg("--work");
  if (bad.length > 0 || !app || !article || !workArg) {
    for (const b of bad.length > 0 ? bad : ["--app, --article and --work are required"]) console.error(`record: ${b}`);
    console.error(USAGE);
    return 2;
  }
  const sessions = arg("--sessions");
  const work = resolve(workArg);
  const badFolder = workFolderError(root, work, article);
  if (badFolder) {
    console.error(`record: ${badFolder}`);
    return 2;
  }
  const shotFile = join(root, "shots", `${app}.shots.ts`);
  const videoFile = join(root, "shots", `${app}.videos.ts`);
  if (!existsSync(shotFile) || !existsSync(videoFile)) {
    console.error(`record: shots/${app}.shots.ts and shots/${app}.videos.ts are both needed`);
    return 2;
  }
  const list = validateShotList(((await import(pathToFileURL(shotFile).href)) as { default?: unknown }).default, app);
  if (!list.ok) {
    for (const e of list.errors) console.error(`shots/${app}.shots.ts: ${e}`);
    return 2;
  }
  // The other demos whose screens have a shot list of their own (the pictures of them are taken from it too).
  const lists: Record<string, HelpShotList> = {};
  for (const [name, demo] of Object.entries(DEMOS)) {
    const file = `shots/${app}.${name}.shots.ts`;
    if (!("ownList" in demo) || !existsSync(join(root, file))) continue;
    const other = validateShotList(((await import(pathToFileURL(join(root, file)).href)) as { default?: unknown }).default, app);
    if (!other.ok) {
      for (const e of other.errors) console.error(`${file}: ${e}`);
      return 2;
    }
    lists[name] = other.value;
  }
  const built = buildApp(root, app, { today: todayUtc(), git: readGit(root) });
  if (!built.bundle) {
    for (const i of built.issues) console.error(`${i.file}:${i.line}  ${i.rule}  ${i.message}`);
    console.error("record: the content must build first (the captions are the built step words)");
    return 1;
  }
  const bundle = built.bundle;
  const videos = validateVideoList(((await import(pathToFileURL(videoFile).href)) as { default?: unknown }).default, list.value, stepCounter(bundle.articles), { lists });
  if (!videos.ok) {
    for (const e of videos.errors) console.error(`shots/${app}.videos.ts: ${e}`);
    return 2;
  }
  // R-113: a ready video's front matter and its plan name the same section (the bundle doesn't carry it; the front matter does).
  const frontMatter = loadApp(root, app, todayUtc()).library?.articles.find((x) => x.slug === article)?.frontMatter;
  const mismatch = sectionMismatch(videos.value.videos.find((v) => v.article === article)?.section, frontMatter?.video ?? null);
  if (mismatch) {
    console.error(`record: ${article}: ${mismatch}`);
    return 2;
  }
  if (given.has("--assemble")) {
    const plan = videos.value.videos.find((v) => v.article === article);
    const a = bundle.articles.find((x) => x.slug === article);
    if (!plan || !a) {
      console.error(`record: no plan or article ${article}`);
      return 2;
    }
    const titles = stepWords(a, plan.section);
    if (!titles) {
      console.error(`record: ${article} has no section "${plan.section ?? ""}" (R-113)`);
      return 2;
    }
    const r = await assembleVideo({ root, app, article, plan, titles: titles.map((s) => s.title), work });
    for (const l of r.lines) console.log(l);
    return r.code;
  }
  const stepArg = arg("--step");
  const step = stepArg === undefined ? undefined : Number(stepArg);
  if (step !== undefined && (!Number.isInteger(step) || step < 1)) {
    console.error("record: --step must be a step number (1 or more)");
    return 2;
  }
  const dbBranch = arg("--db-branch");
  const branchExpires = arg("--branch-expires");
  const folders = Object.fromEntries(Object.keys(DEMOS).flatMap((name) => (given.has(`--demo-${name}`) ? [[name, resolve(given.get(`--demo-${name}`) ?? "")]] : [])));
  const run = await runRecord({
    root,
    list: list.value,
    videos: videos.value,
    article,
    bundle,
    work,
    ...(dbBranch ? { dbBranch } : {}),
    ...(branchExpires ? { branchExpires } : {}),
    https: given.has("--https"),
    ...(sessions !== undefined ? { sessions: resolve(sessions) } : {}),
    ...(step !== undefined ? { step } : {}),
    demos: { lists, folders },
  });
  return run.code;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).then(
    (code) => process.exit(code),
    (err: unknown) => {
      console.error(`record: ${err instanceof Error ? (err.stack ?? err.message) : String(err)}`);
      process.exit(1);
    },
  );
}
