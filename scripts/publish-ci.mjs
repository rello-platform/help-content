#!/usr/bin/env node
/**
 * `npm run publish:ci`: the Workers Builds deploy command (platform spec §4.3 as amended by R-30, P-3; R-3). Every
 * push to main runs it inside Workers Builds, so a merged article goes live, or the run is red on that commit.
 * Nobody runs it by hand.
 *
 *   0. Only main publishes: WORKERS_CI_BRANCH set and not "main" → exit 1 before anything. Then history: Workers
 *      Builds may clone shallow, and then `git log -1 -- <file>` gives HEAD's time for every file, so a shallow clone
 *      is deepened first (origin, then the public URL in package.json); if it can't be, the run fails before the build.
 *   1. `npm run build -- --all --out <temp>`. A refusal exits 1 and nothing is uploaded. The output is checked before
 *      any upload: each pointer passes worker/pointer.mjs (the Worker's own validator) and names HEAD, its sha256
 *      matches the bundle, and every picture the bundle names is on disk.
 *   2. Per app, each written only if absent: the pictures and video files (R-111), at most FILES_AT_A_TIME at once (R-204);
 *      when EVERY one is there, `<app>/v/<commit>/bundle.json`, then ONE immutable pointer record at `<app>/pointers/<newest-first key>.json` (R-30). Nothing is ever overwritten and nothing is
 *      read, compared and rewritten: which commit is current is decided by the Worker at read time (newest valid
 *      record), so two runs in any interleaving end serving the newer commit. A key that already holds different
 *      bytes fails the app; an R2 read that fails (anything but wrangler's missing-key answer) is UNKNOWN and fails it.
 *   3. `wrangler deploy --var WORKER_COMMIT:<sha> --var HELP_APPS:<apps>` (the Worker shows both on /health).
 *   4. Wait ONCE, READ_WAIT_MS (past the Worker's in-isolate pointer cache, POINTER_CACHE_MS), then per app read what
 *      readers now get with an ordinary GET <base>/<app>/current.json: no header skips the Worker's cache (HA-102,
 *      R-35), and there is no retry loop. base = $HELP_CONTENT_BASE_URL or the workers.dev URL wrangler deploy
 *      printed. One line per app:
 *      `PUBLISHED <app> <commit> (<n> articles)` when it serves this commit, `POINTER: newer <sha> is live` when it
 *      serves a newer record, `FAILED <app>: …` when it serves an older one or can't be read (UNKNOWN is red).
 *
 * One app failing doesn't hold back another; the run still exits 1. Every R2 write is
 * `wrangler r2 object put <bucket>/<key> --remote` with the §4.3 Cache-Control (worker/paths.mjs, shared with the
 * Worker). Every R2 read is `wrangler r2 object get … --remote --pipe`.
 */
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { withoutGitLocation } from "./git-env.mjs";
import { APP_KEY, BUCKET, CACHE, CONTENT_TYPE, POINTER_CACHE_MS, SHA8, VIDEO_EXTS, bundleKey, imageKey, parseRecordKey, recordKey, videoKey } from "../worker/paths.mjs";
import { validatePointer } from "../worker/pointer.mjs";

/** What wrangler 4.168.0 prints when R2 answers 404 (wrangler-dist/cli.js, r2 object get). Any other failure is UNKNOWN. */
export const MISSING_KEY = "The specified key does not exist.";

/**
 * R-204: how many pictures and video files of one app are asked for (and, where R2 has none, written) at the same time.
 * Workers Builds stops a run after 20 minutes, and one after another the files alone came close to that.
 */
export const FILES_AT_A_TIME = 6;

const WRANGLER_TIMEOUT_MS = 120_000;
const WRANGLER_MAX_BYTES = 64 * 1024 * 1024;
/** How long a wrangler that was stopped may take to let go of its pipes. */
const LET_GO_MS = 2_000;
const BUILD_TIMEOUT_MS = 600_000;
const READ_TIMEOUT_MS = 15_000;
/** Step 4 waits this long once, so an isolate that cached the previous answer has let it go (HA-102, R-35: 11 s). */
export const READ_WAIT_MS = POINTER_CACHE_MS + 1_000;

