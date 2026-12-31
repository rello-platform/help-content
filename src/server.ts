/**
 * @rello-platform/help-content/server — `createHelpLoader` (platform spec §4.4 "Loader"; R-1, R-4, R-10).
 *
 * How an app's server reads its Help bundle from the help Worker. Server-only: it throws on import in a browser.
 * It reads no env var, no hub DB, no key and no tenant: the app passes `appSlug` and `baseUrl`.
 *
 * Cache: one module-level map keyed `baseUrl|appSlug`, shared by every route handler in the process.
 *   - A check (good or failed) is reused for `freshMs` (default 60 000) with no network. Reusing a failed check too
 *     means a down Worker costs one timed-out request per minute per process, not one per page view.
 *   - Concurrent `get()` calls share one in-flight check (single-flight).
 *
 * A check (`timeoutMs`, default 3 000, per request; a fetch that ignores its signal still times out):
 *   - `GET <base>/<app>/current.json`, `cache: "no-store"`, `If-None-Match: <ETag>` when a bundle is cached.
 *   - 304 → ok. 200 with the cached commit → ok. Small identity read; the bundle is not fetched again
 *     (`large-rows-per-request`).
 *   - 200 with a new commit → `GET <base><bundlePath>`; its sha256 must equal `bundleSha256`, its `app`,
 *     `schemaVersion` and `commit` must match, and it must be usable (R-29, HA-82): `articles.length` equals the
 *     pointer's `articleCount` (a whole number ≥ 0; 0 is valid, R-23), every article has a string `slug` and `title`
 *     and an array `body`, every `routes` value is a list, and `search.index` is there. Only then is the cache
 *     swapped (bundle, commit and ETag together).
 *
 * Asset addresses (R-96): the bundle names its pictures as paths on the content host (`/<app>/img/<sha8>.webp`), which
 * an app's page would ask its own host for. A loaded bundle carries them absolute (`<base><path>`): every
 * `images[*].desktop.src` and `.phone.src`, and a video's `src`, `captions` and `poster`, with the `src` and
 * `poster` of its film for a phone (R-208). Only a path starting with one `/` is changed. Routes, `goTo` paths and link hrefs are the app's own pages and are left alone. The sha256 is checked
 * on the bytes as published, before this.
 *
 * Outcomes (R-4, never an empty bundle for a failure):
 *   - `ok`: the current bundle; `checkedAt` is this check.
 *   - `stale`: a check failed and the last good bundle is served; `checkedAt` is when that bundle was last confirmed.
 *   - `unavailable`: a check failed and there is no copy. An unusable `baseUrl` is this too (`invalid`), with no fetch.
 * A failure is logged once per change of state, `console.error("[help-loader]", appSlug, failure, status)`, never
 * once per call. The return to ok after a failure is one `console.warn`.
 */
import { APP_SLUGS } from "@rello-platform/slugs";
import { COMMIT_PATTERN } from "./schema.js";
import { HELP_BUNDLE_SCHEMA_VERSION } from "./types.js";
import type { HelpBundle, HelpLoader, HelpLoaderOptions, HelpLoadFailure, HelpLoadResult, HelpPointer } from "./types.js";

if (typeof window !== "undefined") {
  throw new Error(
    "@rello-platform/help-content/server is server-only (it caches the bundle per process); in the browser use the root entry or ./search",
  );
}

const DEFAULT_FRESH_MS = 60_000;
const DEFAULT_TIMEOUT_MS = 3_000;
const SHA256_PATTERN = /^[0-9a-f]{64}$/;

interface Entry {
  bundle: HelpBundle | null;
  commit: string | null;
  /** The ETag of the current.json that named the cached bundle; sent only while that bundle is cached. */
  etag: string | null;
  /** When the cached bundle was last confirmed current (ISO). */
  goodAt: string | null;
  last: HelpLoadResult | null;
  lastAtMs: number | null;
  inflight: Promise<HelpLoadResult> | null;
  /** The state last logged; null until the first check. */
  logged: string | null;
}

const CACHE = new Map<string, Entry>();

/** A failure from the network or the origin, carried out of `request`/`check` as a value. */
class Failure extends Error {
  constructor(readonly failure: HelpLoadFailure) {
    super(failure.kind);
  }
}

