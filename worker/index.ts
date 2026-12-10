/**
 * The help-content Worker (platform spec §4.3, P-3). It serves the R2 bucket `rello-help-content` read-only:
 *
 *   GET /<app>/current.json              the per-app pointer; strong ETag "<commit>", 304 on If-None-Match
 *   GET /<app>/v/<commit>/bundle.json    immutable, one per commit
 *   GET /<app>/img/<sha8>.webp           immutable, content-addressed
 *   GET /health                          { worker: <its commit>, apps: { <app>: <current.commit> } }, no-store
 *
 * HEAD works wherever GET does. Anything else is 404. Cache-Control comes from worker/paths.mjs, the same table
 * scripts/publish-ci.mjs writes with, so the two can't drift.
 *
 * Unknown is never absent (R-4): a pointer or object that R2 can't give us is a 503, never a 404, and on /health an
 * app whose pointer can't be read is "unknown", never left out. A pointer R2 says doesn't exist is `null` there.
 *
 * Room for P-10 (R-13): `POST /e` and `GET /<app>/stats.json` are added as rows in ROUTES below, and the HelpStats
 * Durable Object as a binding in wrangler.jsonc. Neither is built here.
 */
import { APP_KEY, CACHE, COMMIT, CONTENT_TYPE, SHA8, bundleKey, imageKey, pointerKey } from "./paths.mjs";

export interface Env {
  /** R2 binding to the bucket `rello-help-content` (wrangler.jsonc). */
  HELP_CONTENT: R2Bucket;
  /** The commit this Worker was deployed from: `wrangler deploy --var WORKER_COMMIT:<sha>` in publish-ci. */
  WORKER_COMMIT?: string;
  /** Comma-separated app keys that have content (publish-ci passes the apps it built). */
  HELP_APPS?: string;
}

/** What /health returns per app: the live commit, `null` when R2 has no pointer yet, "unknown" when it couldn't be read. */
export type HealthApp = string | null | "unknown";
export interface Health {
  worker: string;
  apps: Record<string, HealthApp> | "unknown";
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

/** Reads `<app>/current.json` and returns its text and commit. `null` = R2 has no such object. Throws when it can't tell. */
async function readPointer(env: Env, app: string): Promise<{ text: string; commit: string } | null> {
  const obj = await env.HELP_CONTENT.get(pointerKey(app));
  if (obj === null) return null;
  const text = await obj.text();
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error(`${pointerKey(app)} is not JSON`);
  }
  const p = parsed as { app?: unknown; commit?: unknown } | null;
  if (!p || typeof p.commit !== "string" || !COMMIT.test(p.commit) || p.app !== app) {
    throw new Error(`${pointerKey(app)} does not name a 40-hex commit for app ${app}`);
  }
  return { text, commit: p.commit };
}

async function pointer(req: Request, env: Env, app: string): Promise<Response> {
  if (!APP_KEY.test(app)) return notFound();
  let live: { text: string; commit: string } | null;
  try {
    live = await readPointer(env, app);
  } catch (err) {
    return unreadable(pointerKey(app), err);
  }
  if (live === null) return notFound();
  const etag = `"${live.commit}"`;
  const headers = { "content-type": CONTENT_TYPE.json, "cache-control": CACHE.pointer, etag };
  if (etagMatches(req.headers.get("if-none-match"), etag)) return new Response(null, { status: 304, headers });
  return new Response(bodyFor(req, live.text), { status: 200, headers });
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
          const live = await readPointer(env, app);
          return [app, live === null ? null : live.commit];
        } catch (err) {
          console.error(`help-content worker: /health could not read ${pointerKey(app)}: ${err instanceof Error ? err.message : String(err)}`);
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