class Refusal extends Error {}
/** One app that isn't published: the first failure is the reason, `others` are the files that failed beside it (HA-2383). */
class AppFailure extends Error {
  /** @param {string[]} reasons */
  constructor(reasons) {
    super(reasons[0]);
    this.others = reasons.slice(1);
  }
}
const reason = (/** @type {unknown} */ err) => (err instanceof Error ? err.message : String(err));

/**
 * @typedef {{ cmd: string, args: string[] }} Command
 * @typedef {{ root: string, wrangler?: Command, build?: Command, env?: Record<string, string>,
 *   log?: (line: string) => void, stdio?: "inherit" | "pipe",
 *   fetch?: (url: string, init?: RequestInit) => Promise<Response>, wait?: (ms: number) => Promise<void> }} Options
 * @typedef {{ root: string, log: (l: string) => void, env: Record<string, string | undefined>, wrangler: Command,
 *   build: Command, stdio: "inherit" | "pipe", work: string,
 *   fetch: (url: string, init?: RequestInit) => Promise<Response>, wait: (ms: number) => Promise<void> }} Ctx
 */

/** @param {Options} opts @returns {Promise<number>} the exit code */
export async function publishCi(opts) {
  const root = resolve(opts.root);
  const log = opts.log ?? ((line) => console.log(line));
  const env = { ...process.env, WRANGLER_SEND_METRICS: "false", GIT_TERMINAL_PROMPT: "0", ...opts.env };
  const work = mkdtempSync(join(tmpdir(), "help-publish-"));
  try {
    return await publish({
      root,
      log,
      env,
      wrangler: opts.wrangler ?? { cmd: join(root, "node_modules", ".bin", "wrangler"), args: [] },
      build: opts.build ?? { cmd: "npm", args: ["run", "build", "--"] },
      stdio: opts.stdio ?? "inherit",
      work,
      fetch: opts.fetch ?? ((url, init) => fetch(url, init)),
      wait: opts.wait ?? ((ms) => new Promise((done) => setTimeout(done, ms))),
    });
  } catch (err) {
    log(`FAILED publish: ${err instanceof Refusal ? err.message : err instanceof Error ? (err.stack ?? err.message) : String(err)}`);
    return 1;
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

/** @param {Ctx} ctx */
async function publish(ctx) {
  const { root, log } = ctx;

  // 0. Only main publishes (R-30), then full history so per-file dates are the files' own.
  const branch = ctx.env.WORKERS_CI_BRANCH;
  if (branch !== undefined && branch !== "main") {
    throw new Refusal(`WORKERS_CI_BRANCH is "${branch}", not main: only main publishes; nothing was built or uploaded`);
  }
  ensureHistory(ctx);
  const head = git(root, ["rev-parse", "HEAD"]);

  // 1. Build into a fresh folder, then check what it wrote before anything is uploaded.
  const out = join(ctx.work, "out");
  const b = spawnSync(ctx.build.cmd, [...ctx.build.args, "--all", "--out", out], {
    cwd: root,
    env: ctx.env,
    stdio: ctx.stdio === "inherit" ? "inherit" : ["ignore", "pipe", "pipe"],
    timeout: BUILD_TIMEOUT_MS,
  });
  if (b.status !== 0) {
    if (ctx.stdio === "pipe") for (const l of `${b.stdout ?? ""}${b.stderr ?? ""}`.split("\n").filter(Boolean)) log(l);
    throw new Refusal(`the build refused or failed (exit ${b.status ?? b.signal ?? b.error?.message}); nothing was uploaded`);
  }
  const apps = readBuild(root, out, head);

  // 2. Per app: pictures, bundle, then its one pointer record. Each written only when absent.
  /** @type {Map<string, { why: string, others: string[] }>} app → its FAILED reason, and what else failed */
  const failures = new Map();
  for (const a of apps) {
    try {
      await writeApp(ctx, a);
    } catch (err) {
      failures.set(a.app, { why: reason(err), others: err instanceof AppFailure ? err.others : [] });
    }
  }

  // 3. The Worker.
  const d = await wranglerAsync(ctx, ["deploy", "--var", `WORKER_COMMIT:${head}`, "--var", `HELP_APPS:${apps.map((a) => a.app).join(",")}`]);
  const deployed = d.why === null;

  // 4. What readers now get, one line per app.
  const base = (ctx.env.HELP_CONTENT_BASE_URL ?? "").replace(/\/+$/, "") || workersDevUrl(d.stdout.toString("utf8"));
  let failed = !deployed;
  // HA-102 (R-35): one wait, then one ordinary read per app. Never a header that skips the Worker's cache, never a retry.
  if (base !== "" && apps.some((a) => !failures.has(a.app))) {
    log(`WAIT ${READ_WAIT_MS} ms (past the Worker's ${POINTER_CACHE_MS} ms pointer cache), then one read per app`);
    await ctx.wait(READ_WAIT_MS);
  }
  for (const a of apps) {
    const failure = failures.get(a.app);
    if (failure !== undefined) {
      failed = true;
      log(`FAILED ${a.app}: ${failure.why}`);
      for (const other of failure.others) log(`FAILED ${a.app}, too: ${other}`);
      continue;
    }
    const line = await servedLine(ctx, base, a);
    if (line.startsWith("FAILED")) failed = true;
    log(line);
  }
  if (!deployed) log(`FAILED deploy: wrangler deploy exited ${d.why}${category(d.stderr)}`);
  return failed ? 1 : 0;
}

/** The first https://…workers.dev URL `wrangler deploy` printed under "Deployed <name> triggers"; "" when none. */
function workersDevUrl(/** @type {string} */ stdout) {
  const m = /https:\/\/[a-z0-9.-]+\.workers\.dev\b/i.exec(stdout);
  return m ? m[0] : "";
}

/**
 * GETs <base>/<app>/current.json exactly as a reader does (after step 4's one wait) and says what is live.
 * @param {Ctx} ctx @param {string} base @param {{ app: string, commit: string, key: string, pointer: { articleCount: number } }} a
 */
async function servedLine(ctx, base, a) {
  const unknown = (/** @type {string} */ why) => `FAILED ${a.app}: UNKNOWN what is live: ${why} (this commit's record ${a.key} is written)`;
  if (base === "") return unknown("no HELP_CONTENT_BASE_URL and wrangler deploy printed no workers.dev URL");
  let res;
  try {
    res = await ctx.fetch(`${base}/${a.app}/current.json`, { signal: AbortSignal.timeout(READ_TIMEOUT_MS) });
  } catch (err) {
    return unknown(`GET ${base}/${a.app}/current.json: ${err instanceof Error ? err.message : String(err)}`);
  }
  const text = await res.text().catch(() => "");
  if (res.status !== 200) return unknown(`GET ${base}/${a.app}/current.json answered ${res.status}`);
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    return unknown("current.json is not JSON");
  }
  const v = validatePointer(parsed, a.app);
  if (!v.ok) return unknown(`current.json is not a valid pointer: ${v.reason}`);
  if (v.pointer.commit === a.commit) return `PUBLISHED ${a.app} ${a.commit} (${a.pointer.articleCount} articles)`;
  // Record keys sort newest first, so the served record is newer exactly when its key sorts before ours.
  const servedKey = recordKey(a.app, v.pointer.commitTime, v.pointer.commit);
  if (servedKey < a.key) return `POINTER: newer ${v.pointer.commit} is live`;
  return `FAILED ${a.app}: the Worker serves the older ${v.pointer.commit} over this commit's record ${a.key}`;
}

/** @param {{ root: string, env: Record<string, string | undefined>, log: (l: string) => void }} ctx */
function ensureHistory(ctx) {
  const { root } = ctx;
  if (git(root, ["rev-parse", "--is-shallow-repository"]) !== "true") return;
  /** @type {string[]} */
  const sources = ["origin"];
  try {
    const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
    const url = typeof pkg.repository === "string" ? pkg.repository : pkg.repository?.url;
    if (typeof url === "string" && url !== "") sources.push(url.replace(/^git\+/, ""));
  } catch {
    // No package.json, or not JSON: origin is the only source to try.
  }
  /** @type {string[]} */
  const tried = [];
  for (const src of sources) {
    const r = spawnSync("git", ["fetch", "--unshallow", "--quiet", src], { cwd: root, env: withoutGitLocation(ctx.env), encoding: "utf8", timeout: WRANGLER_TIMEOUT_MS });
    if (r.status === 0 && git(root, ["rev-parse", "--is-shallow-repository"]) === "false") {
      ctx.log(`HISTORY: shallow clone deepened from ${src === "origin" ? "origin" : "the package.json repository"}`);
      return;
    }
    tried.push(`${src === "origin" ? "origin" : "package.json repository"} (exit ${r.status ?? r.signal}${tail(r.stderr)})`);
  }
  throw new Refusal(`shallow clone: per-file updatedAt would all read as HEAD, and the history could not be fetched: ${tried.join("; ")}; nothing was built or uploaded`);
}

/**
 * Reads and checks every app the build wrote. Throws (nothing uploaded) unless each pointer passes the shared
 * validator, names this HEAD, matches its bundle's sha256, and every picture the bundle names is on disk.
 * @param {string} root @param {string} out @param {string} head
 */
function readBuild(root, out, head) {
  if (!existsSync(out)) throw new Refusal("the build wrote nothing; nothing was uploaded");
  const names = readdirSync(out).filter((n) => statSync(join(out, n)).isDirectory()).sort();
  if (names.length === 0) throw new Refusal("the build wrote no app; nothing was uploaded");
  return names.map((app) => {
    const bad = (/** @type {string} */ why) => new Refusal(`${app}: ${why}; nothing was uploaded`);
    if (!APP_KEY.test(app)) throw bad("not an app key");
    const bundleFile = join(out, app, "bundle.json");
    const pointerFile = join(out, app, "current.json");
    if (!existsSync(bundleFile) || !existsSync(pointerFile)) throw bad("the build did not write bundle.json and current.json");
    const bundleBytes = readFileSync(bundleFile);
    let parsed;
    try {
      parsed = JSON.parse(readFileSync(pointerFile, "utf8"));
    } catch {
      throw bad("current.json is not JSON");
    }
    const v = validatePointer(parsed, app);
    if (!v.ok) throw bad(`current.json is not a valid pointer: ${v.reason}`);
    const pointer = v.pointer;
    if (pointer.commit !== head) throw bad(`current.json names ${pointer.commit}, HEAD is ${head}`);
    const sha = createHash("sha256").update(bundleBytes).digest("hex");
    if (sha !== pointer.bundleSha256) throw bad(`bundle.json sha256 ${sha} ≠ the pointer's ${pointer.bundleSha256}`);
    /** @type {{ images?: Record<string, { desktop?: { src?: unknown } | null, phone?: { src?: unknown } | null }>, articles?: unknown }} */
    const bundle = JSON.parse(bundleBytes.toString("utf8"));
    const onDisk = picturesOnDisk(root, app);
    /** @type {Map<string, string>} */
    const pictures = new Map();
    for (const [id, img] of Object.entries(bundle.images ?? {})) {
      for (const variant of [img?.desktop, img?.phone]) {
        if (variant === undefined || variant === null || variant.src === null || variant.src === undefined) continue;
        const m = typeof variant.src === "string" ? new RegExp(`^/${app}/img/([0-9a-f]{8})\\.webp$`).exec(variant.src) : null;
        if (!m?.[1] || !SHA8.test(m[1])) throw bad(`image ${id} has src ${String(variant.src)}`);
        const file = onDisk.get(m[1]);
        if (!file) throw bad(`image ${id} names ${variant.src}, which no file under images/${app}/ hashes to`);
        pictures.set(m[1], file);
      }
    }
    // R-111, R-208: every video file a ready video names (src, captions, poster; its phone's src and poster) is on disk under videos/<app>/.
    const videoFiles = filesOnDisk(root, `videos/${app}`, VIDEO_EXTS);
    /** @type {Map<string, { file: string, ext: "mp4" | "vtt" | "webp" }>} sha8.ext → file */
    const videos = new Map();
    /** @type {{ slug?: unknown, video?: { status?: unknown, src?: unknown, captions?: unknown, poster?: unknown, phone?: { src?: unknown, poster?: unknown } | null } | null }[]} */
    const articles = Array.isArray(bundle.articles) ? bundle.articles : [];
    for (const article of articles) {
      const v = article?.video;
      if (!v || v.status !== "ready") continue;
      /** @type {[string, unknown][]} */
      const named = [["src", v.src], ["captions", v.captions]];
      if (v.poster !== undefined) named.push(["poster", v.poster]);
      if (v.phone !== undefined) named.push(["phone src", v.phone?.src], ["phone poster", v.phone?.poster]);
      for (const [field, value] of named) {
        const m = typeof value === "string" ? new RegExp(`^/${app}/video/([0-9a-f]{8})\\.(mp4|vtt|webp)$`).exec(value) : null;
        if (!m?.[1] || !m[2]) throw bad(`article ${String(article.slug)} has video ${field} ${String(value)}`);
        const file = videoFiles.get(`${m[1]}.${m[2]}`);
        if (!file) throw bad(`article ${String(article.slug)} names ${String(value)}, which no file under videos/${app}/ hashes to`);
        videos.set(`${m[1]}.${m[2]}`, { file, ext: /** @type {"mp4" | "vtt" | "webp"} */ (m[2]) });
      }
    }
    // The record's own bytes are the build's current.json, byte for byte (what the Worker serves).
    return { app, commit: head, pointer, pointerFile, bundleFile, pictures, videos, key: recordKey(app, pointer.commitTime, head) };
  });
}

/** sha256-8 → file, for every .webp under images/<app>/ (the same hash scripts/build.ts readManifest uses). */
function picturesOnDisk(/** @type {string} */ root, /** @type {string} */ app) {
  const dir = join(root, "images", app);
  /** @type {Map<string, string>} */
  const map = new Map();
  if (!existsSync(dir)) return map;
  for (const f of readdirSync(dir)) {
    if (!f.endsWith(".webp")) continue;
    map.set(createHash("sha256").update(readFileSync(join(dir, f))).digest("hex").slice(0, 8), join(dir, f));
  }
  return map;
}

/** R-111: `<sha8>.<ext>` → file, for every file with one of `exts` under `dir` (the same hash scripts/video-files.ts uses). */
function filesOnDisk(/** @type {string} */ root, /** @type {string} */ dir, /** @type {readonly string[]} */ exts) {
  const abs = join(root, dir);
  /** @type {Map<string, string>} */
  const map = new Map();
  if (!existsSync(abs)) return map;
  for (const f of readdirSync(abs)) {
    const ext = f.split(".").pop() ?? "";
    if (!exts.includes(ext)) continue;
    map.set(`${createHash("sha256").update(readFileSync(join(abs, f))).digest("hex").slice(0, 8)}.${ext}`, join(abs, f));
  }
  return map;
}

/**
 * Writes one app: its pictures and video files, several at a time (R-204); once every one of them is there, the bundle; then
 * the pointer record. Each only when absent. Throws on a failed read or write, or a key that already holds different bytes, and
 * then nothing after it is written. Never overwrites.
 * @param {Ctx} ctx
 * @param {{ app: string, commit: string, key: string, pointerFile: string, bundleFile: string, pictures: Map<string, string>,
 *   videos: Map<string, { file: string, ext: "mp4" | "vtt" | "webp" }> }} a
 */
async function writeApp(ctx, a) {
  const errors = await eachAtMost(FILES_AT_A_TIME, [
    ...[...a.pictures.entries()].sort().map(([sha8, file]) => () => putIfAbsent(ctx, imageKey(a.app, sha8), file, CONTENT_TYPE.webp, CACHE.image)),
    ...[...a.videos.entries()].sort().map(([name, v]) => () => putIfAbsent(ctx, videoKey(a.app, name.split(".")[0] ?? "", v.ext), v.file, CONTENT_TYPE[v.ext], CACHE.video)),
  ]);
  if (errors.length > 0) throw new AppFailure(errors.map(reason));
  await putIfAbsent(ctx, bundleKey(a.app, a.commit), a.bundleFile, CONTENT_TYPE.json, CACHE.bundle);
  // Last: the record that makes this commit servable. Its key sorts newest first (worker/paths.mjs recordKey).
  if (parseRecordKey(a.key)?.commit !== a.commit) throw new Error(`record key ${a.key} does not name ${a.commit}`);
  await putIfAbsent(ctx, a.key, a.pointerFile, CONTENT_TYPE.json, CACHE.record);
}

/**
 * Does every job, at most `limit` at a time, in the order given. After the first failure no other job is started and the ones
 * under way are waited for. Returns every failure, the first one first; none is an empty list.
 * @param {number} limit @param {(() => Promise<void>)[]} jobs @returns {Promise<unknown[]>}
 */
export async function eachAtMost(limit, jobs) {
  let next = 0;
  /** @type {unknown[]} */
  const errors = [];
  const lane = async () => {
    while (next < jobs.length && errors.length === 0) {
      try {
        await jobs[next++]?.();
      } catch (err) {
        errors.push(err);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, jobs.length) }, lane));
  return errors;
}

