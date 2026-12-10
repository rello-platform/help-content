// The ONE pointer validator (R-30, HA-101), used by scripts/publish-ci.mjs before it writes a pointer record and by
// the Worker before it serves one. A pointer is valid only when it is exactly the HelpPointer shape the build writes
// (src/types.ts; scripts/build.ts writeBuild): no field missing, none extra, each of the right form, and its bundlePath
// the bundle key for its own app and commit. Anything partial or wrong is invalid: the Worker skips it, publish-ci
// refuses it.
import { HELP_BUNDLE_SCHEMA_VERSION } from "../dist/types.js";
import { APP_KEY, COMMIT, bundleKey, parseRecordKey } from "./paths.mjs";

/** Every field of a pointer, in the build's order. */
export const POINTER_FIELDS = Object.freeze(["schemaVersion", "app", "commit", "commitTime", "builtAt", "bundlePath", "bundleSha256", "articleCount"]);

const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;
const SHA256 = /^[0-9a-f]{64}$/;

/** @param {unknown} v */
const isIso = (v) => typeof v === "string" && ISO_UTC.test(v) && !Number.isNaN(Date.parse(v));

/**
 * @typedef {{ schemaVersion: 1, app: string, commit: string, commitTime: string, builtAt: string, bundlePath: string,
 *   bundleSha256: string, articleCount: number }} Pointer
 * @param {unknown} value a parsed pointer @param {string} app the app it must belong to
 * @returns {{ ok: true, pointer: Pointer } | { ok: false, reason: string }}
 */
export function validatePointer(value, app) {
  if (!APP_KEY.test(app)) return { ok: false, reason: `"${app}" is not an app key` };
  if (value === null || typeof value !== "object" || Array.isArray(value)) return { ok: false, reason: "not a JSON object" };
  const p = /** @type {Record<string, unknown>} */ (value);
  const keys = Object.keys(p);
  const missing = POINTER_FIELDS.filter((k) => !keys.includes(k));
  if (missing.length > 0) return { ok: false, reason: `missing ${missing.join(", ")}` };
  const extra = keys.filter((k) => !POINTER_FIELDS.includes(k));
  if (extra.length > 0) return { ok: false, reason: `unknown field ${extra.join(", ")}` };
  if (p.schemaVersion !== HELP_BUNDLE_SCHEMA_VERSION) return { ok: false, reason: `schemaVersion is ${JSON.stringify(p.schemaVersion)}, not ${HELP_BUNDLE_SCHEMA_VERSION}` };
  if (p.app !== app) return { ok: false, reason: `app is ${JSON.stringify(p.app)}, not ${app}` };
  if (typeof p.commit !== "string" || !COMMIT.test(p.commit)) return { ok: false, reason: "commit is not 40 hex" };
  if (!isIso(p.commitTime)) return { ok: false, reason: "commitTime is not an ISO UTC time" };
  if (!isIso(p.builtAt)) return { ok: false, reason: "builtAt is not an ISO UTC time" };
  const expected = `/${bundleKey(app, p.commit)}`;
  if (p.bundlePath !== expected) return { ok: false, reason: `bundlePath is ${JSON.stringify(p.bundlePath)}, not ${expected}` };
  if (typeof p.bundleSha256 !== "string" || !SHA256.test(p.bundleSha256)) return { ok: false, reason: "bundleSha256 is not 64 hex" };
  if (typeof p.articleCount !== "number" || !Number.isInteger(p.articleCount) || p.articleCount < 0) return { ok: false, reason: "articleCount is not a whole number ≥ 0" };
  return { ok: true, pointer: /** @type {Pointer} */ (/** @type {unknown} */ (p)) };
}

/**
 * A pointer record as stored in R2: its key must be a record key of `app`, its text a valid pointer, and the key's
 * commit and commitTime must be the pointer's own (so the newest-first order can't lie about what it holds).
 * @param {string} key @param {string} text @param {string} app
 * @returns {{ ok: true, pointer: Pointer } | { ok: false, reason: string }}
 */
export function validateRecord(key, text, app) {
  const k = parseRecordKey(key);
  if (!k || k.app !== app) return { ok: false, reason: `${key} is not a pointer record key for ${app}` };
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, reason: `${key} is not JSON` };
  }
  const v = validatePointer(parsed, app);
  if (!v.ok) return { ok: false, reason: `${key}: ${v.reason}` };
  if (v.pointer.commit !== k.commit || Date.parse(v.pointer.commitTime) !== k.ms) {
    return { ok: false, reason: `${key} names ${k.commit} at ${new Date(k.ms).toISOString()}, but holds ${v.pointer.commit} at ${v.pointer.commitTime}` };
  }
  return v;
}
