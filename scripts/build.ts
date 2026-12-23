/**
 * `npm run build -- --app <slug> | --all [--out <dir>]` (platform spec §4.2): validates one app's content (or every
 * app's), compiles it, and writes `<out>/<app>/bundle.json` and `<out>/<app>/current.json` (default out: `dist`).
 *
 * Deterministic: the same commit gives the same bytes. `commit` is HEAD, `commitTime` and `builtAt` are HEAD's
 * committer time, and each article's `updatedAt` is the committer time of the last commit that touched its file.
 * Any refusal prints `file:line  rule  message`, writes nothing for that app, and exits 1. Run by .husky/pre-push.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { withoutGitLocation } from "./git-env.mjs";
import { parse as yamlParse } from "yaml";
import { buildBundle, COMPILER, type BuildResult, type Compiler, type ManifestShot } from "../src/build/bundle.js";
import type { BuildRule } from "../src/build/markdown.js";
import { SHOT_ID_PATTERN, validateAppConfig, validateMarkers } from "../src/schema.js";
import type { HelpBundle, HelpImageVariant, HelpPointer } from "../src/types.js";
import { lineFor, listApps, loadApp, todayUtc } from "./load-content.js";
import { needsALookLines } from "./needs-a-look.js";

export interface GitInfo {
  commit: string;
  /** ISO, UTC. */
  commitTime: string;
  /** Committer time (ISO, UTC) of the last commit that touched `file` (repo-relative); null when none has. */
  updatedAt: (file: string) => string | null;
}

export interface BuildIssue {
  file: string;
  line: number;
  rule: BuildRule;
  message: string;
}

export interface AppBuild {
  app: string;
  issues: BuildIssue[];
  bundle: HelpBundle | null;
  bundleJson: string | null;
  pointer: HelpPointer | null;
  pointerJson: string | null;
  /** `BUILD <app>: <n> articles, <n> terms, <n> shots (<n> stand-in), videos ready <n> of <n> slots, grade max <x>, <n> refusals` (spec §4.2, R-111). */
  summary: string;
  notes: string[];
}

