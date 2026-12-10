// Consumer test: install the PACKED package into a fresh project and load it the way consumers do (copied from
// @rello-platform/upgrade-content, PLATFORM AUDIT 78 GD-46: tsx tests and a tsc check of the source were green while
// the shipped dist/ could not be imported). Run by .husky/pre-push after `npm run compile`.
//   1. `npm pack` this repo (exactly the files a git install gets);
//   2. install that tarball into a fresh temp project;
//   3. plain Node imports the package by name: the runtime exports are EXACTLY the listed set, and the schema runs;
//   4. tsc --noEmit of a TypeScript consumer of every type, under NodeNext and under Bundler;
//   5. the temp dirs are removed in `finally`.
// Any failure exits 1. Nothing here is optional and nothing is swallowed.
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PKG = "@rello-platform/help-content";
const TSC = join(REPO, "node_modules", "typescript", "bin", "tsc");

// EVERY runtime export. The import check asserts the namespace's key set EQUALS this list, so an export added to
// src/ without being listed here fails the push.
const RUNTIME_EXPORTS = [
  "HELP_BUNDLE_SCHEMA_VERSION",
  "ALL_PLANS", "ARTICLE_TYPES", "AUDIENCES", "ROUTED_TYPES", "FRONT_MATTER_KEYS", "HOW_TO_VERBS", "LIMITS", "HELP_SUPPORT",
  "COMMIT_PATTERN", "GUIDE_KEY_PATTERN", "PLAN_KEY_PATTERN", "ROUTE_PATTERN", "SHORT_LINK_PATTERN", "SHOT_ID_PATTERN",
  "SLUG_MAX", "SLUG_PATTERN", "TOPIC_KEY_PATTERN",
  "validateAppConfig", "validateFrontMatter", "validateGlossaryFile", "validateGoTo", "validateHelpEvent",
  "validateLibrary", "validateMarkers", "validateSynonymsFile", "validateTopicsFile",
];

const RUNTIME_CHECK = `
import assert from "node:assert/strict";
import * as m from "${PKG}";
import { PLATFORM_BRAND } from "@rello-platform/slugs";
const want = ${JSON.stringify(RUNTIME_EXPORTS)};
assert.deepEqual(Object.keys(m).sort(), [...want].sort(), "import: the runtime exports are not exactly the listed set");
assert.equal(m.HELP_BUNDLE_SCHEMA_VERSION, 1);
// R-15: support is the installed slugs' PLATFORM_BRAND, never a typed value.
assert.equal(m.HELP_SUPPORT.supportName, PLATFORM_BRAND.name + " Support");
assert.equal(m.HELP_SUPPORT.supportEmail, PLATFORM_BRAND.supportEmail);
const ok = m.validateHelpEvent({ kind: "search-zero", app: "pathfinder-pro", query: "wix", surface: "bubble", bundleCommit: "f2fc9ff5cb", clientEventId: "e1" });
assert.equal(ok.ok, true);
const bad = m.validateHelpEvent({ kind: "search-zero", app: "pathfinder-pro", query: "Wix", surface: "bubble", bundleCommit: "f2fc9ff5cb", clientEventId: "e1", extra: 1 });
assert.equal(bad.ok, false);
assert.deepEqual(bad.issues.map((i) => i.path).sort(), ["extra", "query"]);
const app = m.validateAppConfig({ app: "pathfinder-pro", name: "PathfinderPro", helpTitle: "PathfinderPro Help", plans: { rates: { name: "Rates", onSale: true } }, supportEmail: "x@y.z" }, "apps/pathfinder-pro.yaml");
assert.equal(app.ok, false);
assert.ok(m.ROUTE_PATTERN.test("/dashboard/settings?tab=billing"));
console.log("runtime: the " + want.length + " runtime exports are exactly the listed set; schema checks pass in plain Node " + process.version);
`;