const invalid = (detail: string): Failure => new Failure({ kind: "invalid", detail });
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function cleanBase(raw: unknown): { base: string } | { error: string } {
  if (typeof raw !== "string" || raw.trim() === "") return { error: "baseUrl is missing (the app's HELP_CONTENT_BASE_URL)" };
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return { error: "baseUrl is not a URL" };
  }
  // Never echo a URL that carries credentials.
  if (u.username || u.password) return { error: "baseUrl must not carry a username or password" };
  if (u.search || u.hash) return { error: `baseUrl ${u.origin}${u.pathname} must not carry a query or hash` };
  const local = u.protocol === "http:" && u.hostname === "localhost";
  if (u.protocol !== "https:" && !local) return { error: `baseUrl ${u.origin} must be https: (or http://localhost in development)` };
  return { base: `${u.origin}${u.pathname}`.replace(/\/+$/, "") };
}

function positive(name: string, v: number | undefined, fallback: number, min: number): number {
  if (v === undefined) return fallback;
  if (typeof v !== "number" || !Number.isFinite(v) || v < min) throw new TypeError(`createHelpLoader: ${name} must be a finite number ≥ ${min} (got ${String(v)})`);
  return v;
}

function stateOf(r: HelpLoadResult): string {
  if (r.status === "ok") return "ok";
  return `${r.status}:${r.failure.kind}:${r.failure.kind === "http" ? r.failure.status : ""}`;
}

async function sha256Hex(bytes: ArrayBuffer): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

function parseJson(bytes: ArrayBuffer, what: string): unknown {
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)) as unknown;
  } catch (err) {
    throw invalid(`${what} is not JSON (${err instanceof Error ? err.message : String(err)})`);
  }
}

/** current.json's fields, checked before anything is fetched on its word. */
function pointerOf(raw: unknown, appSlug: string): HelpPointer {
  if (!isObject(raw)) throw invalid("current.json is not an object");
  if (raw.schemaVersion !== HELP_BUNDLE_SCHEMA_VERSION) throw invalid(`current.json has schemaVersion ${JSON.stringify(raw.schemaVersion)}, not ${HELP_BUNDLE_SCHEMA_VERSION}`);
  if (raw.app !== appSlug) throw invalid(`current.json is for app ${JSON.stringify(raw.app)}, not "${appSlug}"`);
  if (typeof raw.commit !== "string" || !COMMIT_PATTERN.test(raw.commit)) throw invalid("current.json has no commit");
  if (typeof raw.bundlePath !== "string" || !raw.bundlePath.startsWith("/") || raw.bundlePath.startsWith("//")) throw invalid("current.json has no bundlePath");
  if (typeof raw.bundleSha256 !== "string" || !SHA256_PATTERN.test(raw.bundleSha256)) throw invalid("current.json has no bundleSha256");
  // R-29: the count the bundle must carry. 0 is valid (R-23: a known-empty app publishes zero articles).
  if (typeof raw.articleCount !== "number" || !Number.isInteger(raw.articleCount) || raw.articleCount < 0) {
    throw invalid(`current.json has articleCount ${JSON.stringify(raw.articleCount)}, not a whole number ≥ 0`);
  }
  return raw as unknown as HelpPointer;
}

function bundleOf(raw: unknown, appSlug: string, pointer: HelpPointer): HelpBundle {
  if (!isObject(raw)) throw invalid("the bundle is not an object");
  if (raw.app !== appSlug) throw invalid(`the bundle is for app ${JSON.stringify(raw.app)}, not "${appSlug}"`);
  if (raw.schemaVersion !== HELP_BUNDLE_SCHEMA_VERSION) throw invalid(`the bundle has schemaVersion ${JSON.stringify(raw.schemaVersion)}, not ${HELP_BUNDLE_SCHEMA_VERSION}`);
  if (raw.commit !== pointer.commit) throw invalid(`the bundle names commit ${JSON.stringify(raw.commit)}, current.json ${pointer.commit}`);
  if (!Array.isArray(raw.articles) || !isObject(raw.routes) || !isObject(raw.search)) throw invalid("the bundle has no articles, routes or search");
  // HA-82 / R-29: a correctly hashed bundle must also be usable, or it would replace the last good one with an empty
  // or broken Help Center. Consistency with the pointer, not a minimum count: 0 articles under articleCount 0 is valid.
  if (raw.articles.length !== pointer.articleCount) {
    throw invalid(`the bundle has ${raw.articles.length} articles, current.json says ${pointer.articleCount}`);
  }
  const bad = raw.articles.findIndex((a) => !isObject(a) || typeof a.slug !== "string" || typeof a.title !== "string" || !Array.isArray(a.body));
  if (bad !== -1) throw invalid(`the bundle's articles[${bad}] is not an article (string slug and title, array body)`);
  const badRoute = Object.keys(raw.routes).find((k) => !Array.isArray((raw.routes as Record<string, unknown>)[k]));
  if (badRoute !== undefined) throw invalid(`the bundle's routes[${JSON.stringify(badRoute)}] is not a list`);
  if (!isObject(raw.search.index)) throw invalid("the bundle has no search index");
  return raw as unknown as HelpBundle;
}