function git(root: string, args: string[]): string {
  return execFileSync("git", args, { cwd: root, env: withoutGitLocation(), encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}

function utc(iso: string, what: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) throw new Error(`build: git gave "${iso}" for ${what}, not a time`);
  return d.toISOString();
}

/** Reads HEAD from git. Throws when `root` is not a git checkout: the bundle can't name its commit then. */
export function readGit(root: string): GitInfo {
  const commit = git(root, ["rev-parse", "HEAD"]);
  if (!/^[0-9a-f]{40}$/.test(commit)) throw new Error(`build: git rev-parse HEAD gave "${commit}"`);
  const commitTime = utc(git(root, ["log", "-1", "--format=%cI", "HEAD"]), "HEAD");
  const cache = new Map<string, string | null>();
  return {
    commit,
    commitTime,
    updatedAt: (file) => {
      if (!cache.has(file)) {
        const out = git(root, ["log", "-1", "--format=%cI", "HEAD", "--", file]);
        cache.set(file, out === "" ? null : utc(out, file));
      }
      return cache.get(file) ?? null;
    },
  };
}

type Issue = { file: string; line: number | null; path: string; rule: BuildRule; message: string };

/** `images/<app>/manifest.json` (written by the screenshot runner, P-9). Absent = no real shots yet. */
function readManifest(root: string, app: string, issues: Issue[]): { file: string; shots: Record<string, ManifestShot> } {
  const file = `images/${app}/manifest.json`;
  const abs = join(root, file);
  const shots: Record<string, ManifestShot> = {};
  if (!existsSync(abs)) return { file, shots };
  const bad = (path: string, message: string) => issues.push({ file, line: 1, path, rule: "shot", message: `${path}: ${message}` });
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(abs, "utf8"));
  } catch (err) {
    bad("(file)", `is not valid JSON: ${err instanceof Error ? err.message : String(err)}`);
    return { file, shots };
  }
  const entries = raw && typeof raw === "object" && "shots" in raw ? (raw as { shots: unknown }).shots : undefined;
  if (!entries || typeof entries !== "object" || Array.isArray(entries)) {
    bad("shots", "must be { shots: { <shot id>: { alt, shotAt, markers, desktop, phone? } } }");
    return { file, shots };
  }
  const variant = (id: string, key: string, v: unknown): HelpImageVariant | null => {
    const o = v as { file?: unknown; w?: unknown; h?: unknown } | null;
    const w = o?.w;
    const h = o?.h;
    if (!o || typeof o.file !== "string" || !/^[a-z0-9.-]+\.webp$/.test(o.file) || typeof w !== "number" || typeof h !== "number" || !Number.isInteger(w) || !Number.isInteger(h) || w <= 0 || h <= 0) {
      bad(`shots.${id}.${key}`, "must be { file: <name>.webp, w, h } with whole-number sizes");
      return null;
    }
    const picture = join(root, `images/${app}`, o.file);
    if (!existsSync(picture)) {
      bad(`shots.${id}.${key}.file`, `images/${app}/${o.file} does not exist`);
      return null;
    }
    const sha8 = createHash("sha256").update(readFileSync(picture)).digest("hex").slice(0, 8);
    return { src: `/${app}/img/${sha8}.webp`, w, h };
  };
  for (const [id, v] of Object.entries(entries as Record<string, unknown>)) {
    const e = v as { alt?: unknown; shotAt?: unknown; markers?: unknown; desktop?: unknown; phone?: unknown } | null;
    if (!SHOT_ID_PATTERN.test(id) || !e || typeof e !== "object") {
      bad(`shots.${id}`, "must be a shot id mapped to { alt, shotAt, markers, desktop, phone? }");
      continue;
    }
    if (typeof e.alt !== "string" || e.alt.trim() === "") {
      bad(`shots.${id}.alt`, "alt text is required (it comes from the shot list)");
      continue;
    }
    if (e.shotAt !== null && (typeof e.shotAt !== "string" || Number.isNaN(Date.parse(e.shotAt)))) {
      bad(`shots.${id}.shotAt`, "must be an ISO time or null");
      continue;
    }
    if (!Array.isArray(e.markers)) {
      bad(`shots.${id}.markers`, "must be a list (empty when the shot has none)");
      continue;
    }
    // The front matter's marker rules, reused (HA-45): each issue names the marker as shots.<id>.markers[<i>].
    const markers = validateMarkers(e.markers, file, `shots.${id}.markers`);
    if (!markers.ok) {
      for (const i of markers.issues) bad(i.path, i.message);
      continue;
    }
    const desktop = variant(id, "desktop", e.desktop);
    const phone = e.phone === undefined ? undefined : variant(id, "phone", e.phone);
    if (!desktop || phone === null) continue;
    shots[id] = { alt: e.alt, shotAt: e.shotAt, markers: markers.value, desktop, ...(phone ? { phone } : {}) };
  }
  return { file, shots };
}

/** Every other app's display name, from its own apps/<app>.yaml. An unreadable one is a refusal: its name can't be checked. */
function otherAppNames(root: string, app: string, issues: Issue[]): { app: string; name: string }[] {
  const out: { app: string; name: string }[] = [];
  for (const other of listApps(root)) {
    if (other === app) continue;
    const rel = `apps/${other}.yaml`;
    const abs = join(root, rel);
    let parsed: ReturnType<typeof validateAppConfig> | null = null;
    try {
      parsed = existsSync(abs) ? validateAppConfig(yamlParse(readFileSync(abs, "utf8")), rel) : null;
    } catch {
      parsed = null;
    }
    if (parsed?.ok) out.push({ app: other, name: parsed.value.name });
    else issues.push({ file: rel, line: 1, path: "", rule: "brand", message: `${rel} can't be read, so its app name can't be checked in ${app}'s text` });
  }
  return out;
}