/**
 * Puts `file` at `key` unless R2 already has it. Already there with the same bytes (a re-run of this commit) → done.
 * Already there with different bytes → throws: nothing is ever overwritten. Unreadable → throws (UNKNOWN).
 * @param {Ctx} ctx @param {string} key @param {string} file @param {string} contentType @param {string} cacheControl
 */
async function putIfAbsent(ctx, key, file, contentType, cacheControl) {
  const live = await r2Get(ctx, key);
  if (live.state === "unknown") throw new Error(`UNKNOWN ${live.reason}; nothing more is started for this app`);
  if (live.state === "ok") {
    if (Buffer.compare(live.bytes, readFileSync(file)) === 0) return;
    throw new Error(`${key} already holds different bytes; it is never overwritten`);
  }
  const r = await wranglerAsync(ctx, ["r2", "object", "put", `${BUCKET}/${key}`, "--file", file, "--content-type", contentType, "--cache-control", cacheControl, "--remote"]);
  if (r.why !== null) throw new Error(`writing ${key}: wrangler exited ${r.why}${category(r.stderr)}`);
}

/**
 * @param {Ctx} ctx @param {string} key
 * @returns {Promise<{ state: "ok", bytes: Buffer } | { state: "absent" } | { state: "unknown", reason: string }>}
 */