/** `holder[key]`, when it is a path on the content host (one leading `/`), joined to the base. Anything else stays. */
function onContentHost(holder: unknown, key: string, base: string): void {
  if (!isObject(holder)) return;
  const v = holder[key];
  if (typeof v !== "string" || !/^\/(?![/\\])/.test(v)) return;
  // The join the bundle itself is fetched with, so a base with a path keeps it (`new URL(v, base)` would drop it).
  holder[key] = new URL(`${base}${v}`).href;
}

/** R-96, in place on the freshly parsed bundle: every asset address becomes absolute on the content host. */
function resolveAssets(bundle: HelpBundle, base: string): void {
  const images: unknown = bundle.images;
  if (isObject(images)) {
    for (const image of Object.values(images)) {
      if (!isObject(image)) continue;
      onContentHost(image.desktop, "src", base);
      onContentHost(image.phone, "src", base);
    }
  }
  for (const article of bundle.articles) {
    for (const key of ["src", "captions", "poster"]) onContentHost(article.video, key, base);
    const video: unknown = article.video;
    if (isObject(video)) for (const key of ["src", "poster"]) onContentHost(video.phone, key, base);
  }
}

/** One loader per app; all loaders for the same `baseUrl|appSlug` share one cache. */
export function createHelpLoader(opts: HelpLoaderOptions): HelpLoader {
  if (!isObject(opts)) throw new TypeError("createHelpLoader: options are required ({ appSlug, baseUrl })");
  const { appSlug } = opts;
  if (typeof appSlug !== "string" || !(APP_SLUGS as readonly string[]).includes(appSlug)) {
    throw new TypeError(`createHelpLoader: appSlug ${JSON.stringify(appSlug)} is not one of APP_SLUGS (@rello-platform/slugs)`);
  }
  const fetchFn = opts.fetch ?? globalThis.fetch;
  if (typeof fetchFn !== "function") throw new TypeError("createHelpLoader: no fetch (pass opts.fetch)");
  const now = opts.now ?? Date.now;
  if (typeof now !== "function") throw new TypeError("createHelpLoader: now must be a function");
  const freshMs = positive("freshMs", opts.freshMs, DEFAULT_FRESH_MS, 0);
  const timeoutMs = positive("timeoutMs", opts.timeoutMs, DEFAULT_TIMEOUT_MS, 1);

  const cleaned = cleanBase(opts.baseUrl);
  const key = `${"base" in cleaned ? cleaned.base : `invalid:${String(opts.baseUrl)}`}|${appSlug}`;

  function entry(): Entry {
    let e = CACHE.get(key);
    if (!e) {
      e = { bundle: null, commit: null, etag: null, goodAt: null, last: null, lastAtMs: null, inflight: null, logged: null };
      CACHE.set(key, e);
    }
    return e;
  }

  /** One GET, ended by `timeoutMs` whether or not `fetch` honours its signal. Non-2xx/304 → a Failure. */
  async function request(url: string, headers: Record<string, string>): Promise<{ status: number; etag: string | null; body: ArrayBuffer | null }> {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        const f = new Failure({ kind: "timeout" });
        controller.abort(f);
        reject(f);
      }, timeoutMs);
    });
    const exchange = (async () => {
      let res: Response;
      try {
        res = await fetchFn(url, { headers, cache: "no-store", signal: controller.signal });
      } catch (err) {
        if (err instanceof Failure) throw err;
        const name = isObject(err) || err instanceof Error ? (err as { name?: unknown }).name : undefined;
        throw new Failure({ kind: name === "TimeoutError" || name === "AbortError" ? "timeout" : "network" });
      }
      const etag = res.headers.get("etag");
      if (res.status === 304) return { status: 304, etag, body: null };
      if (!res.ok) throw new Failure({ kind: "http", status: res.status });
      try {
        return { status: res.status, etag, body: await res.arrayBuffer() };
      } catch (err) {
        if (err instanceof Failure) throw err;
        throw new Failure({ kind: "network" });
      }
    })();
    try {
      return await Promise.race([exchange, timeout]);
    } finally {
      clearTimeout(timer);
      // Ends a body nobody will read (an error response) and frees the connection; a no-op after a full read.
      controller.abort();
    }
  }

  /** Brings the entry up to date or throws a Failure. On success the cache holds the current bundle. */
  async function check(e: Entry, base: string): Promise<void> {
    const headers: Record<string, string> = { accept: "application/json" };
    if (e.bundle && e.etag) headers["if-none-match"] = e.etag;
    const cur = await request(`${base}/${appSlug}/current.json`, headers);
    if (cur.status === 304) {
      if (!e.bundle || !headers["if-none-match"]) throw invalid("current.json answered 304 to a request with no If-None-Match");
      return;
    }
    const pointer = pointerOf(parseJson(cur.body ?? new ArrayBuffer(0), "current.json"), appSlug);
    if (e.bundle && pointer.commit === e.commit) {
      if (cur.etag) e.etag = cur.etag;
      return;
    }
    const got = await request(`${base}${pointer.bundlePath}`, { accept: "application/json" });
    const bytes = got.body ?? new ArrayBuffer(0);
    const sha = await sha256Hex(bytes);
    if (sha !== pointer.bundleSha256) throw invalid(`bundle sha256 ${sha.slice(0, 12)}… does not match current.json's ${pointer.bundleSha256.slice(0, 12)}… (${pointer.commit})`);
    const bundle = bundleOf(parseJson(bytes, "the bundle"), appSlug, pointer);
    resolveAssets(bundle, base);
    // The swap: bundle, commit and ETag move together, so a 304 can never vouch for a bundle the cache doesn't hold.
    e.bundle = bundle;
    e.commit = pointer.commit;
    e.etag = cur.etag;
  }

  function report(e: Entry, r: HelpLoadResult): void {
    const state = stateOf(r);
    if (state === e.logged) return;
    if (r.status === "ok") {
      if (e.logged !== null) console.warn("[help-loader]", appSlug, "recovered", { commit: r.bundle.commit });
    } else {
      console.error("[help-loader]", appSlug, r.failure, r.status);
    }
    e.logged = state;
  }

  async function refresh(e: Entry): Promise<HelpLoadResult> {
    let failure: HelpLoadFailure | null = null;
    try {
      if ("error" in cleaned) throw invalid(cleaned.error);
      await check(e, cleaned.base);
    } catch (err) {
      failure = err instanceof Failure ? err.failure : { kind: "invalid", detail: `unexpected: ${err instanceof Error ? err.message : String(err)}` };
    }
    const at = now();
    const checkedAt = new Date(at).toISOString();
    let r: HelpLoadResult;
    if (failure === null && e.bundle) {
      e.goodAt = checkedAt;
      r = { status: "ok", bundle: e.bundle, checkedAt };
    } else {
      const why = failure ?? { kind: "invalid" as const, detail: "a check passed with no bundle cached" };
      r = e.bundle ? { status: "stale", bundle: e.bundle, checkedAt: e.goodAt ?? checkedAt, failure: why } : { status: "unavailable", failure: why };
    }
    e.last = r;
    e.lastAtMs = at;
    report(e, r);
    return r;
  }

  return {
    async get(): Promise<HelpLoadResult> {
      try {
        const e = entry();
        const t = now();
        if (e.last && e.lastAtMs !== null && t >= e.lastAtMs && t - e.lastAtMs < freshMs) return e.last;
        if (!e.inflight) {
          e.inflight = refresh(e).finally(() => {
            e.inflight = null;
          });
        }
        return await e.inflight;
      } catch (err) {
        // Only a bug gets here (refresh catches every failure); still an outcome, never a rejection, and the last good
        // bundle is still served.
        const failure: HelpLoadFailure = { kind: "invalid", detail: `unexpected: ${err instanceof Error ? err.message : String(err)}` };
        const cached = CACHE.get(key);
        const r: HelpLoadResult = cached?.bundle
          ? { status: "stale", bundle: cached.bundle, checkedAt: cached.goodAt ?? new Date().toISOString(), failure }
          : { status: "unavailable", failure };
        console.error("[help-loader]", appSlug, failure, r.status);
        return r;
      }
    },
  };
}
