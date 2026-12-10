#!/usr/bin/env node
/**
 * `npm run publish:ci`: the Workers Builds deploy command (platform spec §4.3, P-3; R-3). Every push to main runs it
 * inside Workers Builds, so a merged article goes live, or the run is red on that commit. Nobody runs it by hand.
 *
 *   0. History. Workers Builds may clone shallow, and then `git log -1 -- <file>` gives HEAD's time for every file,
 *      so every article's `updatedAt` would read as this commit. A shallow clone is deepened first (origin, then the
 *      public URL in package.json); if it can't be, the run fails here, before the build, with nothing uploaded.
 *   1. `npm run build -- --all --out <temp>`. A refusal exits 1 and nothing is uploaded. The output is checked
 *      (pointer names this HEAD, sha256 matches the bundle, every picture it names is on disk) before any upload.
 *   2. Per app: the pictures missing from `<app>/img/index.json`, then the index, then `<app>/v/<commit>/bundle.json`.
 *   3. The pointer guard: read the live `<app>/current.json` and write ours only when our commitTime ≥ the live one;
 *      otherwise print `POINTER: kept <sha> (newer)`. Unknown is not absent: only wrangler's missing-key answer counts
 *      as "no pointer yet"; any other failure, or a live pointer that isn't a valid pointer, is UNKNOWN, and the app
 *      fails with its pointer left alone. After writing, the pointer is read back: ours or newer is fine; an older
 *      one means a racing build wrote over ours, and the app fails red.
 *   4. `wrangler deploy --var WORKER_COMMIT:<commit> --var HELP_APPS:<apps>` (the Worker shows both on /health).
 *   5. One line per app: `PUBLISHED <app> <commit> (<n> articles)`, `POINTER: kept <sha> (newer)` or `FAILED <app>: …`.
 *
 * One app failing doesn't hold back another; the run still exits 1. Every R2 write is
 * `wrangler r2 object put <bucket>/<key> --remote` with the §4.3 Cache-Control (worker/paths.mjs, shared with the
 * Worker). Every R2 read is `wrangler r2 object get … --remote --pipe`.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { APP_KEY, BUCKET, CACHE, COMMIT, CONTENT_TYPE, SHA8, bundleKey, imageIndexKey, imageKey, pointerKey } from "../worker/paths.mjs";

/** What wrangler 4.168.0 prints when R2 answers 404 (wrangler-dist/cli.js, r2 object get). Any other failure is UNKNOWN. */
export const MISSING_KEY = "The specified key does not exist.";

const WRANGLER_TIMEOUT_MS = 120_000;
const BUILD_TIMEOUT_MS = 600_000;

class Refusal extends Error {}

/**
 * @typedef {{ cmd: string, args: string[] }} Command
 * @typedef {{ root: string, wrangler?: Command, build?: Command, env?: Record<string, string>,
 *   log?: (line: string) => void, stdio?: "inherit" | "pipe" }} Options
 */

