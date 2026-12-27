/**
 * The help-content Worker (platform spec §4.3 as amended by R-30, P-3). It serves the R2 bucket `rello-help-content`
 * read-only:
 *
 *   GET /<app>/current.json              the newest VALID pointer record under <app>/pointers/ (R-30); strong ETag
 *                                        "<commit>", 304 on If-None-Match
 *   GET /<app>/v/<commit>/bundle.json    immutable, one per commit
 *   GET /<app>/img/<sha8>.webp           immutable, content-addressed
 *   GET /<app>/video/<sha8>.<mp4|vtt|webp>  R-111: immutable, content-addressed; an MP4 answers a single byte Range
 *                                        with 206 + Content-Range (Safari asks for one before it plays), and a
 *                                        range it can't satisfy with 416 and a Content-Range naming the size. Every
 *                                        answer on a video address carries Access-Control-Allow-Origin: *
 *   GET /health                          { worker: <its commit>, apps: { <app>: <current commit> | … } }, no-store
 *   POST /e                              a view beacon {app, slug, kind:"view"} (R-13, B-2): 204 counted, 400 not
 *                                        counted; OPTIONS /e answers the CORS preflight (BEACON_CORS below)
 *   GET /<app>/stats.json                HelpStats { app, week, generatedAt, top: [{ slug, views }] }: this ISO
 *                                        week's top 5, max-age 3600
 *
 * HEAD works wherever GET does. Anything else is 404. Cache-Control comes from worker/paths.mjs, the same table
 * scripts/publish-ci.mjs writes with, and the pointer check is worker/pointer.mjs, the same one publish-ci runs.
 *
 * Pointers are append-only (R-30): publish-ci writes one immutable record per run at a newest-first key and never
 * overwrites anything, so which commit is current is decided here, at read time: list the app's records (limit 1),
 * walking past invalid ones. Two publishes in any order or interleaving end serving the newer commit.
 *
 * Unknown is never absent (R-4): an R2 list or get that fails is 503, never 404, and "unknown" on /health. A newer
 * record that is invalid is skipped, never served, and /health says so. Only "no records at all" is 404 / null.
 *
 * Views (P-10, R-13): a beacon adds 1 in the HelpStats Durable Object (worker/stats.ts), keyed (app, slug, ISO week).
 * Only a slug in the app's newest valid bundle counts; an app with no pointer record is unknown. Nothing touches Neon.
 * stats.json that can't be computed is 503 no-store, never an empty list standing in for the answer.
 *
 * The pointer cache is never skipped (HA-102, R-35): every reader of current.json, publish-ci included, gets the
 * isolate's answer for up to POINTER_CACHE_MS. publish-ci waits that long once before its one read.
 */
import { APP_KEY, BEACON_MAX_BYTES, CACHE, COMMIT, CONTENT_TYPE, MAX_RECORD_WALK, POINTER_CACHE_MS, SHA8, bundleKey, imageKey, recordPrefix, videoKey } from "./paths.mjs";
import { validateRecord } from "./pointer.mjs";
import type { HelpStats as HelpStatsBody } from "../src/types.js";
import { HelpStats as HelpStatsObject, TOP_N, isoWeek, type TopRow } from "./stats.js";

// wrangler.jsonc binds HELP_STATS to the class exported under this name.
export { HelpStatsObject as HelpStats };

export interface Env {
  /** R2 binding to the bucket `rello-help-content` (wrangler.jsonc). */
  HELP_CONTENT: R2Bucket;
  /** The commit this Worker was deployed from: `wrangler deploy --var WORKER_COMMIT:<sha>` in publish-ci. */
  WORKER_COMMIT?: string;
  /** Comma-separated app keys that have content (publish-ci passes the apps it built). */
  HELP_APPS?: string;
  /** The HelpStats Durable Object namespace (wrangler.jsonc durable_objects, migration v1). */
  HELP_STATS: DurableObjectNamespace;
}

/** A newer record that was skipped because it is invalid. */
export interface SkippedRecord {
  key: string;
  reason: string;
}