async function r2Get(ctx, key) {
  const r = await wranglerAsync(ctx, ["r2", "object", "get", `${BUCKET}/${key}`, "--remote", "--pipe"]);
  if (r.why === null) return { state: "ok", bytes: r.stdout };
  if (r.why === "1" && r.stderr.toString("utf8").includes(MISSING_KEY)) return { state: "absent" };
  return { state: "unknown", reason: `reading ${key}: wrangler exited ${r.why}${category(r.stderr)}` };
}

/**
 * Runs wrangler in the repo root (where wrangler.jsonc is) without holding up other files. Never rejects: `why` is null when it
 * exited 0, and otherwise the exit code, the signal, or what went wrong (it didn't start, ran too long, or answered too much).
 *
 * HA-2381: node_modules/.bin/wrangler starts the real CLI as another process, which holds the same pipes. So it gets a process
 * group of its own, and stopping it stops the whole group. Something that got away even so can't hold up the run: the pipes are
 * closed on this side after LET_GO_MS.
 * @param {{ root: string, env: Record<string, string | undefined>, wrangler: Command }} ctx @param {string[]} args
 * @param {{ timeoutMs?: number, maxBytes?: number }} [limits] @returns {Promise<{ why: string | null, stdout: Buffer, stderr: Buffer }>}
 */