const TS_CONSUMER = `
import {
  validateFrontMatter, validateHelpEvent, HELP_SUPPORT,
  type Checked, type FrontMatterContext, type HelpLibrary, type SchemaIssue,
  type HelpBundle, type HelpArticle, type HelpBlock, type HelpInline, type HelpPointer, type HelpSearchHit,
  type HelpLoadResult, type HelpLoadFailure, type HelpFooterInfo, type HelpStartHere, type HelpStartHereStep,
  type HelpStats, type HelpArticleRef, type HelpEvent, type HelpFeedbackEvent, type HelpSearchMissEvent,
  type HelpShotList, type HelpShot, type HelpShotStep, type HelpAppConfig, type HelpArticleFrontMatter,
  type HelpTopicsFile, type HelpGlossaryFile, type HelpSynonymsFile, type HelpNames, type HelpPlan,
  type HelpGoTo, type HelpStep, type HelpImage,
} from "${PKG}";

const result: Checked<HelpEvent> = validateHelpEvent({});
if (!result.ok) { const first: SchemaIssue | undefined = result.issues[0]; void first; }
const support: string = HELP_SUPPORT.supportEmail;
declare const bundle: HelpBundle;
const article: HelpArticle | undefined = bundle.articles[0];
declare const load: HelpLoadResult;
if (load.status === "unavailable") { const why: HelpLoadFailure = load.failure; void why; }
// R-14 D-10: a Start-here step links to its how-to.
const step: HelpStartHereStep = { label: "Turn on a lender", done: false, articleSlug: "add-a-lender" };
const start: HelpStartHere = { planName: "Rates", steps: [step], guideSlug: null };
// R-14 D-3: the shot list carries the app's base URL and port.
declare const shots: HelpShotList;
const port: number = shots.port;
const signIn: string | null = shots.signInPath;
const names: HelpNames | undefined = undefined;
// R-19: a step may carry goTo; a stand-in image may have no picture yet.
const goTo: HelpGoTo = { path: "/dashboard/rate-widget", guide: "rate-widget-new" };
const goStep: HelpStep = { title: "Start a new widget", body: [], goTo };
const standIn: HelpImage = { id: "pfp.rate-widget.list", alt: null, desktop: null, markers: [], standIn: true, shotAt: null };
void goStep; void standIn;
// The types are real, not \`any\`: each of these must be a compile error.
// @ts-expect-error a Start-here step must carry articleSlug
const noSlug: HelpStartHereStep = { label: "x", done: false };
// @ts-expect-error the app config has no support fields (R-15)
const cfg: HelpAppConfig = { app: "pathfinder-pro", name: "P", helpTitle: "P Help", otherBrandsAllowed: [], plans: {}, supportEmail: "x" };
// @ts-expect-error not an event kind
const ev: HelpEvent["kind"] = "view";
export { article, start, port, signIn, names, support, noSlug, cfg, ev };
export type { FrontMatterContext, HelpLibrary, HelpBlock, HelpInline, HelpPointer, HelpSearchHit, HelpFooterInfo,
  HelpStats, HelpArticleRef, HelpFeedbackEvent, HelpSearchMissEvent, HelpShot, HelpShotStep, HelpArticleFrontMatter,
  HelpTopicsFile, HelpGlossaryFile, HelpSynonymsFile, HelpPlan };
void validateFrontMatter;
`;

function run(cmd, args, opts) {
  try {
    return execFileSync(cmd, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], ...opts });
  } catch (err) {
    const how = err.status ?? err.signal ?? `${err.code ?? "spawn error"}: ${err.message}`;
    const out = [err.stdout, err.stderr].filter(Boolean).join("\n").trim();
    throw new Error(`${[cmd, ...args].join(" ").slice(0, 200)}\n  exited ${how}\n${out}`);
  }
}

const root = mkdtempSync(join(tmpdir(), "help-content-consumer-"));
let failed = false;
try {
  const packDir = join(root, "pack");
  const app = join(root, "app");
  run("mkdir", ["-p", packDir, app]);
  const packed = JSON.parse(run("npm", ["pack", "--json", "--pack-destination", packDir], { cwd: REPO, timeout: 120_000 }));
  const tarball = join(packDir, packed[0].filename);
  console.log(`packed: ${packed[0].filename} (${packed[0].entryCount} files)`);
  writeFileSync(join(app, "package.json"), JSON.stringify({ name: "help-content-consumer", private: true, type: "module" }, null, 2));
  run("npm", ["install", "--no-audit", "--no-fund", "--no-package-lock", "--ignore-scripts", tarball], { cwd: app, timeout: 300_000 });
  console.log("installed the tarball into a fresh project");
  process.stdout.write(run(process.execPath, ["--input-type=module", "-e", RUNTIME_CHECK], { cwd: app, timeout: 60_000 }));
  writeFileSync(join(app, "consumer.ts"), TS_CONSUMER);
  for (const [label, flags] of [
    ["NodeNext", ["--module", "nodenext", "--moduleResolution", "nodenext"]],
    ["Bundler", ["--module", "esnext", "--moduleResolution", "bundler"]],
  ]) {
    run(process.execPath, [TSC, "--noEmit", "--strict", "--target", "es2022", ...flags, "consumer.ts"], { cwd: app, timeout: 120_000 });
    console.log(`types: tsc --noEmit consumer.ts OK (${label})`);
  }
  console.log("consumer test: PASS");
} catch (err) {
  failed = true;
  console.error(`consumer test: FAIL\n${err instanceof Error ? err.message : String(err)}`);
} finally {
  rmSync(root, { recursive: true, force: true });
}
process.exit(failed ? 1 : 0);