/** What /health says per app. */
export type HealthApp =
  /** The served commit; the newest record is valid. */
  | string
  /** No pointer records at all. */
  | null
  /** R2 couldn't be read, or more than MAX_RECORD_WALK newest records were invalid. */
  | "unknown"
  /** The newest record is invalid: `commit` is what is served (null = nothing valid), `skipped` how many were passed over. */
  | { commit: string | null; newestRecord: "invalid"; skipped: number; reason: string };
export interface Health {
  worker: string;
  apps: Record<string, HealthApp> | "unknown";
}

/** The outcome of reading an app's records: the newest valid one (or none), and the invalid newer ones passed over. */
interface Resolved {
  newest: { key: string; commit: string; text: string } | null;
  skipped: SkippedRecord[];
}

/** Per-bucket, per-app answers for current.json, reused for POINTER_CACHE_MS (R-30: ≤ the 30 s max-age). */
const answers = new WeakMap<object, Map<string, { at: number; resolved: Resolved }>>();

/** Lists the app's records newest first (limit 1 per call) and returns the first valid one. Throws when R2 can't answer. */
async function resolveCurrent(env: Env, app: string): Promise<Resolved> {
  const skipped: SkippedRecord[] = [];
  let cursor: string | undefined;
  for (let walked = 0; walked < MAX_RECORD_WALK; walked++) {
    const page = await env.HELP_CONTENT.list({ prefix: recordPrefix(app), limit: 1, ...(cursor ? { cursor } : {}) });
    const listed = page.objects[0];
    if (!listed) return { newest: null, skipped };
    const obj = await env.HELP_CONTENT.get(listed.key);
    if (obj === null) {
      skipped.push({ key: listed.key, reason: "listed, then gone" });
    } else {
      const text = await obj.text();
      const v = validateRecord(listed.key, text, app);
      if (v.ok) return { newest: { key: listed.key, commit: v.pointer.commit, text }, skipped };
      skipped.push({ key: listed.key, reason: v.reason });
    }
    if (!page.truncated) return { newest: null, skipped };
    cursor = page.cursor;
  }
  throw new Error(`the newest ${MAX_RECORD_WALK} pointer records of ${app} are all invalid`);
}

/**
 * resolveCurrent through the isolate cache. No request header skips it (HA-102, R-35): a public "fresh" read made every
 * reader able to cost an R2 list + get per request.
 */
async function currentFor(env: Env, app: string): Promise<Resolved> {
  let perBucket = answers.get(env.HELP_CONTENT);
  if (!perBucket) {
    perBucket = new Map();
    answers.set(env.HELP_CONTENT, perBucket);
  }
  const hit = perBucket.get(app);
  if (hit && Date.now() - hit.at < POINTER_CACHE_MS) return hit.resolved;
  const resolved = await resolveCurrent(env, app);
  perBucket.set(app, { at: Date.now(), resolved });
  return resolved;
}

type Handler = (req: Request, env: Env, m: RegExpExecArray) => Promise<Response>;

const BEACON_PATH = /^\/e$/;
const STATS_PATH = /^\/([^/]+)\/stats\.json$/;
const VIDEO_PATH = /^\/([^/]+)\/video\/([^/]+)\.(mp4|vtt|webp)$/;

const ROUTES: { pattern: RegExp; methods: readonly string[]; handle: Handler }[] = [
  { pattern: /^\/health$/, methods: ["GET", "HEAD"], handle: (req, env) => health(req, env) },
  { pattern: /^\/([^/]+)\/current\.json$/, methods: ["GET", "HEAD"], handle: (req, env, m) => pointer(req, env, m[1] ?? "") },
  {
    pattern: /^\/([^/]+)\/v\/([^/]+)\/bundle\.json$/,
    methods: ["GET", "HEAD"],
    handle: (req, env, m) => immutable(req, env, m[1] ?? "", m[2] ?? "", "bundle"),
  },
  {
    pattern: /^\/([^/]+)\/img\/([^/]+)\.webp$/,
    methods: ["GET", "HEAD"],
    handle: (req, env, m) => immutable(req, env, m[1] ?? "", m[2] ?? "", "image"),
  },
  {
    pattern: VIDEO_PATH,
    methods: ["GET", "HEAD"],
    handle: (req, env, m) => video(req, env, m[1] ?? "", m[2] ?? "", (m[3] ?? "mp4") as VideoExt),
  },
  { pattern: BEACON_PATH, methods: ["POST", "OPTIONS"], handle: (req, env) => (req.method === "OPTIONS" ? Promise.resolve(preflight()) : beacon(req, env)) },
  { pattern: STATS_PATH, methods: ["GET", "HEAD"], handle: (req, env, m) => stats(req, env, m[1] ?? "") },
];