export function wranglerAsync(ctx, args, { timeoutMs = WRANGLER_TIMEOUT_MS, maxBytes = WRANGLER_MAX_BYTES } = {}) {
  return new Promise((done) => {
    const child = spawn(ctx.wrangler.cmd, [...ctx.wrangler.args, ...args], { cwd: ctx.root, env: ctx.env, stdio: ["ignore", "pipe", "pipe"], detached: true });
    /** @type {Buffer[]} */
    const out = [];
    /** @type {Buffer[]} */
    const err = [];
    let bytes = 0;
    /** @type {string | null} */
    let stopped = null;
    let over = false;
    /** @type {NodeJS.Timeout | undefined} */
    let lettingGo;
    const end = (/** @type {string | null} */ why) => {
      if (over) return;
      over = true;
      clearTimeout(timer);
      clearTimeout(lettingGo);
      child.stdout.destroy();
      child.stderr.destroy();
      done({ why, stdout: Buffer.concat(out), stderr: Buffer.concat(err) });
    };
    const stop = (/** @type {string} */ why) => {
      if (stopped !== null) return;
      stopped = why;
      try {
        if (child.pid !== undefined) process.kill(-child.pid, "SIGKILL");
      } catch {
        // The group is gone already and "close" is on its way, or it can't be stopped and LET_GO_MS ends the wait.
      }
      lettingGo = setTimeout(() => end(why), LET_GO_MS);
    };
    const timer = setTimeout(() => stop(`after ${timeoutMs} ms without an answer`), timeoutMs);
    const keep = (/** @type {Buffer[]} */ into) => (/** @type {Buffer} */ chunk) => {
      bytes += chunk.length;
      if (bytes > maxBytes) stop(`with more than ${maxBytes} bytes`);
      else into.push(chunk);
    };
    child.stdout.on("data", keep(out));
    child.stderr.on("data", keep(err));
    child.on("error", (e) => end(e.message));
    child.on("close", (code, signal) => end(stopped ?? (code === 0 ? null : String(code ?? signal))));
  });
}

