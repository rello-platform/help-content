// The R2 layout and cache headers of platform spec §4.3 as amended by R-30 (append-only pointers), in ONE place.
// The Worker (worker/index.ts) reads these keys and scripts/publish-ci.mjs writes them, so the two can't disagree on a
// key or a Cache-Control value. Plain ESM with JSDoc so both a Node script and the Worker bundle can import it.
//
// No object is ever overwritten (R-30). Every key names its content: a picture by its sha256, a bundle by its commit,
// a pointer record by its commitTime and commit. publish-ci writes a key only when it is absent; two runs of the same
// commit racing could both write it, and then both write the same bytes.

/** The R2 bucket (B-1 / R-17: created in account 714dcfa0). The Worker's binding points at the same name in wrangler.jsonc. */
export const BUCKET = "rello-help-content";

/** Cache-Control per path kind (spec §4.3 table). */
export const CACHE = Object.freeze({
  /** `/<app>/v/<commit>/bundle.json`: written once per commit. */
  bundle: "public, max-age=31536000, immutable",
  /** `/<app>/img/<sha8>.webp`: content-addressed. */
  image: "public, max-age=31536000, immutable",
  /** `/<app>/video/<sha8>.<mp4|vtt|webp>` (R-111): content-addressed. */
  video: "public, max-age=31536000, immutable",
  /** The served `/<app>/current.json` (built from the newest valid pointer record). */
  pointer: "public, max-age=30, must-revalidate",
  /** A pointer record object in R2: immutable. Not served directly. */
  record: "public, max-age=31536000, immutable",
  /** `/<app>/stats.json`: this week's top 5 views (R-13), 1 hour. */
  stats: "public, max-age=3600",
  /** `/health`, and every error response. */
  none: "no-store",
});

export const CONTENT_TYPE = Object.freeze({
  json: "application/json; charset=utf-8",
  webp: "image/webp",
  mp4: "video/mp4",
  vtt: "text/vtt; charset=utf-8",
});

/** R-111: the kinds of video file the Worker serves and publish uploads, by extension. */
export const VIDEO_EXTS = Object.freeze(["mp4", "vtt", "webp"]);

/** An app key as it appears in a path: lowercase words joined by single hyphens (APP_SLUGS shape). */
export const APP_KEY = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** A full commit SHA. Bundles and pointer records are keyed by the 40-hex commit the build names. */
export const COMMIT = /^[0-9a-f]{40}$/;
/** An image name: the first 8 hex of the picture's sha256 (scripts/build.ts readManifest). */
export const SHA8 = /^[0-9a-f]{8}$/;

/** The newest-first sort key is (RECORD_TIME_MAX − commitTime ms), 13 digits: good until the year 2286. */
export const RECORD_TIME_MAX = 9999999999999;

/** How long a Worker isolate may reuse its answer for current.json (R-30: no longer than its 30 s max-age). */
export const POINTER_CACHE_MS = 10_000;
/** The largest view-beacon body POST /e reads (the legal body is under 200 bytes). */
export const BEACON_MAX_BYTES = 1024;
/** How many pointer records the Worker walks, newest first, looking for a valid one before it answers 503. */
export const MAX_RECORD_WALK = 10;

/** @param {string} app @param {string} commit */
export const bundleKey = (app, commit) => `${app}/v/${commit}/bundle.json`;
/** @param {string} app @param {string} sha8 */
export const imageKey = (app, sha8) => `${app}/img/${sha8}.webp`;
/** R-111. @param {string} app @param {string} sha8 @param {"mp4" | "vtt" | "webp"} ext */
export const videoKey = (app, sha8, ext) => `${app}/video/${sha8}.${ext}`;
/** The prefix every pointer record of `app` lives under. @param {string} app */
export const recordPrefix = (app) => `${app}/pointers/`;

/**
 * `<app>/pointers/<13-digit RECORD_TIME_MAX − ms>-<commit>.json`. R2 lists keys ascending, so the first key under the
 * prefix is the newest commitTime; equal times fall back to the commit string, ascending (R-30 tie-break).
 * Throws on a time outside 1970…2286 or a bad commit: a key must never be built from a bad value.
 * @param {string} app @param {string} commitTime ISO @param {string} commit
 */
export function recordKey(app, commitTime, commit) {
  const ms = Date.parse(commitTime);
  if (!Number.isInteger(ms) || ms < 0 || ms > RECORD_TIME_MAX) throw new Error(`recordKey: commitTime ${commitTime} is not a usable time`);
  if (!COMMIT.test(commit)) throw new Error(`recordKey: ${commit} is not a 40-hex commit`);
  return `${recordPrefix(app)}${String(RECORD_TIME_MAX - ms).padStart(13, "0")}-${commit}.json`;
}

const RECORD_KEY = /^([a-z0-9]+(?:-[a-z0-9]+)*)\/pointers\/(\d{13})-([0-9a-f]{40})\.json$/;

/**
 * The app, commitTime (ms) and commit a record key names; null when the key isn't a record key.
 * @param {string} key @returns {{ app: string, ms: number, commit: string } | null}
 */
export function parseRecordKey(key) {
  const m = RECORD_KEY.exec(key);
  if (!m || !m[1] || !m[2] || !m[3]) return null;
  return { app: m[1], ms: RECORD_TIME_MAX - Number(m[2]), commit: m[3] };
}