function json(status: number, body: unknown, cacheControl: string = CACHE.none, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": CONTENT_TYPE.json, "cache-control": cacheControl, ...extra },
  });
}

const notFound = (): Response => json(404, { error: "not found" });

function unreadable(what: string, err: unknown): Response {
  console.error(`help-content worker: R2 read failed for ${what}: ${err instanceof Error ? err.message : String(err)}`);
  return json(503, { error: `${what} could not be read` });
}

/** A body for GET; none for HEAD (the headers stay the same). */
const bodyFor = (req: Request, body: BodyInit | null): BodyInit | null => (req.method === "HEAD" ? null : body);

/** RFC 9110 If-None-Match: `*` or a list of entity tags; the weak comparison is used for GET/HEAD. */
function etagMatches(header: string | null, etag: string): boolean {
  if (header === null) return false;
  if (header.trim() === "*") return true;
  return header.split(",").some((t) => t.trim().replace(/^W\//, "") === etag);
}

async function pointer(req: Request, env: Env, app: string): Promise<Response> {
  if (!APP_KEY.test(app)) return notFound();
  let resolved: Resolved;
  try {
    resolved = await currentFor(env, app);
  } catch (err) {
    return unreadable(`${recordPrefix(app)}*`, err);
  }
  for (const s of resolved.skipped) console.error(`help-content worker: skipped invalid pointer record ${s.key}: ${s.reason}`);
  if (resolved.newest === null) {
    // Records exist but none is valid: that is not "no pointer" (R-4).
    if (resolved.skipped.length > 0) return json(503, { error: `${app} has no valid pointer record` });
    return notFound();
  }
  const etag = `"${resolved.newest.commit}"`;
  const headers = { "content-type": CONTENT_TYPE.json, "cache-control": CACHE.pointer, etag };
  if (etagMatches(req.headers.get("if-none-match"), etag)) return new Response(null, { status: 304, headers });
  return new Response(bodyFor(req, resolved.newest.text), { status: 200, headers });
}

async function immutable(req: Request, env: Env, app: string, id: string, kind: "bundle" | "image"): Promise<Response> {
  if (!APP_KEY.test(app)) return notFound();
  if (kind === "bundle" ? !COMMIT.test(id) : !SHA8.test(id)) return notFound();
  const key = kind === "bundle" ? bundleKey(app, id) : imageKey(app, id);
  let obj: R2ObjectBody | null;
  try {
    obj = await env.HELP_CONTENT.get(key);
  } catch (err) {
    return unreadable(key, err);
  }
  if (obj === null) return notFound();
  const headers = {
    "content-type": kind === "bundle" ? CONTENT_TYPE.json : CONTENT_TYPE.webp,
    "cache-control": kind === "bundle" ? CACHE.bundle : CACHE.image,
    etag: obj.httpEtag,
  };
  return new Response(bodyFor(req, obj.body), { status: 200, headers });
}

type VideoExt = "mp4" | "vtt" | "webp";

/**
 * A single byte range from a Range header, against an object of `size` bytes (RFC 9110 §14). null: no Range, or one
 * this Worker ignores and answers whole (another unit, several ranges, a malformed value). "unsatisfiable": a valid
 * range that starts at or past the end (or a suffix of 0), answered 416.
 */
export function byteRange(header: string | null, size: number): { offset: number; length: number } | "unsatisfiable" | null {
  if (header === null) return null;
  const m = /^\s*bytes\s*=\s*(\d*)\s*-\s*(\d*)\s*$/i.exec(header);
  if (!m || (m[1] === "" && m[2] === "")) return null;
  if (m[1] === "") {
    const suffix = Number(m[2]);
    if (suffix === 0) return "unsatisfiable";
    const length = Math.min(suffix, size);
    return size === 0 ? "unsatisfiable" : { offset: size - length, length };
  }
  const first = Number(m[1]);
  const last = m[2] === "" ? size - 1 : Number(m[2]);
  if (m[2] !== "" && last < first) return null; // invalid syntax: ignored, answered whole
  if (first >= size) return "unsatisfiable";
  return { offset: first, length: Math.min(last, size - 1) - first + 1 };
}

const VIDEO_TYPE: Record<VideoExt, string> = { mp4: CONTENT_TYPE.mp4, vtt: CONTENT_TYPE.vtt, webp: CONTENT_TYPE.webp };

/** R-111: a video file. Only an MP4 answers a Range; unknown is never absent (R-4): an R2 failure is 503. */
async function video(req: Request, env: Env, app: string, sha8: string, ext: VideoExt): Promise<Response> {
  if (!APP_KEY.test(app) || !SHA8.test(sha8)) return notFound();
  const key = videoKey(app, sha8, ext);
  const base = { "content-type": VIDEO_TYPE[ext], "cache-control": CACHE.video, ...(ext === "mp4" ? { "accept-ranges": "bytes" } : {}) };
  const rangeHeader = ext === "mp4" ? req.headers.get("range") : null;
  try {
    if (rangeHeader !== null) {
      const head = await env.HELP_CONTENT.head(key);
      if (head === null) return notFound();
      const range = byteRange(rangeHeader, head.size);
      if (range === "unsatisfiable") {
        return new Response(null, { status: 416, headers: { ...base, "content-range": `bytes */${head.size}`, "cache-control": CACHE.none } });
      }
      if (range !== null) {
        const part = await env.HELP_CONTENT.get(key, { range });
        if (part === null) return notFound();
        const end = range.offset + range.length - 1;
        const headers = { ...base, etag: part.httpEtag, "content-range": `bytes ${range.offset}-${end}/${head.size}`, "content-length": String(range.length) };
        return new Response(bodyFor(req, part.body), { status: 206, headers });
      }
    }
    const obj = await env.HELP_CONTENT.get(key);
    if (obj === null) return notFound();
    return new Response(bodyFor(req, obj.body), { status: 200, headers: { ...base, etag: obj.httpEtag, "content-length": String(obj.size) } });
  } catch (err) {
    return unreadable(key, err);
  }
}

/** The app list publish-ci deployed with. Unparseable or missing → null (the list itself is unknown). */
function appList(env: Env): string[] | null {
  const raw = env.HELP_APPS;
  if (typeof raw !== "string" || raw.trim() === "") return null;
  const apps = raw.split(",").map((a) => a.trim());
  return apps.every((a) => APP_KEY.test(a)) ? apps : null;
}

async function health(req: Request, env: Env): Promise<Response> {
  const worker = typeof env.WORKER_COMMIT === "string" && COMMIT.test(env.WORKER_COMMIT) ? env.WORKER_COMMIT : "unknown";
  const list = appList(env);
  let apps: Health["apps"] = "unknown";
  if (list !== null) {
    const entries = await Promise.all(
      list.map(async (app): Promise<[string, HealthApp]> => {
        try {
          const r = await resolveCurrent(env, app);
          const commit = r.newest?.commit ?? null;
          const first = r.skipped[0];
          if (first) return [app, { commit, newestRecord: "invalid", skipped: r.skipped.length, reason: first.reason }];
          return [app, commit];
        } catch (err) {
          console.error(`help-content worker: /health could not read ${recordPrefix(app)}: ${err instanceof Error ? err.message : String(err)}`);
          return [app, "unknown"];
        }
      }),
    );
    apps = Object.fromEntries(entries);
  }
  const body: Health = { worker, apps };
  return new Response(bodyFor(req, JSON.stringify(body)), {
    status: 200,
    headers: { "content-type": CONTENT_TYPE.json, "cache-control": CACHE.none },
  });
}

/** The view routes (POST /e, GET /<app>/stats.json): a wrong method on one is 405 (HA-302). */
const VIEW_ROUTES: RegExp[] = [BEACON_PATH, STATS_PATH];
/**
 * Every answer on these paths, any status, carries ANY_ORIGIN: the view routes (HA-302), and the video files, so that a
 * page on another web address may read them with its own script.
 */
const CORS_ROUTES: RegExp[] = [...VIEW_ROUTES, VIDEO_PATH];
const isCorsPath = (path: string): boolean => CORS_ROUTES.some((r) => r.test(path));
function withCors(path: string, res: Response): Response {
  if (!isCorsPath(path) || res.headers.get("access-control-allow-origin") !== null) return res;
  const headers = new Headers(res.headers);
  headers.set("access-control-allow-origin", "*");
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

// ─── Views (P-10, R-13) ──────────────────────────────────────────────────────────────────────────────────────────

/**
 * CORS for the view beacon and stats.json. A browser's navigator.sendBeacon(url, string) sends Content-Type
 * text/plain;charset=UTF-8, a CORS-safelisted type, so there is no preflight; the beacon never reads the answer. A
 * fetch() with application/json is preflighted: OPTIONS /e allows exactly POST with a Content-Type header, any origin,
 * no credentials (nothing here reads a cookie), cached 1 day. Every /e and stats.json answer carries
 * Access-Control-Allow-Origin: * so a page may read it.
 */
export const BEACON_CORS = Object.freeze({
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "POST",
  "access-control-allow-headers": "content-type",
  "access-control-max-age": "86400",
});
const ANY_ORIGIN = { "access-control-allow-origin": "*" };
/** Content types /e reads: text/plain (sendBeacon with a string) and application/json (fetch). Parameters ignored. */
const BEACON_TYPES = ["text/plain", "application/json"];
/** An article slug (src/schema.ts SLUG_PATTERN's shape). */
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const preflight = (): Response => new Response(null, { status: 204, headers: { ...BEACON_CORS, "cache-control": CACHE.none } });

/**
 * Per-bucket: the article slugs of each bundle, keyed by its R2 key `<app>/v/<commit>/bundle.json` (immutable, so a
 * key's set never changes). Keyed by app AND commit (HA-300): every app is built from one help-content HEAD, so two
 * apps share a commit, and a commit-only key let one app's slugs count for the other.
 */
const slugSets = new WeakMap<object, Map<string, Set<string>>>();

/** The slugs of the app's newest valid bundle; null when the app has no pointer record. Throws when R2 can't answer. */
async function currentSlugs(env: Env, app: string): Promise<Set<string> | null> {
  const resolved = await currentFor(env, app);
  if (resolved.newest === null) {
    if (resolved.skipped.length > 0) throw new Error(`${app} has no valid pointer record`);
    return null;
  }
  const commit = resolved.newest.commit;
  let perBucket = slugSets.get(env.HELP_CONTENT);
  if (!perBucket) {
    perBucket = new Map();
    slugSets.set(env.HELP_CONTENT, perBucket);
  }
  const key = bundleKey(app, commit);
  const cached = perBucket.get(key);
  if (cached) return cached;
  const obj = await env.HELP_CONTENT.get(key);
  if (obj === null) throw new Error(`the bundle ${key} named by the pointer is missing`);
  const bundle = (await obj.json()) as { app?: unknown; articles?: { slug?: unknown }[] } | null;
  if (bundle === null || typeof bundle !== "object" || bundle.app !== app || !Array.isArray(bundle.articles)) throw new Error(`the bundle ${key} is not ${app}'s bundle with an articles list`);
  const set = new Set(bundle.articles.map((a) => a.slug).filter((s): s is string => typeof s === "string"));
  perBucket.set(key, set);
  return set;
}

const refuse = (status: number, error: string): Response => json(status, { error }, CACHE.none, ANY_ORIGIN);

async function beacon(req: Request, env: Env): Promise<Response> {
  const type = (req.headers.get("content-type") ?? "").split(";")[0]?.trim().toLowerCase() ?? "";
  if (!BEACON_TYPES.includes(type)) return refuse(415, `the body must be text/plain or application/json holding {app, slug, kind:"view"}`);
  const declared = Number(req.headers.get("content-length") ?? "0");
  if (declared > BEACON_MAX_BYTES) return refuse(413, `the body must be at most ${BEACON_MAX_BYTES} bytes`);
  const text = await req.text();
  if (new TextEncoder().encode(text).length > BEACON_MAX_BYTES) return refuse(413, `the body must be at most ${BEACON_MAX_BYTES} bytes`);
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return refuse(400, `the body is not JSON: send {app, slug, kind:"view"}`);
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) return refuse(400, `the body must be {app, slug, kind:"view"}`);
  const b = body as Record<string, unknown>;
  const extra = Object.keys(b).filter((k) => !["app", "slug", "kind"].includes(k));
  if (extra.length > 0) return refuse(400, `unknown key ${extra.join(", ")}: the body is exactly {app, slug, kind:"view"}`);
  if (b.kind !== "view") return refuse(400, `kind must be "view"`);
  if (typeof b.app !== "string" || !APP_KEY.test(b.app)) return refuse(400, "app must be an app key");
  if (typeof b.slug !== "string" || !SLUG.test(b.slug)) return refuse(400, "slug must be an article slug");
  const app = b.app;
  const slug = b.slug;
  let slugs: Set<string> | null;
  try {
    slugs = await currentSlugs(env, app);
  } catch (err) {
    console.error(`help-content worker: /e could not read ${app}'s bundle: ${err instanceof Error ? err.message : String(err)}`);
    return refuse(503, `${app}'s bundle could not be read; the view was not counted`);
  }
  if (slugs === null) return refuse(400, `unknown app ${app}: it has no published bundle`);
  if (!slugs.has(slug)) return refuse(400, `${slug} is not an article in ${app}'s current bundle`);
  const week = isoWeek(new Date());
  try {
    const stub = env.HELP_STATS.get(env.HELP_STATS.idFromName(app));
    const res = await stub.fetch(`https://help-stats/add?${new URLSearchParams({ app, week, slug })}`, { method: "POST" });
    if (res.status !== 204) throw new Error(`HelpStats /add answered ${res.status}: ${await res.text()}`);
  } catch (err) {
    console.error(`help-content worker: counting ${app}/${slug} for ${week} failed: ${err instanceof Error ? err.message : String(err)}`);
    return refuse(503, "the view was not counted");
  }
  return new Response(null, { status: 204, headers: { ...ANY_ORIGIN, "cache-control": CACHE.none } });
}

const isTop = (rows: unknown): rows is TopRow[] =>
  Array.isArray(rows) && rows.length <= TOP_N && rows.every((r) => typeof r === "object" && r !== null && typeof r.slug === "string" && Number.isInteger(r.views) && r.views > 0);

async function stats(req: Request, env: Env, app: string): Promise<Response> {
  if (!APP_KEY.test(app)) return notFound();
  const week = isoWeek(new Date());
  let top: TopRow[];
  try {
    const stub = env.HELP_STATS.get(env.HELP_STATS.idFromName(app));
    const res = await stub.fetch(`https://help-stats/top?${new URLSearchParams({ app, week, limit: String(TOP_N) })}`);
    if (res.status !== 200) throw new Error(`HelpStats /top answered ${res.status}: ${await res.text()}`);
    const rows: unknown = await res.json();
    if (!isTop(rows)) throw new Error("HelpStats /top answered a list of the wrong shape");
    top = rows;
  } catch (err) {
    console.error(`help-content worker: stats for ${app} ${week} failed: ${err instanceof Error ? err.message : String(err)}`);
    return json(503, { error: `${app}'s stats could not be read` }, CACHE.none, ANY_ORIGIN);
  }
  const body: HelpStatsBody = { app, week, generatedAt: new Date().toISOString(), top };
  return new Response(bodyFor(req, JSON.stringify(body)), {
    status: 200,
    headers: { "content-type": CONTENT_TYPE.json, "cache-control": CACHE.stats, ...ANY_ORIGIN },
  });
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    try {
      const path = new URL(req.url).pathname;
      for (const route of ROUTES) {
        const m = route.pattern.exec(path);
        if (m && route.methods.includes(req.method)) return withCors(path, await route.handle(req, env, m));
      }
      // HA-302: a view path with the wrong method is 405 (with Allow), and every answer on it carries the CORS header.
      const view = ROUTES.find((r) => VIEW_ROUTES.includes(r.pattern) && r.pattern.test(path));
      if (view) return withCors(path, json(405, { error: `${req.method} is not allowed here` }, CACHE.none, { allow: view.methods.join(", ") }));
      return withCors(path, notFound());
    } catch (err) {
      console.error(`help-content worker: ${req.method} ${req.url} failed: ${err instanceof Error ? (err.stack ?? err.message) : String(err)}`);
      return withCors(new URL(req.url).pathname, json(500, { error: "internal error" }));
    }
  },
} satisfies ExportedHandler<Env>;