/** @param {Options} opts @returns {number} the exit code */
export function publishCi(opts) {
  const root = resolve(opts.root);
  const log = opts.log ?? ((line) => console.log(line));
  const env = { ...process.env, WRANGLER_SEND_METRICS: "false", GIT_TERMINAL_PROMPT: "0", ...opts.env };
  const wrangler = opts.wrangler ?? { cmd: join(root, "node_modules", ".bin", "wrangler"), args: [] };
  const build = opts.build ?? { cmd: "npm", args: ["run", "build", "--"] };
  const stdio = opts.stdio ?? "inherit";
  const work = mkdtempSync(join(tmpdir(), "help-publish-"));
  try {
    return publish({ root, log, env, wrangler, build, stdio, work });
  } catch (err) {
    log(`FAILED publish: ${err instanceof Refusal ? err.message : err instanceof Error ? (err.stack ?? err.message) : String(err)}`);
    return 1;
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

/** @param {{ root: string, log: (l: string) => void, env: Record<string, string | undefined>, wrangler: Command,
 *   build: Command, stdio: "inherit" | "pipe", work: string }} ctx */
function publish(ctx) {
  const { root, log } = ctx;

  // 0. Full history, so per-file dates are the files' own.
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

  // 2 + 3. Per app: pictures, index, bundle, then the guarded pointer.
  /** @type {string[]} */
  const lines = [];
  let failed = false;
  for (const a of apps) {
    try {
      lines.push(publishApp(ctx, a));
    } catch (err) {
      failed = true;
      lines.push(`FAILED ${a.app}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  // 4. The Worker.
  const d = wrangler(ctx, ["deploy", "--var", `WORKER_COMMIT:${head}`, "--var", `HELP_APPS:${apps.map((a) => a.app).join(",")}`]);
  if (d.status !== 0) {
    failed = true;
    lines.push(`FAILED deploy: wrangler deploy exited ${d.status ?? d.signal}${tail(d.stderr)}`);
  }

  // 5. One line per app.
  for (const l of lines) log(l);
  return failed ? 1 : 0;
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
    const r = spawnSync("git", ["fetch", "--unshallow", "--quiet", src], { cwd: root, env: ctx.env, encoding: "utf8", timeout: WRANGLER_TIMEOUT_MS });
    if (r.status === 0 && git(root, ["rev-parse", "--is-shallow-repository"]) === "false") {
      ctx.log(`HISTORY: shallow clone deepened from ${src === "origin" ? "origin" : "the package.json repository"}`);
      return;
    }
    tried.push(`${src === "origin" ? "origin" : "package.json repository"} (exit ${r.status ?? r.signal}${tail(r.stderr)})`);
  }
  throw new Refusal(`shallow clone: per-file updatedAt would all read as HEAD, and the history could not be fetched: ${tried.join("; ")}; nothing was built or uploaded`);
}

/**
 * Reads and checks every app the build wrote. Throws (nothing uploaded) unless each pointer is well-formed, names
 * this HEAD, matches its bundle's sha256, and every picture the bundle names is on disk under images/<app>/.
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
    const pointerText = readFileSync(pointerFile, "utf8");
    const pointer = parsePointer(pointerText, app);
    if (pointer === null) throw bad("current.json is not a valid pointer");
    if (pointer.commit !== head) throw bad(`current.json names ${pointer.commit}, HEAD is ${head}`);
    if (pointer.bundlePath !== `/${bundleKey(app, head)}`) throw bad(`bundlePath is ${pointer.bundlePath}`);
    const sha = createHash("sha256").update(bundleBytes).digest("hex");
    if (sha !== pointer.bundleSha256) throw bad(`bundle.json sha256 ${sha} ≠ the pointer's ${pointer.bundleSha256}`);
    /** @type {{ images?: Record<string, { desktop?: { src?: unknown }, phone?: { src?: unknown } }> }} */
    const bundle = JSON.parse(bundleBytes.toString("utf8"));
    const onDisk = picturesOnDisk(root, app);
    /** @type {Map<string, string>} */
    const pictures = new Map();
    for (const [id, img] of Object.entries(bundle.images ?? {})) {
      for (const v of [img?.desktop, img?.phone]) {
        if (v === undefined || v === null || v.src === null || v.src === undefined) continue;
        const m = typeof v.src === "string" ? new RegExp(`^/${app}/img/([0-9a-f]{8})\\.webp$`).exec(v.src) : null;
        if (!m?.[1] || !SHA8.test(m[1])) throw bad(`image ${id} has src ${String(v.src)}`);
        const file = onDisk.get(m[1]);
        if (!file) throw bad(`image ${id} names ${v.src}, which no file under images/${app}/ hashes to`);
        pictures.set(m[1], file);
      }
    }
    return { app, commit: head, pointer, pointerFile, bundleFile, pictures };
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

/**
 * @typedef {{ app: string, commit: string, commitTime: string, bundlePath: string, bundleSha256: string,
 *   articleCount: number }} Pointer
 * @param {string} text @param {string} app @returns {Pointer | null} null when it isn't a valid pointer for `app`
 */
function parsePointer(text, app) {
  let p;
  try {
    p = JSON.parse(text);
  } catch {
    return null;
  }
  if (!p || typeof p !== "object") return null;
  if (p.app !== app || typeof p.commit !== "string" || !COMMIT.test(p.commit)) return null;
  if (typeof p.commitTime !== "string" || Number.isNaN(Date.parse(p.commitTime))) return null;
  if (typeof p.bundlePath !== "string" || typeof p.bundleSha256 !== "string" || !/^[0-9a-f]{64}$/.test(p.bundleSha256)) return null;
  if (!Number.isInteger(p.articleCount) || p.articleCount < 0) return null;
  return p;
}

/**
 * @param {{ env: Record<string, string | undefined>, wrangler: Command, work: string, root: string }} ctx
 * @param {{ app: string, commit: string, pointer: Pointer, pointerFile: string, bundleFile: string, pictures: Map<string, string> }} a
 * @returns {string} the line for this app
 */
function publishApp(ctx, a) {
  // 2a. Pictures the index doesn't list, then the index. An unreadable index is UNKNOWN: fail, write nothing.
  if (a.pictures.size > 0) {
    const idx = r2Get(ctx, imageIndexKey(a.app));
    if (idx.state === "unknown") throw new Error(`UNKNOWN image index: ${idx.reason}; nothing written for this app`);
    /** @type {string[]} */
    let have = [];
    if (idx.state === "ok") {
      let parsed;
      try {
        parsed = JSON.parse(idx.text);
      } catch {
        parsed = null;
      }
      if (!parsed || !Array.isArray(parsed.images) || !parsed.images.every((/** @type {unknown} */ s) => typeof s === "string" && SHA8.test(s))) {
        throw new Error(`UNKNOWN image index: ${imageIndexKey(a.app)} is not { images: [<sha8>…] }; nothing written for this app`);
      }
      have = parsed.images;
    }
    const missing = [...a.pictures.keys()].filter((s) => !have.includes(s)).sort();
    for (const s of missing) r2Put(ctx, imageKey(a.app, s), a.pictures.get(s) ?? "", CONTENT_TYPE.webp, CACHE.image);
    if (missing.length > 0) {
      const file = join(ctx.work, `${a.app}-index.json`);
      writeFileSync(file, `${JSON.stringify({ schemaVersion: 1, images: [...new Set([...have, ...missing])].sort() })}\n`);
      r2Put(ctx, imageIndexKey(a.app), file, CONTENT_TYPE.json, CACHE.imageIndex);
    }
  }

  // 2b. The bundle (immutable per commit; a re-run of the same commit writes the same bytes).
  r2Put(ctx, bundleKey(a.app, a.commit), a.bundleFile, CONTENT_TYPE.json, CACHE.bundle);

  // 3. The pointer guard, read just before the write.
  const live = r2Get(ctx, pointerKey(a.app));
  if (live.state === "unknown") throw new Error(`UNKNOWN live pointer: ${live.reason}; pointer left alone`);
  if (live.state === "ok") {
    const lp = parsePointer(live.text, a.app);
    if (lp === null) throw new Error(`UNKNOWN live pointer: ${pointerKey(a.app)} is not a valid pointer; pointer left alone`);
    if (!(Date.parse(a.pointer.commitTime) >= Date.parse(lp.commitTime))) return `POINTER: kept ${lp.commit} (newer)`;
  }
  r2Put(ctx, pointerKey(a.app), a.pointerFile, CONTENT_TYPE.json, CACHE.pointer);

  // Read back: a build racing ours may have written between our read and our write.
  const back = r2Get(ctx, pointerKey(a.app));
  const bp = back.state === "ok" ? parsePointer(back.text, a.app) : null;
  if (bp === null) throw new Error(`UNKNOWN after write: ${back.state === "unknown" ? back.reason : "the pointer read back is not valid"}`);
  if (bp.commit === a.commit) return `PUBLISHED ${a.app} ${a.commit} (${a.pointer.articleCount} articles)`;
  if (Date.parse(bp.commitTime) >= Date.parse(a.pointer.commitTime)) return `POINTER: kept ${bp.commit} (newer)`;
  throw new Error(`a racing build left the older pointer ${bp.commit} over ours (${a.commit}); re-run this build`);
}

/**
 * @param {{ root: string, env: Record<string, string | undefined>, wrangler: Command }} ctx @param {string} key
 * @returns {{ state: "ok", text: string } | { state: "absent" } | { state: "unknown", reason: string }}
 */
function r2Get(ctx, key) {
  const r = wrangler(ctx, ["r2", "object", "get", `${BUCKET}/${key}`, "--remote", "--pipe"]);
  if (r.status === 0) return { state: "ok", text: r.stdout ?? "" };
  if (r.status === 1 && (r.stderr ?? "").includes(MISSING_KEY)) return { state: "absent" };
  return { state: "unknown", reason: `reading ${key}: wrangler exited ${r.status ?? r.signal ?? r.error?.message}${tail(r.stderr)}` };
}

/** @param {{ root: string, env: Record<string, string | undefined>, wrangler: Command }} ctx */
function r2Put(ctx, /** @type {string} */ key, /** @type {string} */ file, /** @type {string} */ contentType, /** @type {string} */ cacheControl) {
  const r = wrangler(ctx, ["r2", "object", "put", `${BUCKET}/${key}`, "--file", file, "--content-type", contentType, "--cache-control", cacheControl, "--remote"]);
  if (r.status !== 0) throw new Error(`writing ${key}: wrangler exited ${r.status ?? r.signal ?? r.error?.message}${tail(r.stderr)}`);
}

/** Runs wrangler in the repo root (where wrangler.jsonc is). @param {{ root: string, env: Record<string, string | undefined>, wrangler: Command }} ctx @param {string[]} args */
function wrangler(ctx, args) {
  return spawnSync(ctx.wrangler.cmd, [...ctx.wrangler.args, ...args], {
    cwd: ctx.root,
    env: ctx.env,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    timeout: WRANGLER_TIMEOUT_MS,
    stdio: ["ignore", "pipe", "pipe"],
  });
}

/** @param {string} cwd @param {string[]} args */
function git(cwd, args) {
  const r = spawnSync("git", args, { cwd, encoding: "utf8" });
  if (r.status !== 0) throw new Refusal(`git ${args.join(" ")} exited ${r.status ?? r.signal}${tail(r.stderr)}`);
  return r.stdout.trim();
}

/** The last non-empty stderr line, for a one-line reason. */
function tail(/** @type {string | null | undefined} */ s) {
  const last = (s ?? "").split("\n").map((l) => l.trim()).filter(Boolean).pop();
  return last ? `: ${last}` : "";
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exit(publishCi({ root: resolve(dirname(fileURLToPath(import.meta.url)), "..") }));
}
