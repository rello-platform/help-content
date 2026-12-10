/**
 * The help-content Worker (platform spec §4.3 as amended by R-30, P-3). It serves the R2 bucket `rello-help-content`
 * read-only:
 *
 *   GET /<app>/current.json              the newest VALID pointer record under <app>/pointers/ (R-30); strong ETag
 *                                        "<commit>", 304 on If-None-Match
 *   GET /<app>/v/<commit>/bundle.json    immutable, one per commit
 *   GET /<app>/img/<sha8>.webp           immutable, content-addressed
 *   GET /health                          { worker: <its commit>, apps: { <app>: <current commit> | … } }, no-store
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
 * Room for P-10 (R-13): `POST /e` and `GET /<app>/stats.json` are added as rows in ROUTES below, and the HelpStats
 * Durable Object as a binding in wrangler.jsonc. Neither is built here.
 */
import { APP_KEY, CACHE, COMMIT, CONTENT_TYPE, MAX_RECORD_WALK, POINTER_CACHE_MS, SHA8, bundleKey, imageKey, recordPrefix } from "./paths.mjs";
import { validateRecord } from "./pointer.mjs";

export interface Env {
  /** R2 binding to the bucket `rello-help-content` (wrangler.jsonc). */
  HELP_CONTENT: R2Bucket;
  /** The commit this Worker was deployed from: `wrangler deploy --var WORKER_COMMIT:<sha>` in publish-ci. */
  WORKER_COMMIT?: string;
  /** Comma-separated app keys that have content (publish-ci passes the apps it built). */
  HELP_APPS?: string;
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

/** resolveCurrent through the isolate cache; `fresh` (a request with Cache-Control: no-cache) skips the cached answer. */
async function currentFor(env: Env, app: string, fresh: boolean): Promise<Resolved> {
  let perBucket = answers.get(env.HELP_CONTENT);
  if (!perBucket) {
    perBucket = new Map();
    answers.set(env.HELP_CONTENT, perBucket);
  }
  const hit = perBucket.get(app);
  if (!fresh && hit && Date.now() - hit.at < POINTER_CACHE_MS) return hit.resolved;
  const resolved = await resolveCurrent(env, app);
  perBucket.set(app, { at: Date.now(), resolved });
  return resolved;
}

type Handler = (req: Request, env: Env, m: RegExpExecArray) => Promise<Response>;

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
    resolved = await currentFor(env, app, /no-cache/i.test(req.headers.get("cache-control") ?? ""));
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

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    try {
      const path = new URL(req.url).pathname;
      for (const route of ROUTES) {
        const m = route.pattern.exec(path);
        if (m && route.methods.includes(req.method)) return await route.handle(req, env, m);
      }
      return notFound();
    } catch (err) {
      console.error(`help-content worker: ${req.method} ${req.url} failed: ${err instanceof Error ? (err.stack ?? err.message) : String(err)}`);
      return json(500, { error: "internal error" });
    }
  },
} satisfies ExportedHandler<Env>;