/**
 * Why wrangler failed, in words of our own (HA-2383): what it prints can hold anything, so none of it goes into the log. Cloudflare's
 * status or error code says enough to know what to do.
 */
function category(/** @type {Buffer} */ stderr) {
  const text = stderr.toString("utf8");
  const status = / - (\d{3}): /.exec(text)?.[1];
  const code = /\[code: (\d{1,6})\]/.exec(text)?.[1];
  const meaning = status === "429" ? ": too many requests" : status === "401" || status === "403" ? ": not allowed" : status?.startsWith("5") ? ": a fault at Cloudflare" : "";
  if (status) return ` (answer ${status}${meaning})`;
  if (code) return ` (Cloudflare's error ${code})`;
  // The last two are wrangler's own words for a host name it can't resolve and for a request that timed out (HA-2410).
  if (/fetch failed|ECONN|ENOTFOUND|ETIMEDOUT|EAI_AGAIN|Unable to resolve Cloudflare's API hostname|The request to Cloudflare's API timed out/.test(text)) return " (no connection)";
  return " (no reason that is known here)";
}

/** @param {string} cwd @param {string[]} args */
function git(cwd, args) {
  const r = spawnSync("git", args, { cwd, env: withoutGitLocation(), encoding: "utf8" });
  if (r.status !== 0) throw new Refusal(`git ${args.join(" ")} exited ${r.status ?? r.signal}${tail(r.stderr)}`);
  return r.stdout.trim();
}

/** git's last non-empty stderr line, for a one-line reason, without a name or password in an address. */
function tail(/** @type {string | null | undefined} */ s) {
  const last = (s ?? "").replace(/:\/\/[^/\s]*@/g, "://").split("\n").map((l) => l.trim()).filter(Boolean).pop();
  return last ? `: ${last}` : "";
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  publishCi({ root: resolve(dirname(fileURLToPath(import.meta.url)), "..") }).then(
    (code) => process.exit(code),
    (err) => {
      console.error(`FAILED publish: ${err instanceof Error ? (err.stack ?? err.message) : String(err)}`);
      process.exit(1);
    },
  );
}