/** `opts.compiler` is for tests only (HA-183's fault injection); a real build always compiles with COMPILER. */
export function buildApp(root: string, app: string, opts: { today: string; git: GitInfo; compiler?: Compiler }): AppBuild {
  const content = loadApp(root, app, opts.today);
  const pre: Issue[] = content.issues.map((i) => ({ file: i.file, line: i.line, path: "", rule: "schema", message: `${i.path ? `${i.path}: ` : ""}${i.message}` }));
  const others = otherAppNames(root, app, pre);
  const manifest = readManifest(root, app, pre);

  let result: BuildResult | null = null;
  if (content.library && pre.length === 0) {
    result = buildBundle({
      library: content.library,
      articles: content.library.articles.map((a) => ({
        file: a.file,
        slug: a.slug,
        body: content.bodies[a.slug] ?? "",
        bodyLine: content.bodyLines[a.slug] ?? 1,
        updatedAt: opts.git.updatedAt(a.file),
      })),
      otherApps: others,
      manifest: manifest.shots,
      manifestFile: manifest.file,
      videos: content.videos,
      commit: opts.git.commit,
      commitTime: opts.git.commitTime,
    }, opts.compiler ?? COMPILER);
  } else if (!content.library && pre.length === 0) {
    pre.push({ file: `apps/${app}.yaml`, line: 1, path: "", rule: "schema", message: "the app's files could not be read" });
  }

  const issues: BuildIssue[] = [...pre, ...(result?.issues ?? [])].map((i) => ({
    file: i.file,
    line: i.line ?? lineFor(root, i),
    rule: i.rule,
    message: i.message,
  }));
  const s = result?.stats ?? { articles: 0, terms: 0, shots: 0, standIns: 0, gradeMax: 0, videoSlots: 0, videosReady: 0 };
  const ok = issues.length === 0 && result?.bundleJson != null;
  return {
    app,
    issues,
    bundle: ok ? (result?.bundle ?? null) : null,
    bundleJson: ok ? (result?.bundleJson ?? null) : null,
    pointer: ok ? (result?.pointer ?? null) : null,
    pointerJson: ok ? (result?.pointerJson ?? null) : null,
    summary: `BUILD ${app}: ${s.articles} articles, ${s.terms} terms, ${s.shots} shots (${s.standIns} stand-in), videos ready ${s.videosReady} of ${s.videoSlots} slots, grade max ${s.gradeMax.toFixed(1)}, ${issues.length} refusals`,
    notes: result?.notes ?? [],
  };
}

/** Writes `<out>/<app>/bundle.json` then `<out>/<app>/current.json`. Refuses a build that has refusals. */
export function writeBuild(out: string, b: AppBuild): void {
  if (!b.bundleJson || !b.pointerJson) throw new Error(`build: ${b.app} has ${b.issues.length} refusals; nothing to write`);
  const dir = join(out, b.app);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "bundle.json"), b.bundleJson);
  writeFileSync(join(dir, "current.json"), b.pointerJson);
}

function main(argv: string[]): number {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const arg = (name: string): string | undefined => {
    const i = argv.indexOf(name);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const all = argv.includes("--all");
  const one = arg("--app");
  const out = resolve(root, arg("--out") ?? "dist");
  if (all === argv.includes("--app") || (argv.includes("--app") && !one)) {
    console.error("build: pass exactly one of --app <slug> or --all");
    return 2;
  }
  const apps = all ? listApps(root) : [one ?? ""];
  if (apps.length === 0) {
    console.error("build: no apps found under apps/ or articles/");
    return 1;
  }
  const gitInfo = readGit(root);
  let failed = false;
  for (const app of apps) {
    const b = buildApp(root, app, { today: todayUtc(), git: gitInfo });
    for (const i of b.issues) console.error(`${i.file}:${i.line}  ${i.rule}  ${i.message}`);
    for (const n of b.notes) console.log(n);
    if (b.issues.length === 0) {
      writeBuild(out, b);
      const bytes = Buffer.byteLength(b.bundleJson ?? "", "utf8");
      console.log(`${b.summary} → ${join(out, app)}/ (bundle ${bytes} bytes, sha256 ${b.pointer?.bundleSha256.slice(0, 12) ?? "?"})`);
    } else {
      console.log(b.summary);
      failed = true;
    }
    // The screenshot runner's last list (spec §4.6): a report for the auditor, never a refusal.
    for (const line of needsALookLines(root, app)) console.log(line);
  }
  return failed ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    process.exit(main(process.argv.slice(2)));
  } catch (err) {
    console.error(`build: ${err instanceof Error ? (err.stack ?? err.message) : String(err)}`);
    process.exit(1);
  }
}
