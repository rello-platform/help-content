/**
 * The screenshot runner (unit P-9, platform spec §4.6; R-7, R-14 D-3/D-4, R-15 G-5, R-27).
 *
 * It shoots an app running on the operator's own machine against a demo database branch, never production:
 *   1. The base URL must be localhost or 127.0.0.1 (the port comes from the shot list), and the app's mode probe must
 *      answer 200 naming a Neon branch (`helpShoot.dbBranch`). Anything else is refused before a browser starts.
 *   2. The mode line is the first line of every run that shoots:
 *      `SHOOT app=<app> base=<base> db=<branch> branch-expires=<ISO|not-given> mode=demo-branch`.
 *   3. Each shot runs in a fresh browser context per width. Every request that is not a GET is aborted in the
 *      browser, so a click can never write; the one exception is a POST to a path the shot list names in `allowPost`
 *      (R-89: a dev-only stand-in the app answers in a shoot), on the probed origin, matched exactly, never redirected.
 *      A shot's `allowRequest` (R-97, R-99) lets out one named PATCH or POST the same way, during that shot only.
 *      Every request to any other origin is aborted, with one exception (R-95 A-2, R-101): the list's one extra origin
 *      (`https://localhost:<port>`, the local app the screen frames), and only GETs to it, only while capturing a shot
 *      that names it (`extraOrigin`), only in an `--https` run.
 *      Every selector in the list's `hide`, and in the shot's own `hide` (R-103), is hidden (visibility only) before the
 *      capture. Markers are read from their targets' boxes as fractions of the desktop picture (nothing is drawn into
 *      pixels). Every `[data-help-mask]` element (rate, date, count, time) and every
 *      selector in the shot's `mask` is painted as a flat token-coloured box before the capture, under anything
 *      that opens over it.
 *   4. Pictures are WebP quality 80 (Chromium's own encoder), 2× for desktop and 3× for phone, named
 *      `<shotId>.<width>.<sha8>.webp`. Each is compared with the committed one (pixelmatch, threshold 0.1): over 2 %
 *      of pixels changed writes the new picture and lists it in needs-a-look.json; 2 % or less keeps the old file,
 *      unless a marker moved (then the picture is rewritten so picture and markers agree, and it is not listed) or its
 *      covers aren't the ones remembered for the old file in covers.json (prompt 365, 401: written however small the
 *      change; not listed).
 *      The run says of each picture "written" or "kept, N % changed".
 *   5. A shot that fails (a marker target matching 0 or 2+ elements, a step that times out) keeps its old pictures
 *      and manifest entry. Files the manifest no longer names are deleted.
 *
 * A list that names `localRun` (prompt 345) is shot from a local demo run instead of a demo branch: scripts/shoot-local.ts
 * holds what differs (who answers the probe, how a persona signs in). Every refusal above holds for it too.
 *
 * It never creates or deletes a database branch, never signs in to production, and never runs on a timer: the
 * branch id is only printed. Its output is a normal pull request to this repo (R-30).
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import pixelmatch from "pixelmatch";
import { chromium, type APIResponse, type Browser, type BrowserContext, type Frame, type Locator, type Page, type Request, type Route } from "playwright";
import { GUIDE_PICTURE_WIDTH, OUTLINE_BORDER, OUTLINE_CLEARANCE, outlinesClearOf } from "../src/build/outlines.js";
import { SHOT_ID_PATTERN, validateMarkers } from "../src/schema.js";
import type { HelpFrameRole, HelpFrameTarget, HelpMarker, HelpShot, HelpShotList, HelpShotStep, HelpShotWidthName } from "../src/types.js";
import { drawnPage, type DrawnWindow } from "./drawn-page.js";
import { writeNeedsALook, type NeedsALookEntry } from "./needs-a-look.js";
import type { Answers } from "./record-answers.js";
import { checkLocalProbe, LOCAL_PERSONA, localProbeUrl, localRunErrors, localRunOf, madeUpAnswer, markRoleTargets, phoneOnlyPlace, pickFile, placeInView, placeStep, placeStepOk, readSession, servedBy, shotForWidth, uploadStep, uploadStepOk, type SessionState } from "./shoot-local.js";

// ─── Settings (spec §4.6) ────────────────────────────────────────────────────────────────────────────────────────

/** pixelmatch's per-pixel colour threshold. */
export const DIFF_THRESHOLD = 0.1;
/** Above this share of changed pixels a shot is written and listed in needs-a-look.json; at or below, the old file stays. */
export const CHANGED_A_LOT = 0.02;
export const WEBP_QUALITY = 0.8;
/** R-89: an `allowPost` path: a plain dev-only app path, no query, no fragment, no percent-encoding. */
const ALLOW_POST_PATH = /^\/api\/dev\/[A-Za-z0-9_\-.\/]*[A-Za-z0-9_\-]$/;

/** R-97: a shot's `allowRequest` path: ALLOW_POST_PATH's character rule, for any app route under /api/. */
const ALLOW_REQUEST_PATH = /^\/api\/[A-Za-z0-9_\-.\/]*[A-Za-z0-9_\-]$/;
/** R-97, R-99: the methods a shot's `allowRequest` may name, exactly as written (PUT, DELETE and lowercase are refused). */
const ALLOW_REQUEST_METHODS: readonly string[] = ["PATCH", "POST"];
const isPlainPath = (path: unknown, rule: RegExp): boolean => typeof path === "string" && rule.test(path) && !path.split("/").some((seg) => seg === "." || seg === "..");

/**
 * The path of a URL on the probed origin with no query and no fragment, or null. HA-861: the raw string is checked, not
 * `search`/`hash`: `new URL()` turns an empty "?" or "#" into an empty one, and a request that keeps its "?" is not the
 * named path.
 */
function barePath(url: string, probedOrigin: string): string | null {
  if (url.includes("?") || url.includes("#")) return null;
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  return u.origin === probedOrigin ? u.pathname : null;
}

/** R-89: true only for a URL on the probed origin whose bare path the list's `allowPost` names exactly. */
export function allowedPost(list: Pick<HelpShotList, "allowPost">, url: string, probedOrigin: string): boolean {
  const path = barePath(url, probedOrigin);
  return path !== null && (list.allowPost?.includes(path) ?? false);
}

/** R-97: true only for the method and the exact bare path the shot being captured names, on the probed origin. */
export function allowedRequest(shot: Pick<HelpShot, "allowRequest">, method: string, url: string, probedOrigin: string): boolean {
  const named = shot.allowRequest;
  return named !== undefined && method === named.method && barePath(url, probedOrigin) === named.path;
}
/**
 * R-95 A-2 (R-101): the one extra origin a list may name, exactly as written: https, the host localhost, an explicit
 * port with no leading zero, and nothing after it (no path, not even "/", no query, no fragment, no credentials).
 */
const EXTRA_ORIGIN = /^https:\/\/localhost:([1-9][0-9]{0,4})$/;

/** Why `origin` can't be the list's extra origin, or null when it can. `appPort` is the list's own port. */
function extraOriginProblem(origin: unknown, appPort: unknown): string | null {
  const m = typeof origin === "string" ? EXTRA_ORIGIN.exec(origin) : null;
  if (m === null) return `${JSON.stringify(origin)} must be https://localhost:<port>, with nothing after the port`;
  const port = Number(m[1]);
  if (port > 65_535) return `${JSON.stringify(origin)} has no port ${port}`;
  if (port === appPort) return `${JSON.stringify(origin)} is the app's own port; the extra origin is another app`;
  return null;
}

/** R-95 A-2: the list's extra origin and every shot's `extraOrigin`, checked once for validateShotList and runShoot. */
function extraOriginErrors(list: Record<string, unknown>, shots: unknown[]): string[] {
  const errors: string[] = [];
  const named = list.extraOrigins;
  let origin: string | null = null;
  if (named !== undefined) {
    if (!Array.isArray(named) || named.length !== 1) errors.push("extraOrigins: must be a list of exactly one https://localhost:<port>, or left out");
    else {
      const why = extraOriginProblem(named[0], list.port);
      if (why !== null) errors.push(`extraOrigins[0]: ${why}`);
      else origin = named[0] as string;
    }
  }
  shots.forEach((s, i) => {
    if (!isObj(s) || s.extraOrigin === undefined) return;
    if (origin === null || s.extraOrigin !== origin) {
      errors.push(`shots[${i}].extraOrigin: ${JSON.stringify(s.extraOrigin)} must be the list's extraOrigins entry${origin === null ? " (the list names none)" : ` (${origin})`}`);
    }
  });
  return errors;
}

/**
 * R-95 A-2 (R-101): what the runner does with a request that is not on the probed origin. "get": a GET to the extra
 * origin the shot being captured names (and the list names): let out. "refused-method": any other method to it,
 * Home Scout's autosave PUT included: aborted. null: not that origin, or the shot names none: aborted as today.
 */
export function extraOriginVerdict(list: Pick<HelpShotList, "extraOrigins">, shot: Pick<HelpShot, "extraOrigin">, method: string, url: string): "get" | "refused-method" | null {
  const named = shot.extraOrigin;
  if (named === undefined || !(list.extraOrigins ?? []).includes(named)) return null;
  let origin: string;
  try {
    origin = new URL(url).origin;
  } catch {
    return null;
  }
  if (origin !== named) return null;
  return method === "GET" ? "get" : "refused-method";
}

/** R-95 A-2: a frame step's `frame`: an iframe's title, as plain words (no quote or backslash, so it can sit in a selector). */
const FRAME_TITLE = /^[A-Za-z0-9][A-Za-z0-9 &'.,:()\-]{0,79}$/;
/** R-95 A-2: the roles a frame target may name (src/types.ts HelpFrameRole). */
const FRAME_ROLES: readonly HelpFrameRole[] = ["button", "link", "tab", "heading", "checkbox", "radio", "textbox", "status"];
const FRAME_TEXT_MAX = 120;

export const SHOT_SCALE: Record<HelpShotWidthName, number> = { desktop: 2, phone: 3 };
/** The mask kinds apps declare with `data-help-mask` (R-27). The runner masks every `[data-help-mask]`, these and any other. */
export const MASK_KINDS = ["rate", "date", "count", "time", "price"] as const;
export const MASK_EVERY_KIND = "[data-help-mask]";
/** A marker that moved more than this (a fraction of the picture) means the old picture no longer matches its markers. */
export const MARKER_MOVED = 0.005;
const WIDTH_NAMES: readonly HelpShotWidthName[] = ["desktop", "phone"];
const PROBE_TIMEOUT_MS = 5_000;
const STEP_TIMEOUT_MS = 15_000;
/**
 * R-49: the longest the runner waits for a page to settle before it captures. A page that has not settled by then
 * fails the shot as "never settled": a loading state is never captured.
 */
export const SETTLE_TIMEOUT_MS = 20_000;
/** Settled = no request in flight for this long, and no loading indicator on the page. */
export const SETTLE_QUIET_MS = 500;
const SETTLE_POLL_MS = 100;
/** Room left above a target scrolled into view, so a sticky header does not cover it (when the view has the room). */
const SCROLL_HEADROOM_PX = 80;
/** R-104: a frame scrollTo with align "end" leaves this much of the frame's view below its target. */
const SCROLL_END_MARGIN_PX = 24;
/** The mask box's colour: the page's --neutral-200 design token, or its documented value. */
const MASK_TOKEN = "--neutral-200";
const MASK_FALLBACK = "#E5E7EB";
const APP_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const BRANCH_PATTERN = /^br-[a-z0-9-]+$/;
const PERSONA_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// ─── Types ───────────────────────────────────────────────────────────────────────────────────────────────────────

export interface ShootOptions {
  /** The repo root: pictures go to `<root>/images/<app>/`. */
  root: string;
  list: HelpShotList;
  /** Shoot just this shot id. */
  only?: string;
  /** The Neon branch the operator says the app runs on; refused when the mode probe names another. Only printed. */
  dbBranch?: string;
  /** When that branch expires (ISO), printed in the mode line. */
  branchExpires?: string;
  /**
   * R-95 A-2: the app runs on local https (PathfinderPro's `run-local.sh --home-scout`): the base becomes
   * https://<host>:<port>, and only then are the shots that name the extra origin shot.
   */
  https?: boolean;
  /** Prompt 345, a list with `localRun` only: the folder the local demo writes its sign-in files to. */
  sessions?: string;
  /** Prompt 354: the shot ids of the app's other lists. A full run leaves their manifest entries and pictures alone. */
  otherShots?: readonly string[];
  /** Shot id → slugs of the articles that use it, for needs-a-look.json. */
  articleUses?: Record<string, string[]>;
  fetch?: typeof fetch;
  /**
   * How Chromium starts; default `chromium.launch()`. Tests only: the guard tests pass a flag so a loopback second app
   * is reachable the way a public origin would be (Chromium's local-network check otherwise blocks some hops first).
   */
  launch?: () => Promise<Browser>;
  now?: () => Date;
  log?: (line: string) => void;
  /** R-49: how long a page may take to settle before the shot fails as "never settled"; default SETTLE_TIMEOUT_MS. */
  settleTimeoutMs?: number;
}

export interface ShootRun {
  code: 0 | 1;
  /** Why the run refused to start, or null. */
  refused: string | null;
  modeLine: string | null;
  /** Shot ids that were shot (their pictures written or kept). */
  shot: string[];
  failed: { id: string; reason: string }[];
  skipped: { id: string; reason: string }[];
  /** Every request the fence stopped, as "<METHOD> <address>", without the query (HA-1711). */
  aborted: string[];
  /** Every non-GET let through, as "<METHOD> <url>": a POST in the list's `allowPost` (R-89) or a shot's `allowRequest` (R-97). */
  allowed: string[];
  /** R-95 A-2: every GET let out to the extra origin, as "GET <url> (<shotId> <width>)". */
  extraGets: string[];
  needsALook: NeedsALookEntry[];
  /** Picture files deleted because the manifest no longer names them. */
  deleted: string[];
  /** "<shotId>.<width>" → share of pixels changed against the committed picture (0–1), or null when there was none. */
  diffs: Record<string, number | null>;
}

export interface ShootArgs {
  app: string;
  only?: string;
  dbBranch?: string;
  branchExpires?: string;
  /** R-95 A-2: `--https` (no value). */
  https?: boolean;
  /** Prompt 345: `--sessions <folder>`, for a list with `localRun`. */
  sessions?: string;
  /** Prompt 354: `--from <other app>`, the app's second list, `shots/<app>.<other app>.shots.ts`. */
  from?: string;
}

export type Checked<T> = { ok: true; value: T } | { ok: false; errors: string[] };

/** One picture as `images/<app>/manifest.json` stores it: the file name and its pixel size. */
export interface ManifestVariant {
  file: string;
  w: number;
  h: number;
}

/** One shot in `images/<app>/manifest.json`; the build reads it (scripts/build.ts readManifest). */
export interface ManifestEntry {
  alt: string;
  shotAt: string | null;
  markers: HelpMarker[];
  desktop: ManifestVariant;
  phone?: ManifestVariant;
}

export class ShotFailure extends Error {}

const message = (err: unknown): string => (err instanceof Error ? err.message : String(err)).split("\n")[0] ?? "";
/** An error's message with its cause: Node's fetch says only "fetch failed" and keeps the reason (ECONNREFUSED, ECONNRESET, ...) in `cause`. */
const withCause = (err: unknown): string => {
  const said = message(err);
  const cause = err instanceof Error ? err.cause : undefined;
  if (cause === undefined) return said;
  const code = (cause as { code?: unknown } | null)?.code;
  if (typeof code !== "string" || code === "") {
    const why = message(cause);
    return why ? `${said}: ${why}` : said;
  }
  // The whole name: a code that only stands inside a longer one (ERR_SOCKET_CLOSED in …_BEFORE_CONNECTION) is another code.
  const name = code.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![A-Za-z0-9_])${name}(?![A-Za-z0-9_])`).test(said) ? said : `${said}: ${code}`;
};
const round4 = (v: number): number => Math.round(v * 10_000) / 10_000;

// ─── Arguments and the shot list ─────────────────────────────────────────────────────────────────────────────────

const FLAGS: Record<string, keyof ShootArgs> = { "--app": "app", "--only": "only", "--db-branch": "dbBranch", "--branch-expires": "branchExpires", "--sessions": "sessions", "--from": "from" };

export function parseShootArgs(argv: string[]): Checked<ShootArgs> {
  const errors: string[] = [];
  const seen: Partial<Record<keyof ShootArgs, string>> = {};
  let https = false;
  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i] ?? "";
    // R-95 A-2: the one flag with no value.
    if (flag === "--https") {
      if (https) errors.push("--https is given twice");
      https = true;
      continue;
    }
    const key = FLAGS[flag];
    if (!key) {
      errors.push(`unknown argument ${JSON.stringify(flag)}`);
      continue;
    }
    const value = argv[i + 1];
    if (value === undefined || value.startsWith("--")) {
      errors.push(`${flag} needs a value`);
      continue;
    }
    if (seen[key] !== undefined) errors.push(`${flag} is given twice`);
    seen[key] = value;
    i += 1;
  }
  if (seen.app === undefined) errors.push("--app <app> is required");
  else if (!APP_PATTERN.test(seen.app)) errors.push(`--app ${JSON.stringify(seen.app)} is not an app slug`);
  if (seen.from !== undefined && !APP_PATTERN.test(seen.from)) errors.push(`--from ${JSON.stringify(seen.from)} is not an app slug`);
  if (seen.only !== undefined && !SHOT_ID_PATTERN.test(seen.only)) errors.push(`--only ${JSON.stringify(seen.only)} is not a shot id`);
  if (seen.dbBranch !== undefined && !BRANCH_PATTERN.test(seen.dbBranch)) errors.push(`--db-branch ${JSON.stringify(seen.dbBranch)} is not a Neon branch id (br-…)`);
  let branchExpires: string | undefined;
  if (seen.branchExpires !== undefined) {
    const t = Date.parse(seen.branchExpires);
    if (Number.isNaN(t)) errors.push(`--branch-expires ${JSON.stringify(seen.branchExpires)} is not an ISO time`);
    else branchExpires = new Date(t).toISOString();
  }
  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      app: seen.app ?? "",
      ...(seen.only !== undefined ? { only: seen.only } : {}),
      ...(seen.dbBranch !== undefined ? { dbBranch: seen.dbBranch } : {}),
      ...(branchExpires !== undefined ? { branchExpires } : {}),
      ...(https ? { https: true } : {}),
      ...(seen.sessions !== undefined ? { sessions: seen.sessions } : {}),
      ...(seen.from !== undefined ? { from: seen.from } : {}),
    },
  };
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const nonEmpty = (v: unknown): v is string => typeof v === "string" && v.trim() !== "";

function onlyKeys(o: Record<string, unknown>, keys: readonly string[], path: string, errors: string[]): void {
  for (const k of Object.keys(o)) if (!keys.includes(k)) errors.push(`${path}: unknown key ${JSON.stringify(k)}`);
}

/** R-95 A-2: a frame target, `{ text }` or `{ role, name }`, each matched exactly. */
function frameTargetOk(t: unknown): t is HelpFrameTarget {
  if (!isObj(t)) return false;
  const keys = Object.keys(t).sort().join(",");
  const words = (v: unknown): boolean => nonEmpty(v) && v.length <= FRAME_TEXT_MAX;
  if (keys === "text") return words(t.text);
  if (keys === "name,role") return FRAME_ROLES.includes(t.role as HelpFrameRole) && words(t.name);
  return false;
}

function checkStep(step: unknown, path: string, errors: string[], local = false): void {
  const shape = `${path}: must be { click } | { waitFor } | { fill, value } | { select, value } | { press }, each a non-empty string`;
  if (!isObj(step)) return void errors.push(shape);
  // Prompt 345: a local run's shot may pick a made-up picture from shots/ (the crop window opens on one).
  if (local && uploadStep(step)) return void (uploadStepOk(step) ? null : errors.push(`${path}: must be { upload: <the control>, file: "shots/….png|jpg" }`));
  // Prompt 354: and may say where in the view something goes, so that a sticky header doesn't cover it.
  if (placeStep(step) && (local || phoneOnlyPlace(step))) return void (placeStepOk(step) ? null : errors.push(`${path}: must be { place: <the element>, top: { phone: <px>${local ? ", desktop?: <px>" : ""} } }`));
  const keys = Object.keys(step).sort().join(",");
  // R-95 A-2: a click or a wait inside the iframe whose title is `frame`, at a target the reader sees.
  if ("frame" in step) {
    const frameShape = `${path}: a frame step must be { frame, click }, { frame, waitFor } or { frame, scrollTo } (align "end" allowed on scrollTo only): frame an iframe title (letters, digits, spaces, & ' . , : ( ) -; at most 80), the target { text } or { role: ${FRAME_ROLES.join("|")}, name } (at most ${FRAME_TEXT_MAX} characters, matched exactly)`;
    const scroll = keys === "frame,scrollTo" || (keys === "align,frame,scrollTo" && step.align === "end");
    const verb = keys === "click,frame" ? step.click : keys === "frame,waitFor" ? step.waitFor : scroll ? step.scrollTo : undefined;
    if (typeof step.frame !== "string" || !FRAME_TITLE.test(step.frame) || !frameTargetOk(verb)) errors.push(frameShape);
    return;
  }
  if (keys === "click" || keys === "waitFor" || keys === "press") {
    if (!nonEmpty(Object.values(step)[0])) errors.push(shape);
    return;
  }
  if (keys === "fill,value" && nonEmpty(step.fill) && typeof step.value === "string") return;
  if (keys === "select,value" && nonEmpty(step.select) && nonEmpty(step.value)) return;
  errors.push(shape);
}

/** Checks `shots/<app>.shots.ts`'s default export at run time (it is typed `satisfies HelpShotList`, but a type is no check). */
export function validateShotList(raw: unknown, app: string): Checked<HelpShotList> {
  const errors: string[] = [];
  if (!isObj(raw)) return { ok: false, errors: ["the shot list must be an object (export default { … } satisfies HelpShotList)"] };
  onlyKeys(raw, ["app", "baseUrl", "port", "modeProbePath", "signInPath", "widths", "personas", "shots", "allowPost", "hide", "extraOrigins", "localRun"], "(list)", errors);
  const local = raw.localRun !== undefined;
  errors.push(...localRunErrors(raw));
  // R-95 A-2 (R-101): one extra local https origin, named by the shots that frame it.
  errors.push(...extraOriginErrors(raw, Array.isArray(raw.shots) ? raw.shots : []));
  // R-89: the POST paths the runner lets through. Plain dev-only paths, exact, so a list can't open the app's writes.
  if (raw.allowPost !== undefined) {
    const a = raw.allowPost;
    if (!Array.isArray(a) || a.length === 0 || a.length > 4) errors.push("allowPost: must be a list of 1 to 4 app paths, or left out");
    else {
      a.forEach((path: unknown, i: number) => {
        if (!isPlainPath(path, ALLOW_POST_PATH)) {
          errors.push(`allowPost[${i}]: ${JSON.stringify(path)} must be a plain /api/dev/… path (letters, digits, - _ . /; no query, no dot segment)`);
        }
      });
      if (new Set(a).size !== a.length) errors.push("allowPost: names a path twice");
    }
  }
  if (raw.hide !== undefined) {
    if (!Array.isArray(raw.hide) || raw.hide.length === 0) errors.push("hide: must be a list of CSS selectors, or left out");
    else raw.hide.forEach((sel: unknown, i: number) => void (nonEmpty(sel) ? null : errors.push(`hide[${i}]: must be a CSS selector`)));
  }
  if (raw.app !== app) errors.push(`app: is ${JSON.stringify(raw.app)}, the run is for ${app}`);
  if (!nonEmpty(raw.baseUrl)) errors.push("baseUrl: must be a URL such as http://localhost");
  if (typeof raw.port !== "number" || !Number.isInteger(raw.port) || raw.port < 1 || raw.port > 65_535) errors.push("port: must be a whole number from 1 to 65535");
  if (typeof raw.modeProbePath !== "string" || !raw.modeProbePath.startsWith("/") || raw.modeProbePath.startsWith("//")) errors.push("modeProbePath: must be an app path such as /api/dev/help-shoot-mode");
  if (raw.signInPath !== null && (typeof raw.signInPath !== "string" || !raw.signInPath.startsWith("/") || raw.signInPath.startsWith("//") || raw.signInPath.includes("?"))) {
    errors.push("signInPath: must be null or an app path with no query (the runner adds ?persona=)");
  }
  const widths = raw.widths;
  if (!isObj(widths)) errors.push("widths: must be { desktop: { width, height }, phone: { width, height } }");
  else {
    onlyKeys(widths, WIDTH_NAMES, "widths", errors);
    for (const name of WIDTH_NAMES) {
      const w = widths[name];
      const ok = (n: unknown) => typeof n === "number" && Number.isInteger(n) && n >= 200 && n <= 4_000;
      if (!isObj(w) || !ok(w.width) || !ok(w.height) || Object.keys(w).length !== 2) errors.push(`widths.${name}: must be { width, height }, whole numbers from 200 to 4000`);
    }
  }
  const personas = raw.personas;
  if (!isObj(personas) || Object.keys(personas).length === 0) errors.push("personas: must map at least one persona key to its sign-in value");
  else for (const [k, v] of Object.entries(personas)) if (typeof v !== "string" || !(local ? LOCAL_PERSONA : PERSONA_PATTERN).test(v)) errors.push(`personas.${k}: must be a lowercase-hyphen persona value`);
  if (!Array.isArray(raw.shots) || raw.shots.length === 0) errors.push("shots: must be a list of at least one shot");
  else {
    const ids = new Set<string>();
    raw.shots.forEach((s: unknown, i: number) => {
      const p = `shots[${i}]`;
      if (!isObj(s)) return void errors.push(`${p}: must be { id, persona, path, steps, alt, markers, mask, widths, height?, allowRequest?, extraOrigin? }`);
      onlyKeys(s, ["id", "persona", "path", "steps", "alt", "markers", "mask", "widths", "height", "allowRequest", "extraOrigin", "hide", ...(local ? ["answer", "phoneMarks"] : [])], p, errors);
      // R-103: the shot's own hide list, checked as the list's is.
      if (s.hide !== undefined) {
        if (!Array.isArray(s.hide) || s.hide.length === 0) errors.push(`${p}.hide: must be a list of CSS selectors, or left out`);
        else s.hide.forEach((sel: unknown, j: number) => void (nonEmpty(sel) ? null : errors.push(`${p}.hide[${j}]: must be a CSS selector`)));
      }
      // R-97, R-99: one named PATCH or POST this shot alone may send. An object, not a list, so a shot can't name two.
      if (s.allowRequest !== undefined) {
        const r = s.allowRequest;
        if (!isObj(r)) errors.push(`${p}.allowRequest: must be { method: "PATCH" | "POST", path }, or left out`);
        else {
          onlyKeys(r, ["method", "path"], `${p}.allowRequest`, errors);
          if (!ALLOW_REQUEST_METHODS.includes(r.method as never)) errors.push(`${p}.allowRequest.method: must be "PATCH" or "POST", not ${JSON.stringify(r.method)}`);
          if (!isPlainPath(r.path, ALLOW_REQUEST_PATH)) errors.push(`${p}.allowRequest.path: ${JSON.stringify(r.path)} must be a plain /api/… path (letters, digits, - _ . /; no query, no dot segment)`);
        }
      }
      // R-59: a shot's own viewport height, per width, for a target taller than the list's view (the app never changes
      // for a picture). Whole CSS px, 1 to 4000.
      if (s.height !== undefined) {
        const h = s.height;
        const fine = (n: unknown) => typeof n === "number" && Number.isInteger(n) && n > 0 && n <= 4_000;
        if (!isObj(h) || Object.keys(h).length === 0) errors.push(`${p}.height: must be { desktop?, phone? }, naming at least one`);
        else {
          onlyKeys(h, WIDTH_NAMES, `${p}.height`, errors);
          for (const name of WIDTH_NAMES) if (name in h && !fine(h[name])) errors.push(`${p}.height.${name}: must be a whole number of CSS px from 1 to 4000, not ${typeof h[name] === "number" ? String(h[name]) : JSON.stringify(h[name])}`);
        }
      }
      if (typeof s.id !== "string" || !SHOT_ID_PATTERN.test(s.id)) errors.push(`${p}.id: ${JSON.stringify(s.id)} is not a shot id (e.g. pfp.account-menu.open)`);
      else if (ids.has(s.id)) errors.push(`${p}.id: duplicate shot id ${s.id}`);
      else ids.add(s.id);
      if (typeof s.persona !== "string" || !isObj(personas) || !(s.persona in personas)) errors.push(`${p}.persona: ${JSON.stringify(s.persona)} is not a key of personas`);
      if (typeof s.path !== "string" || !s.path.startsWith("/") || s.path.startsWith("//")) errors.push(`${p}.path: must be an app path`);
      if (!Array.isArray(s.steps)) errors.push(`${p}.steps: must be a list (empty when the screen needs none)`);
      else s.steps.forEach((step: unknown, j: number) => checkStep(step, `${p}.steps[${j}]`, errors, local));
      if (!nonEmpty(s.alt)) errors.push(`${p}.alt: alt text is required`);
      if (!Array.isArray(s.markers)) errors.push(`${p}.markers: must be a list (empty when the shot has none)`);
      else
        s.markers.forEach((m: unknown, j: number) => {
          const mp = `${p}.markers[${j}]`;
          if (!isObj(m)) return void errors.push(`${mp}: must be { n?, kind, target, inside? }`);
          onlyKeys(m, ["n", "kind", "target", "inside"], mp, errors);
          if (m.inside !== undefined && (m.inside !== true || m.kind !== "box")) errors.push(`${mp}.inside: must be true, on a box`);
          if (m.kind !== "circle" && m.kind !== "box") errors.push(`${mp}.kind: must be circle or box`);
          if (!nonEmpty(m.target)) errors.push(`${mp}.target: must be a CSS selector`);
          if (m.n !== undefined && (typeof m.n !== "number" || !Number.isInteger(m.n) || m.n < 1 || m.n > 20)) errors.push(`${mp}.n: must be a whole number from 1 to 20`);
        });
      if (!Array.isArray(s.mask) || !s.mask.every(nonEmpty)) errors.push(`${p}.mask: must be a list of CSS selectors`);
      if (!Array.isArray(s.widths) || s.widths.length === 0 || !s.widths.every((w: unknown) => w === "desktop" || w === "phone") || new Set(s.widths).size !== s.widths.length) {
        errors.push(`${p}.widths: must list desktop and/or phone, once each`);
      } else if (!s.widths.includes("desktop")) errors.push(`${p}.widths: must include desktop (the manifest needs a desktop picture)`);
    });
  }
  return errors.length > 0 ? { ok: false, errors } : { ok: true, value: raw as unknown as HelpShotList };
}

/**
 * The base the runner may shoot: `http(s)://localhost` or `http(s)://127.0.0.1`, nothing else in the URL, joined with
 * the shot list's port. Every other host is refused (R-7: never production).
 */
export function checkBase(list: Pick<HelpShotList, "baseUrl" | "port">, opts: { https?: boolean } = {}): Checked<string> {
  let u: URL;
  try {
    u = new URL(list.baseUrl);
  } catch {
    return { ok: false, errors: [`base ${JSON.stringify(list.baseUrl)} is not a URL`] };
  }
  const why =
    u.protocol !== "http:" && u.protocol !== "https:"
      ? "is not http or https"
      : u.hostname !== "localhost" && u.hostname !== "127.0.0.1"
        ? "is not localhost or 127.0.0.1"
        : u.username || u.password
          ? "carries credentials"
          : u.port
            ? "names a port (the port comes from the shot list's port)"
            : u.pathname !== "/" || u.search || u.hash
              ? "has a path, query or hash"
              : null;
  if (why) return { ok: false, errors: [`base ${list.baseUrl} ${why}; the runner shoots only an app on this machine`] };
  if (!Number.isInteger(list.port) || list.port < 1 || list.port > 65_535) return { ok: false, errors: [`base port ${list.port} is not a port`] };
  // R-95 A-2: --https shoots the same host and port over local https.
  return { ok: true, value: `${opts.https === true ? "https:" : u.protocol}//${u.hostname}:${list.port}` };
}

// ─── The mode probe ──────────────────────────────────────────────────────────────────────────────────────────────

export type Probe = { ok: true; branch: string; persona: string | null } | { ok: false; reason: string };

export async function probeMode(
  origin: string,
  path: string,
  fetchFn: typeof fetch,
  dbBranch: string | undefined,
  check: (url: string, status: number, body: unknown) => Probe = (url, status, body) => checkProbe(url, status, body, dbBranch),
): Promise<Probe> {
  const url = `${origin}${path}`;
  const controller = new AbortController();
  // HA-160: one deadline over the whole answer, headers AND body; a stalled body is a refusal, never a wait.
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<"late">((resolve) => {
    timer = setTimeout(() => {
      resolve("late");
      controller.abort();
    }, PROBE_TIMEOUT_MS);
  });
  const late: Probe = { ok: false, reason: `the mode probe GET ${url} did not finish within ${PROBE_TIMEOUT_MS / 1000} s (headers and body); start the app on its demo branch first` };
  try {
    let res: Response;
    try {
      // Prompt 550: the probe leaves no connection behind for the next probe. A process that was held up can send on a kept
      // connection that the app has let go of (Node's server: after 6 s idle), and the question is lost (ECONNRESET).
      // Asked once: no answer is a refusal.
      const r = await Promise.race([fetchFn(url, { method: "GET", redirect: "manual", signal: controller.signal, headers: { accept: "application/json", connection: "close" } }), deadline]);
      if (r === "late") return late;
      res = r;
    } catch (err) {
      // R-95 A-2: Node trusts the app's own local certificate only when told to, for this process alone.
      const tls = url.startsWith("https:") ? "; an --https run needs the app's local CA for this process: NODE_EXTRA_CA_CERTS=<app clone>/.help-shoot-tls/ca.pem" : "";
      return { ok: false, reason: `the mode probe GET ${url} got no answer (${withCause(err)}); start the app on its demo branch first${tls}` };
    }
    let body: unknown = null;
    if (res.status === 200) {
      try {
        const b: unknown = await Promise.race([res.json() as Promise<unknown>, deadline]);
        if (b === "late") return late;
        body = b;
      } catch (err) {
        return { ok: false, reason: `the mode probe GET ${url} answered 200 with no JSON (${withCause(err)})` };
      }
    } else {
      const closing = res.body?.cancel().catch((err: unknown) => console.error(`[shoot] closing the mode probe's ${res.status} answer failed: ${message(err)}`));
      if ((await Promise.race([closing, deadline])) === "late") console.error(`[shoot] closing the mode probe's ${res.status} answer did not finish within the deadline`);
    }
    return check(url, res.status, body);
  } finally {
    clearTimeout(timer);
  }
}

/** What a run may start with: the probe's answer, each person's sign-in (a local run's only) and the end of its mode line. */
export interface Admitted {
  probe: Extract<Probe, { ok: true }>;
  /** By the value `personas` gives a persona key. null: nobody is signed in. Empty when the list names no local run. */
  sessions: ReadonlyMap<string, SessionState | null>;
  localRun: boolean;
  mode: string;
}

/**
 * What both runners, the pictures' and the videos', ask before a browser opens: the flags fit the list, the app says it is
 * its demo, and (prompt 345) a local run has a good sign-in file for every person in `personas` (keys of the list's). A
 * local run is asked on 127.0.0.1 at its own answer port. The caller has checked the list and its base address.
 */
export async function admitRun(list: HelpShotList, origin: string, opts: { dbBranch?: string; branchExpires?: string; https?: boolean; sessions?: string; fetch?: typeof fetch }, personas: readonly string[], now: () => Date): Promise<Checked<Admitted>> {
  const no = (...errors: string[]): Checked<Admitted> => ({ ok: false, errors });
  const localRun = localRunOf(list);
  if (localRun && (opts.dbBranch !== undefined || opts.branchExpires !== undefined || opts.https === true)) return no("--db-branch, --branch-expires and --https are for an app on a demo branch; this list names a local run");
  if (localRun && opts.sessions === undefined) return no("this list names a local run: --sessions <folder> must say where the demo writes its sign-in files");
  if (!localRun && opts.sessions !== undefined) return no("--sessions is for a list that names a local run");
  const probe = localRun
    ? await probeMode(localProbeUrl({ modeProbePath: "", localRun }), list.modeProbePath, opts.fetch ?? fetch, undefined, (url, status, body) => checkLocalProbe(url, status, body, { app: servedBy({ app: list.app, localRun }), port: list.port }))
    : await probeMode(origin, list.modeProbePath, opts.fetch ?? fetch, opts.dbBranch);
  if (!probe.ok) return no(probe.reason);
  const sessions = new Map<string, SessionState | null>();
  const bad: string[] = [];
  for (const persona of localRun ? new Set(personas.map((key) => list.personas[key] ?? "")) : []) {
    const r = readSession(opts.sessions ?? "", persona, now()); // the time now: the demo may have taken long to answer
    if (r.ok) sessions.set(persona, r.value);
    else bad.push(...r.errors);
  }
  if (bad.length > 0) return no(...bad);
  return { ok: true, value: { probe, sessions, localRun: localRun !== null, mode: `db=${probe.branch} branch-expires=${opts.branchExpires ?? "not-given"} mode=${localRun ? "local-demo" : "demo-branch"}` } };
}

function checkProbe(url: string, status: number, body: unknown, dbBranch: string | undefined): Probe {
  if (status >= 300 && status < 400) return { ok: false, reason: `the mode probe GET ${url} answered ${status} (a redirect); it must answer 200 itself` };
  if (status === 404) return { ok: false, reason: `the mode probe GET ${url} answered 404: the app is outside its dev guard (or has no probe), so this is not a demo branch` };
  if (status !== 200) return { ok: false, reason: `the mode probe GET ${url} answered ${status}` };
  const h = isObj(body) ? body.helpShoot : undefined;
  if (!isObj(h) || typeof h.dbBranch !== "string" || !BRANCH_PATTERN.test(h.dbBranch) || h.nodeEnv !== "development") {
    return { ok: false, reason: `the mode probe GET ${url} answered 200 without the demo branch (expected helpShoot.dbBranch br-… and nodeEnv development)` };
  }
  if (dbBranch !== undefined && dbBranch !== h.dbBranch) return { ok: false, reason: `--db-branch ${dbBranch}, but the app runs on ${h.dbBranch}` };
  return { ok: true, branch: h.dbBranch, persona: typeof h.persona === "string" ? h.persona : null };
}

// ─── Pictures: encode, decode, compare (Chromium's own WebP codec) ───────────────────────────────────────────────

/** Installed once in the codec page. A plain script, so the bundler adds nothing the browser can't run. */
const CODEC_SCRIPT = `
window.helpShotCodec = async function (b64, type, encode, quality) {
  async function toBase64(blob) {
    var url = await new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(String(reader.result)); };
      reader.onerror = function () { reject(reader.error); };
      reader.readAsDataURL(blob);
    });
    return url.slice(url.indexOf(",") + 1);
  }
  var opts = { colorSpaceConversion: "none", premultiplyAlpha: "none" };
  var input = await (await fetch("data:" + type + ";base64," + b64)).blob();
  var bitmap = await createImageBitmap(input, opts);
  var w = bitmap.width, h = bitmap.height;
  var canvas = new OffscreenCanvas(w, h);
  var g = canvas.getContext("2d", { willReadFrequently: true });
  g.drawImage(bitmap, 0, 0);
  var webp = null;
  if (encode) {
    var out = await canvas.convertToBlob({ type: "image/webp", quality: quality });
    if (out.type !== "image/webp") throw new Error("this browser has no WebP encoder (it made " + out.type + ")");
    webp = await toBase64(out);
    // Compare what readers will see: the WebP as decoded, not the lossless capture.
    bitmap = await createImageBitmap(out, opts);
    g.clearRect(0, 0, w, h);
    g.drawImage(bitmap, 0, 0);
  }
  var rgba = g.getImageData(0, 0, w, h).data;
  return { w: w, h: h, webp: webp, rgba: await toBase64(new Blob([rgba])) };
};
`;

export interface Decoded {
  w: number;
  h: number;
  rgba: Buffer;
}

export class Codec {
  private constructor(private readonly page: Page) {}

  static async open(browser: Browser): Promise<Codec> {
    const page = await (await browser.newContext()).newPage();
    await page.addScriptTag({ content: CODEC_SCRIPT });
    return new Codec(page);
  }

  private async call(bytes: Buffer, type: string, encode: boolean): Promise<{ w: number; h: number; webp: string | null; rgba: string }> {
    return this.page.evaluate(
      ([b64, t, e, q]) => (window as unknown as { helpShotCodec: (...a: unknown[]) => Promise<{ w: number; h: number; webp: string | null; rgba: string }> }).helpShotCodec(b64, t, e, q),
      [bytes.toString("base64"), type, encode, WEBP_QUALITY] as const,
    );
  }

  /** PNG capture → WebP q80 bytes, plus the WebP's own decoded pixels. */
  async encode(png: Buffer): Promise<Decoded & { webp: Buffer }> {
    const r = await this.call(png, "image/png", true);
    if (r.webp === null) throw new Error("the codec returned no WebP");
    return { w: r.w, h: r.h, webp: Buffer.from(r.webp, "base64"), rgba: Buffer.from(r.rgba, "base64") };
  }

  async decode(webp: Buffer): Promise<Decoded> {
    const r = await this.call(webp, "image/webp", false);
    return { w: r.w, h: r.h, rgba: Buffer.from(r.rgba, "base64") };
  }
}

/** The share of pixels that differ between the committed picture and the new one (pixelmatch at DIFF_THRESHOLD); 1 when the sizes differ. */
function changedShare(old: Decoded, now: Decoded): number {
  if (old.w !== now.w || old.h !== now.h) return 1;
  return pixelmatch(old.rgba, now.rgba, undefined, now.w, now.h, { threshold: DIFF_THRESHOLD }) / (now.w * now.h);
}

// ─── The covers of each picture (prompt 401) ─────────────────────────────────────────────────────────────────────

/** Where a picture's covers are, as [left, top, right, bottom] in its own pixels, and their colour. */
interface Covers {
  color: string;
  boxes: number[][];
}

/**
 * `images/<app>/covers.json`: the covers of every picture the manifest names, by picture file. A picture can't be asked where
 * it was covered: a pale figure hardly differs from its cover, and a grey panel looks like one (HA-1471, HA-1472). Only the
 * picture tool reads or writes it; the build and publish-ci don't, so no reader gets it.
 */
const coversPath = (dir: string): string => join(dir, "covers.json");

/** What is remembered. A file that can't be read, or an entry that isn't one, is a picture whose covers aren't known: it is written once. */
function readCoversFile(dir: string, log: (line: string) => void): Record<string, Covers> {
  if (!existsSync(coversPath(dir))) return {};
  try {
    const raw = JSON.parse(readFileSync(coversPath(dir), "utf8")) as unknown;
    if (!isObj(raw)) throw new Error("it is not an object");
    return raw as unknown as Record<string, Covers>;
  } catch (err) {
    log(`NOTE covers.json can't be read (${message(err)}): every picture of this run is written once`);
    return {};
  }
}

const sameCovers = (a: Covers | undefined, b: Covers): boolean => JSON.stringify(a) === JSON.stringify(b);

function writeCoversFile(dir: string, covers: Record<string, Covers>, named: ReadonlySet<string>): void {
  const lines = Object.keys(covers).filter((f) => named.has(f)).sort().map((f) => `  ${JSON.stringify(f)}: ${JSON.stringify(covers[f])}`);
  const tmp = `${coversPath(dir)}.tmp-${process.pid}`;
  writeFileSync(tmp, `{\n${lines.join(",\n")}\n}\n`);
  renameSync(tmp, coversPath(dir));
}

// ─── The manifest ────────────────────────────────────────────────────────────────────────────────────────────────

function isVariant(v: unknown): v is ManifestVariant {
  return isObj(v) && typeof v.file === "string" && /^[a-z0-9.-]+\.webp$/.test(v.file) && Number.isInteger(v.w) && Number.isInteger(v.h);
}

/** The committed manifest, or a reason it can't be read (the run then refuses rather than overwrite it). */
function readManifest(dir: string): Checked<Record<string, ManifestEntry>> {
  const file = join(dir, "manifest.json");
  if (!existsSync(file)) return { ok: true, value: {} };
  try {
    const raw = JSON.parse(readFileSync(file, "utf8")) as unknown;
    const shots = isObj(raw) ? raw.shots : undefined;
    if (!isObj(shots)) throw new Error("it has no shots object");
    for (const [id, e] of Object.entries(shots)) {
      if (!isObj(e) || !isVariant(e.desktop) || (e.phone !== undefined && !isVariant(e.phone)) || !Array.isArray(e.markers)) throw new Error(`shots.${id} is not { alt, shotAt, markers, desktop, phone? }`);
    }
    return { ok: true, value: shots as unknown as Record<string, ManifestEntry> };
  } catch (err) {
    return { ok: false, errors: [`manifest.json can't be read (${message(err)}); fix it or remove it, the runner won't overwrite it`] };
  }
}

function writeManifest(dir: string, shots: Record<string, ManifestEntry>): void {
  const sorted: Record<string, ManifestEntry> = {};
  for (const id of Object.keys(shots).sort()) {
    const e = shots[id];
    if (!e) continue;
    sorted[id] = { alt: e.alt, shotAt: e.shotAt, markers: e.markers, desktop: e.desktop, ...(e.phone ? { phone: e.phone } : {}) };
  }
  const file = join(dir, "manifest.json");
  const tmp = `${file}.tmp-${process.pid}`;
  writeFileSync(tmp, `${JSON.stringify({ shots: sorted }, null, 2)}\n`);
  renameSync(tmp, file);
}

function markersMoved(a: HelpMarker[] | undefined, b: HelpMarker[]): boolean {
  if (!a || a.length !== b.length) return true;
  return a.some((m, i) => {
    const n = b[i];
    if (!n || m.kind !== n.kind || m.n !== n.n) return true;
    return [m.x - n.x, m.y - n.y, (m.w ?? 0) - (n.w ?? 0), (m.h ?? 0) - (n.h ?? 0)].some((d) => Math.abs(d) > MARKER_MOVED);
  });
}

// ─── One shot ────────────────────────────────────────────────────────────────────────────────────────────────────

/** Set on the elements a shot's own `mask` selectors match. */
const SHOT_MASK_ATTR = "data-help-shot-masked";
/** Every element the runner covers, once paintMasks has tagged the shot's own. */
const MASKED = `${MASK_EVERY_KIND}, [${SHOT_MASK_ATTR}]`;
/** Set on the elements the list's `hide` selectors (and, R-103, the shot's own) match. */
const HIDE_ATTR = "data-help-shot-hidden";

/**
 * The mask, painted by the page itself: each masked element becomes a flat box of the token colour with nothing
 * inside it showing. Painted in the element's own place in the stacking order, so a menu or dialog open over a masked
 * value stays in the picture. (Playwright's screenshot `mask` paints on top of everything, which blanked the open
 * account menu over a masked rate.) Colour and visibility only: nothing moves, so the markers read before stay true.
 * R-148: inside a drawing (SVG) CSS colours don't reach the ink (`fill`, `stroke`), so a marked element there is hidden whole.
 */
function maskStyle(color: string): string {
  const masked = MASKED;
  return [
    `:is(${masked}) { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; background: ${color} !important; border-color: ${color} !important; box-shadow: none !important; outline: none !important; }`,
    `:is(${masked}) *, :is(${masked})::before, :is(${masked})::after { visibility: hidden !important; }`,
    // HA-163: a replaced element paints its own content (a canvas bitmap, a picture, a frame, a native control) over
    // its background, so CSS colour can't cover it. The fill filter repaints the element's whole box in the token
    // colour; it stays in the element's own place, so a menu open over it still shows (R-32).
    `:is(${masked}):is(${REPLACED.join(", ")}) { filter: url(#${MASK_FILTER_ID}) !important; }`,
    `:is(${masked}):is(${IN_DRAWING}) { visibility: hidden !important; }`,
    // DISCOVERED 261211 item 5: the list's `hide` selectors (a dev tool's badge). Visibility only: nothing moves.
    `[${HIDE_ATTR}], [${HIDE_ATTR}] * { visibility: hidden !important; }`,
  ].join("\n");
}

/** Whether the mask style is in this document now: a frame that reloaded after it was painted has lost it. */
export const masksPainted = (doc: Page | Frame): Promise<boolean> => doc.evaluate((id) => document.getElementById(id) !== null, MASK_STYLE_ID);

/** Elements whose painted content CSS colour can't cover (HA-163). */
const REPLACED = ["canvas", "img", "video", "iframe", "svg", "picture", "object", "embed", "input", "textarea", "select"] as const;
/** What is inside a drawing: the drawing itself is one of REPLACED and gets the filter. */
const IN_DRAWING = "svg *";
const MASK_FILTER_ID = "help-shot-mask-fill";
const MASK_STYLE_ID = "help-shot-mask-style";

/**
 * The mask rules, put in with evaluate. Not addStyleTag: it waits for the style's load event, which never fires in a
 * frame with scripts off (PathfinderPro's signature Preview, `<iframe sandbox="" srcdoc>`), so it never returned.
 */
async function addMaskStyle(page: Page | Frame, color: string): Promise<void> {
  await page.evaluate(
    ({ id, css }) => {
      const style = document.createElement("style");
      style.id = id;
      style.textContent = css;
      (document.head ?? document.documentElement).append(style);
    },
    { id: MASK_STYLE_ID, css: maskStyle(color) },
  );
}

/** The fill filter: every pixel of the element's box (its background is the opaque token colour) becomes `color`. */
async function addMaskFilter(page: Page | Frame, color: string): Promise<void> {
  await page.evaluate(
    ({ id, fill }) => {
      const ns = "http://www.w3.org/2000/svg";
      const svg = document.createElementNS(ns, "svg");
      svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("width", "0");
      svg.setAttribute("height", "0");
      svg.setAttribute("style", "position:absolute;width:0;height:0;overflow:hidden");
      const filter = document.createElementNS(ns, "filter");
      filter.setAttribute("id", id);
      filter.setAttribute("x", "0");
      filter.setAttribute("y", "0");
      filter.setAttribute("width", "1");
      filter.setAttribute("height", "1");
      filter.setAttribute("color-interpolation-filters", "sRGB");
      const flood = document.createElementNS(ns, "feFlood");
      flood.setAttribute("flood-color", fill);
      const clip = document.createElementNS(ns, "feComposite");
      clip.setAttribute("in2", "SourceAlpha");
      clip.setAttribute("operator", "in");
      filter.append(flood, clip);
      svg.append(filter);
      document.body.append(svg);
    },
    { id: MASK_FILTER_ID, fill: color },
  );
}

interface WidthResult {
  width: HelpShotWidthName;
  picture: Decoded & { webp: Buffer };
  /** Against the committed picture; null when there is none. */
  changed: number | null;
  covers: Covers;
  /** Prompt 365, 401: the committed picture's covers are others, or aren't known; null when they are the same. */
  coverChanged: "a cover changed" | "its covers weren't known" | null;
}

interface ShotResult {
  shot: HelpShot;
  markers: HelpMarker[];
  widths: WidthResult[];
}

interface ShotContext {
  settleTimeoutMs: number;
  browser: Browser;
  codec: Codec;
  origin: string;
  list: HelpShotList;
  dir: string;
  previous: ManifestEntry | undefined;
  /** covers.json as it was before the run. */
  remembered: Record<string, Covers>;
  aborted: string[];
  allowed: string[];
  extraGets: string[];
  log: (line: string) => void;
  root: string;
}

/** The page's requests still in flight (R-49), kept by the listeners captureWidth attaches before the first navigation. */
export type InFlight = Set<Request>;

/**
 * R-49: what on the page still says it is loading, or null. An element with aria-busy="true" that is shown, or a shown
 * text that reads as a loading status ("Loading…", "Loading your lenders...": starts with "Loading", ends with an
 * ellipsis, at most 80 characters). Only the page's own markup is read; nothing is clicked.
 */
async function loadingIndicator(page: Page | Frame): Promise<string | null> {
  // No named function inside the page function: tsx's keepNames would wrap it in a __name() the page doesn't have.
  return page.evaluate(() => {
    const opts = { checkOpacity: true, checkVisibilityCSS: true };
    for (const el of document.querySelectorAll("[aria-busy='true']")) {
      if (el.checkVisibility(opts)) return `aria-busy on <${el.tagName.toLowerCase()}>`;
    }
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n !== null; n = walker.nextNode()) {
      const text = (n.nodeValue ?? "").trim();
      if (text.length > 0 && text.length <= 80 && /^loading\b.*(?:…|\.\.\.)$/i.test(text) && n.parentElement?.checkVisibility(opts)) {
        return `"${text}" on screen`;
      }
    }
    return null;
  });
}

/**
 * R-49: waits until no request has been in flight for SETTLE_QUIET_MS and nothing on the page says it is loading.
 * Past `limitMs` the shot fails as "never settled", naming what was still pending; it is never captured.
 */
export async function waitForSettled(page: Page, inFlight: InFlight, limitMs: number, after: string, frames: () => Promise<Frame[]> = async () => []): Promise<void> {
  const deadline = Date.now() + limitMs;
  let quietSince: number | null = null;
  for (;;) {
    let loading = await loadingIndicator(page);
    // R-95 A-2: the shot's frames (the extra origin's, and any it names by title) must have stopped loading too.
    for (const f of loading === null ? await frames() : []) {
      loading = await loadingIndicator(f).catch((err: unknown) => `the frame ${addressOf(f)} is still changing (${message(err)})`);
      if (loading !== null) break;
    }
    const now = Date.now();
    if (inFlight.size > 0 || loading !== null) quietSince = null;
    else if (quietSince === null) quietSince = now;
    if (quietSince !== null && now - quietSince >= SETTLE_QUIET_MS) return;
    if (now >= deadline) {
      const pending = [...inFlight].slice(0, 3).map((r) => `${r.method()} ${new URL(r.url()).pathname}`);
      const what = [
        ...(pending.length > 0 ? [`${inFlight.size} request(s) still in flight (${pending.join(", ")})`] : []),
        ...(loading !== null ? [`the page still shows a loading state: ${loading}`] : []),
      ].join("; ");
      throw new ShotFailure(`the page never settled within ${limitMs / 1000} s after ${after}: ${what || "it kept changing"}`);
    }
    await page.waitForTimeout(SETTLE_POLL_MS);
  }
}

/**
 * R-49: brings the marker targets into view before they are measured. Each target that matches exactly one element
 * is measured (the 0 / 2+ cases are readMarkers' to report). A target taller than the view, or targets that together
 * are, fail by name when `strict` (the desktop picture, where markers are measured); on the phone picture the scroll is
 * best effort. Targets already in view are left as they are.
 */
async function bringMarkersIntoView(page: Page, shot: HelpShot, size: { width: number; height: number }, strict: boolean): Promise<boolean> {
  const targets = shot.markers.map((m) => m.target);
  const r = await page.evaluate(
    // No named function inside the page function: tsx's keepNames would wrap it in a __name() the page doesn't have.
    ({ targets, viewHeight, headroom, strict }) => {
      const found: { el: Element; target: string }[] = [];
      for (const t of targets) {
        const l = document.querySelectorAll(t);
        const el = l.length === 1 ? l.item(0) : null;
        if (el !== null) found.push({ el, target: t });
      }
      let first = found[0];
      if (first === undefined) return { kind: "none" as const };
      let top = Infinity;
      let bottom = -Infinity;
      let tall: { what: string; h: number } | null = null;
      for (const o of found) {
        const r = o.el.getBoundingClientRect();
        if (r.height > viewHeight && tall === null) tall = { what: `marker target ${o.target}`, h: Math.round(r.height) };
        if (r.top < top) {
          top = r.top;
          first = o;
        }
        bottom = Math.max(bottom, r.bottom);
      }
      if (tall === null && bottom - top > viewHeight) tall = { what: `the marker targets together (${found.map((o) => o.target).join(", ")})`, h: Math.round(bottom - top) };
      if (tall !== null) {
        // R-59: on a picture whose markers are not measured (the phone), the top of what is marked is scrolled to the
        // top of the view, the same scroll as below without a step-back: a step-back would only push more of it out.
        if (!strict && Math.abs(top) >= 1) first.el.scrollIntoView({ block: "start", inline: "nearest" });
        return { kind: "tall" as const, what: tall.what, h: tall.h, scrolled: !strict };
      }
      if (top >= 0 && bottom <= viewHeight) return { kind: "in-view" as const };
      first.el.scrollIntoView({ block: "start", inline: "nearest" });
      // Measured again: at the page's end the scroll is clamped and the targets land lower than the top. Step back
      // only for the headroom still missing above them, and never by more than the room left below them.
      const shift = first.el.getBoundingClientRect().top - top;
      const back = Math.max(0, Math.min(headroom - (top + shift), viewHeight - (bottom + shift)));
      if (back > 0) window.scrollBy(0, -back);
      return { kind: "scrolled" as const };
    },
    { targets, viewHeight: size.height, headroom: SCROLL_HEADROOM_PX, strict },
  );
  if (r.kind === "tall" && strict) {
    throw new ShotFailure(`${r.what} is taller than the view (${r.h} px in a ${size.height} px view): mark a smaller part, or give the shot its own height (R-59)`);
  }
  return r.kind === "scrolled" || (r.kind === "tall" && r.scrolled);
}

async function readMarkers(page: Page, shot: HelpShot, size: { width: number; height: number }): Promise<HelpMarker[]> {
  const out: HelpMarker[] = [];
  for (const [i, m] of shot.markers.entries()) {
    const label = `marker ${m.n ?? i + 1} target ${m.target}`;
    const target = page.locator(m.target);
    const count = await target.count();
    if (count !== 1) throw new ShotFailure(`${label} matches ${count} elements (it must match exactly 1)`);
    const box = await target.boundingBox();
    if (!box || box.width <= 0 || box.height <= 0) throw new ShotFailure(`${label} is not visible`);
    // HA-164: a box is not enough; hidden by visibility or opacity (its own or an ancestor's) is not visible either.
    const shown = await target.evaluate((el) => el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }));
    if (!shown) throw new ShotFailure(`${label} is not visible`);
    const n = m.n === undefined ? {} : { n: m.n };
    if (m.kind === "circle") {
      const x = round4((box.x + box.width / 2) / size.width);
      const y = round4((box.y + box.height / 2) / size.height);
      if (x < 0 || x > 1 || y < 0 || y > 1) throw new ShotFailure(`${label} is outside the picture (add a step that brings it into view)`);
      out.push({ ...n, kind: "circle", x, y });
    } else {
      if (m.inside === true) {
        // The build moves every side out by the clearance; moved in by as much here, the outline ends on the thing's edge.
        const by = Math.min((OUTLINE_CLEARANCE * size.width) / GUIDE_PICTURE_WIDTH, box.width / 4, box.height / 4);
        box.x += by;
        box.y += by;
        box.width -= 2 * by;
        box.height -= 2 * by;
      }
      const x = round4(box.x / size.width);
      const y = round4(box.y / size.height);
      if (x < 0 || y < 0 || (box.x + box.width) / size.width > 1.0001 || (box.y + box.height) / size.height > 1.0001) {
        throw new ShotFailure(`${label} is outside the picture (add a step that brings it into view)`);
      }
      out.push({ ...n, kind: "box", x, y, w: Math.min(round4(box.width / size.width), round4(1 - x)), h: Math.min(round4(box.height / size.height), round4(1 - y)) });
    }
  }
  const checked = validateMarkers(out, "manifest.json", `shots.${shot.id}.markers`);
  if (!checked.ok) throw new ShotFailure(`the markers would not pass the build: ${checked.issues.map((i) => i.message).join("; ")}`);
  return out;
}

/**
 * Prompt 365: refuses a box whose outline, drawn as the build draws it, would run over the label of the field it marks
 * ("Day of week" was half hidden). Only a field's own label is looked at: the page ties the two together, so its place is
 * known while the page is open. Other words near a mark still need a look at the picture.
 */
async function refuseOutlinesOverLabels(page: Page, shot: HelpShot, markers: HelpMarker[], size: { width: number; height: number }): Promise<void> {
  const drawn = outlinesClearOf(markers, { w: size.width, h: size.height });
  const border = (OUTLINE_BORDER * size.width) / GUIDE_PICTURE_WIDTH;
  for (const [i, m] of shot.markers.entries()) {
    const d = drawn[i];
    if (m.kind !== "box" || d?.w === undefined || d.h === undefined) continue;
    const ring = { left: d.x * size.width, top: d.y * size.height, right: (d.x + d.w) * size.width, bottom: (d.y + d.h) * size.height };
    // No named function inside the page function (tsx's keepNames).
    const lines = await page.locator(m.target).evaluate((el) => {
      const found: { text: string; left: number; top: number; right: number; bottom: number }[] = [];
      const labels = new Set([el, ...el.querySelectorAll("input, select, textarea, button")].flatMap((f) => ("labels" in f ? [...((f as HTMLInputElement).labels ?? [])] : [])));
      for (const label of labels) {
        const own = label.getBoundingClientRect();
        // A label only a screen reader gets is 1 px big.
        if (own.width <= 1 || own.height <= 1 || !label.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
        const words = document.createTreeWalker(label, NodeFilter.SHOW_TEXT);
        for (let t = words.nextNode(); t !== null; t = words.nextNode()) {
          if ((t.textContent ?? "").trim() === "" || t.parentElement?.closest("select, textarea")) continue;
          const range = document.createRange();
          range.selectNodeContents(t);
          for (const r of range.getClientRects()) found.push({ text: (label.textContent ?? "").replace(/\s+/g, " ").trim(), left: r.left, top: r.top, right: r.right, bottom: r.bottom });
        }
      }
      return found;
    });
    for (const l of lines) {
      // A line of text is taller than its letters: about a fifth of it is empty above them, and a hair below.
      const top = l.top + (l.bottom - l.top) * 0.2;
      const bottom = l.bottom - (l.bottom - l.top) * 0.05;
      const touches = l.right > ring.left && l.left < ring.right && bottom > ring.top && top < ring.bottom;
      const within = l.left >= ring.left + border && l.right <= ring.right - border && top >= ring.top + border && bottom <= ring.bottom - border;
      if (touches && !within) throw new ShotFailure(`marker ${m.n ?? i + 1} target ${m.target}: its outline runs over the field's own label ${JSON.stringify(l.text)}; mark the element that holds both the label and the field`);
    }
  }
}

/** The most redirects one request may follow (R-39); the 11th is refused. */
export const MAX_REDIRECTS = 10;

type Walked = { first: APIResponse; last: APIResponse } | { refused: string; target: string };

/**
 * HA-230: fetches a GET and every redirect after it through the route, never letting Playwright follow, and checks each
 * Location before it is requested: on the probed origin, not seen before in this chain, and at most MAX_REDIRECTS.
 * Returns the first and the last answer, or why the chain was refused and the hop it would have requested.
 */
async function walkRedirects(route: Route, start: string, offOrigin: (url: string) => boolean): Promise<Walked> {
  const first = await route.fetch({ maxRedirects: 0 });
  let last = first;
  let at = start;
  const seen = new Set([start]);
  for (let hops = 1; ; hops++) {
    const location = last.status() >= 300 && last.status() < 400 ? last.headers()["location"] : undefined;
    if (location === undefined) return { first, last };
    let next: string;
    try {
      next = new URL(location, at).href;
    } catch {
      return { refused: `has a Location that is not a URL (${JSON.stringify(plainAddress(location))} at ${plainAddress(at)})`, target: location };
    }
    if (offOrigin(next)) return { refused: `reaches another origin than ${new URL(start).origin} at hop ${hops}`, target: next };
    if (seen.has(next)) return { refused: `loops: hop ${hops} returns to ${plainAddress(next)}`, target: next };
    if (hops > MAX_REDIRECTS) return { refused: `has more than ${MAX_REDIRECTS} redirects`, target: next };
    seen.add(next);
    at = next;
    last = await route.fetch({ url: next, maxRedirects: 0 });
  }
}

/** R-59: the viewport a shot is taken at: the list's size for the width, with the shot's own height when it sets one. */
export function shotSize(list: Pick<HelpShotList, "widths">, shot: Pick<HelpShot, "height">, width: HelpShotWidthName): { width: number; height: number } {
  const base = list.widths[width];
  return { width: base.width, height: shot.height?.[width] ?? base.height };
}

/** R-95 A-2: the one iframe whose title is `title` (FRAME_TITLE holds no quote or backslash, so it sits in the selector as is). */
export const frameSelector = (title: string): string => `iframe[title="${title}"]`;

/** R-95 A-2: a frame step's target, matched exactly; Playwright's locators are strict, so 0 or 2+ matches fail the step. */
function frameTarget(page: Page, step: Extract<HelpShotStep, { frame: string }>): Locator {
  const frame = page.frameLocator(frameSelector(step.frame));
  const t = "click" in step ? step.click : "waitFor" in step ? step.waitFor : step.scrollTo;
  return "text" in t ? frame.getByText(t.text, { exact: true }) : frame.getByRole(t.role, { name: t.name, exact: true });
}

const isFrameStep = (step: HelpShotStep): step is Extract<HelpShotStep, { frame: string }> => "frame" in step;

/**
 * R-95 A-2: the frames a shot's masks, hide list and settle check reach besides the page: every frame on the extra
 * origin the shot names, and every frame whose iframe title a step names. Other frames are left as they were.
 */
export async function shotFrames(page: Page, shot: HelpShot): Promise<Frame[]> {
  const titles = new Set(shot.steps.filter(isFrameStep).map((s) => s.frame));
  if (titles.size === 0 && shot.extraOrigin === undefined) return [];
  const out: Frame[] = [];
  for (const f of page.frames()) {
    if (f === page.mainFrame() || f.isDetached()) continue;
    let origin: string | null = null;
    try {
      origin = new URL(f.url()).origin;
    } catch {
      origin = null;
    }
    if (shot.extraOrigin !== undefined && origin === shot.extraOrigin) {
      out.push(f);
      continue;
    }
    if (titles.size === 0) continue;
    const el = await f.frameElement().catch(() => null);
    const title = el ? await el.getAttribute("title").catch(() => null) : null;
    await el?.dispose().catch((err: unknown) => console.error(`[shoot] releasing the iframe handle for ${addressOf(f)} in ${shot.id} failed: ${message(err)}`));
    if (title !== null && titles.has(title)) out.push(f);
  }
  return out;
}

/** What openFencedPage needs from a run: the browser, the probed origin, the list, and where aborted and allowed requests go. */
export type FenceContext = Pick<ShotContext, "browser" | "origin" | "list" | "aborted" | "allowed" | "extraGets" | "log"> & {
  /**
   * R-112 (video scenes only; the picture runner never sets it): let the page's own writes reach the local app it is
   * recording: any non-GET to the probed origin (checkBase: localhost or 127.0.0.1 only) and to the shot's extra origin
   * (https://localhost:<port>, the local Home Scout). Sent once, never redirected, listed in `allowed`. Every other origin
   * stays aborted, every method (R-102). `except`: app paths that stay aborted anyway (the plan's quiet beacons).
   */
  localWrites?: { except: readonly string[] };
  /** R-112 (video scenes only; the recorder passes LOCAL_COPIES): reads answered from the shot's local extra origin (localCopyUrl). */
  localCopies?: readonly LocalCopy[];
  /** Prompt 345: the persona's sign-in, for a list with `localRun`. */
  session?: SessionState | null;
  /**
   * Prompt 310 (video scenes only): the bytes of every file the recorder's own `upload` action picked, by file name (a PNG
   * or JPEG from this repo's shots/ folder). Playwright shows a route the multipart body of a picked file with the file's
   * bytes left out, so the fence's re-send of a local write would reach the app with an empty upload; refillPickedFiles
   * puts those bytes back. Nothing else about a let-out write changes (same origins, once, no redirect).
   */
  pickedFiles?: ReadonlyMap<string, Buffer>;
  /**
   * Prompt 410 (video scenes only; the picture runner never sets it): leave a page's WebSocket open and joined to nothing
   * instead of closing it. Next's dev client counts refused reload sockets and reloads the page after 12 of them (about 40 s
   * on one page), which emptied the rate widget designer in the middle of a step. Either way no WebSocket reaches the app.
   */
  holdWebSockets?: true;
  /** Prompt 479 (video scenes only; the picture runner never sets it): the scene's own made-up answers, given here; the app is not asked. */
  answers?: Pick<Answers, "take">;
};

/**
 * Prompt 310 / R-116 / R-117: Playwright hands a route the multipart body of a request that carries a picked file with that file's bytes
 * left out (the part's payload is empty: measured, an 891-byte body for video 9's 24 KB PNG). `files` holds the bytes of the files the
 * recorder itself picked, by name. This reads ONLY the form Chromium writes for a file-chooser upload, nothing wider, and it splits the
 * body by position, never by scanning past anything it does not recognise (R-117):
 *   every occurrence of `--B` at byte 0 and of CRLF `--B` anywhere is a boundary mark. Every mark but the last is a delimiter line
 *   (followed directly by CRLF); the last is the close (`--` then the end of the body, or exactly CRLF and the end). Any other occurrence
 *   (padding, `--B--x`, a second close, bytes after the close, a preamble) returns null. RFC 2046 keeps the boundary out of every part and
 *   Chromium picks a random one, so a real upload has no other occurrence.
 * Between the marks each part is its header block, CRLFCRLF, then its payload; a header block is only
 * `Content-Disposition: form-data; name="…"` (a file part adds `; filename="…"` and then one `Content-Type: …` line), CRLF line ends only.
 * Any deviation (other or reordered headers, a bare CR or LF in a header block, a filename outside Content-Disposition) returns null: the
 * body is sent as it is, and the recording fails loudly instead of guessing. Every part is checked before any byte is put in. Only a file
 * part whose filename was picked and whose payload is exactly empty is filled; no other byte changes. Returns null too when nothing was filled.
 */
export function refillPickedFiles(body: Buffer | null, contentType: string | undefined, files: ReadonlyMap<string, Buffer>): Buffer | null {
  if (body === null || files.size === 0) return null;
  const boundary = /^multipart\/form-data; boundary=([^\s;"]+)$/.exec(contentType ?? "")?.[1];
  if (boundary === undefined) return null;
  const opening = Buffer.from(`--${boundary}`);
  const separator = Buffer.from(`\r\n--${boundary}`);
  if (!body.subarray(0, opening.length).equals(opening)) return null; // no preamble
  const crlfAt = (i: number): boolean => body[i] === 0x0d && body[i + 1] === 0x0a;
  // Every boundary mark: the opening at byte 0, then each CRLF--B anywhere. `end` is where the mark's boundary text stops.
  const marks: { at: number; end: number }[] = [{ at: 0, end: opening.length }];
  for (let d: number = body.indexOf(separator); d >= 0; d = body.indexOf(separator, d + 1)) marks.push({ at: d, end: d + separator.length });
  for (const [n, m] of marks.entries()) {
    const closing = n === marks.length - 1;
    const wellFormed = closing
      ? body[m.end] === 0x2d && body[m.end + 1] === 0x2d && (m.end + 2 === body.length || (crlfAt(m.end + 2) && m.end + 4 === body.length))
      : crlfAt(m.end);
    if (!wellFormed) return null;
  }
  // One explicit rule rejects a bare CR or LF in a header block; these patterns then only check the words (dotAll: they don't also police line ends).
  const DISPOSITION = /^Content-Disposition: form-data; name="[^"]*"(?:; filename="([^"]*)")?$/s;
  const FILE_TYPE = /^Content-Type: .+$/s;
  const fillAt: { at: number; bytes: Buffer }[] = [];
  for (let n = 0; n < marks.length - 1; n++) {
    const start: number = marks[n]!.end + 2;
    const end: number = marks[n + 1]!.at;
    const headerEnd = body.indexOf("\r\n\r\n", start);
    if (headerEnd < 0 || headerEnd + 4 > end) return null;
    const lines = body.subarray(start, headerEnd).toString("latin1").split("\r\n");
    if (lines.some((l) => /[\r\n]/.test(l))) return null; // a bare CR or LF: the first CRLFCRLF may then be file content
    const disposition = DISPOSITION.exec(lines[0] ?? "");
    if (disposition === null) return null;
    const filename = disposition[1];
    if (lines.length !== (filename === undefined ? 1 : 2) || (filename !== undefined && !FILE_TYPE.test(lines[1] ?? ""))) return null;
    const bytes = filename === undefined ? undefined : files.get(filename);
    if (bytes !== undefined && headerEnd + 4 === end) fillAt.push({ at: end, bytes });
  }
  if (fillAt.length === 0) return null;
  const out: Buffer[] = [];
  let from = 0;
  for (const f of fillAt) {
    out.push(body.subarray(from, f.at), f.bytes);
    from = f.at;
  }
  out.push(body.subarray(from));
  return Buffer.concat(out);
}

/**
 * R-112 (KA ruling 286 item 3): production-host reads a local app writes into its own pages, each answered from the SAME
 * path on the shot's local extra origin. The production host is never contacted: the request is fetched from the local
 * copy instead. Only these paths, only GET, no query, only in a video scene, and only when the shot names a localhost
 * extra origin; every other production path stays refused (R-102).
 */
export interface LocalCopy {
  /** The production origin the page names (never contacted). */
  readonly from: string;
  /** The only paths on it answered locally; every other path on it stays refused. */
  readonly path: RegExp;
}
export const LOCAL_COPIES: readonly LocalCopy[] = [
  // Home Scout keeps an uploaded logo in its own database and writes its production host into the preview's URL.
  // HA-1063: the name must end in .png, .jpg, .jpeg or .gif (lower case), as the KA's rule says.
  { from: "https://thehomescout.app", path: /^\/api\/public\/identity-logo\/[A-Za-z0-9_-]{1,64}\.(png|jpe?g|gif)$/ },
];

/** H-1: a dot segment in the URL as written, raw or percent-encoded (".", "..", "%2e", "%2e%2e", ".%2e"), checked before `URL` normalizes it away. */
const DOT_SEGMENT = /\/(?:\.|%2e){1,2}(?=\/|$|[?#])/i;

/** R-112: the local URL that answers this request (LOCAL_COPIES), or null when it is not one of them. */
export function localCopyUrl(ctx: Pick<FenceContext, "localCopies" | "list">, shot: Pick<HelpShot, "extraOrigin">, method: string, url: string): string | null {
  if (ctx.localCopies === undefined || method !== "GET") return null;
  if (DOT_SEGMENT.test(url)) return null;
  const named = shot.extraOrigin;
  if (named === undefined || !(ctx.list.extraOrigins ?? []).includes(named)) return null;
  let u: URL;
  let local: URL;
  try {
    u = new URL(url);
    local = new URL(named);
  } catch {
    return null;
  }
  if (local.hostname !== "localhost" && local.hostname !== "127.0.0.1") return null;
  if (u.search !== "" || u.username !== "" || u.password !== "") return null;
  if (!ctx.localCopies.some((c) => c.from === u.origin && c.path.test(u.pathname))) return null;
  return `${local.origin}${u.pathname}`;
}

/** R-112: whether a scene's local-writes fence lets this request out: a non-GET on the probed origin or the shot's extra origin. */
export function localWriteAllowed(ctx: Pick<FenceContext, "localWrites" | "list">, shot: Pick<HelpShot, "extraOrigin">, probedOrigin: string, method: string, url: string): boolean {
  if (ctx.localWrites === undefined || method === "GET") return false;
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return false;
  }
  if (u.origin === probedOrigin) {
    const host = new URL(probedOrigin).hostname;
    return (host === "localhost" || host === "127.0.0.1") && !ctx.localWrites.except.includes(u.pathname);
  }
  // The quiet beacons stay aborted on the extra origin too (Home Scout's dev overlay posts its stack frames there).
  return extraOriginVerdict(ctx.list, shot, method, url) === "refused-method" && !ctx.localWrites.except.includes(u.pathname);
}

/** A page inside the runner's fence (below), with the requests it has in flight (R-49). */
export interface FencedPage {
  context: BrowserContext;
  page: Page;
  inFlight: InFlight;
  /** True for a URL on any origin but the probed one (data:, blob: and about: stay in the page). */
  offOrigin: (url: string) => boolean;
  /** HA-161: throws a ShotFailure when the page has left the probed origin. */
  stayOn: (after: string) => void;
}

/**
 * The browser context every capture runs in, the pictures' and (R-111) the video recorder's alike: every non-GET is
 * aborted unless the list's allowPost or the shot's allowRequest names it, every other origin is aborted (bar the
 * shot's extra origin, GETs only), no WebSocket connects, and redirects are walked hop by hop. The caller closes
 * `context`. `shot` is the shot being captured; a video scene passes one built from the scene, with no allowRequest.
 */
export async function openFencedPage(ctx: FenceContext, shot: HelpShot, width: HelpShotWidthName, size: { width: number; height: number }, scale: number): Promise<FencedPage> {
  const probed = new URL(ctx.origin).origin;
  const offOrigin = (url: string): boolean => {
    if (/^(?:data|blob|about):/i.test(url)) return false;
    try {
      return new URL(url).origin !== probed;
    } catch {
      return true;
    }
  };
  const context = await ctx.browser.newContext({
    ...(ctx.session ? { storageState: ctx.session } : {}),
    viewport: size,
    deviceScaleFactor: scale,
    isMobile: width === "phone",
    hasTouch: width === "phone",
    serviceWorkers: "block",
    // The mask is a style tag; an app's Content-Security-Policy must not refuse it.
    bypassCSP: true,
    // R-95 A-2: a local https run's certificate is made per clone and trusted nowhere else (never a keychain or trust
    // store). Only here: the base is localhost or 127.0.0.1 (checkBase) and the extra origin https://localhost:<port>.
    ...(probed.startsWith("https:") || shot.extraOrigin !== undefined ? { ignoreHTTPSErrors: true } : {}),
    reducedMotion: "reduce",
    colorScheme: "light",
    locale: "en-US",
    timezoneId: "America/Denver",
  });
  // R-49: the page's own requests in flight, so the runner can wait for them to settle before it captures.
  const inFlight: InFlight = new Set();
  /** Lists and prints what the fence stopped, the address without its query (HA-1711). What is stopped is decided before this. */
  const stopped = (method: string, url: string, why: string): void => {
    const what = `${method} ${plainAddress(url)}`;
    ctx.aborted.push(what);
    ctx.log(`ABORTED ${what} (${shot.id} ${width}): ${why}`);
  };
  try {
    // HA-162: no WebSocket reaches the app. Each one is closed (a video's is held open) unconnected, never connectToServer, and printed.
    await context.routeWebSocket(/.*/, async (ws) => {
      stopped("WEBSOCKET", ws.url(), "the runner opens no WebSocket to the app");
      if (ctx.holdWebSockets) return;
      await ws.close().catch((err: unknown) => console.error(`[shoot] closing the WebSocket ${plainAddress(ws.url())} for ${shot.id} ${width} failed: ${message(err)}`));
    });
    // R-15 G-5: every request that is not a GET is aborted in the browser, so a click can never write. HA-161: so is
    // every request to any origin but the one the mode probe checked (data:, blob: and about: stay in the page).
    await context.route("**/*", async (route) => {
      const req = route.request();
      // A non-GET let out: sent once, never redirected (a 3xx is aborted, not followed), listed in `allowed`.
      const letOutOnce = async (method: string, url: string, why: string, local = false): Promise<void> => {
        ctx.allowed.push(`${method} ${url}`);
        ctx.log(`ALLOWED ${method} ${url} (${shot.id} ${width}): ${why}`);
        // Prompt 310: a picked file's bytes are not in the body the route shows, so put them back before the one send.
        const refilled = ctx.pickedFiles ? refillPickedFiles(req.postDataBuffer(), req.headers()["content-type"], ctx.pickedFiles) : null;
        const answer = await route.fetch({ maxRedirects: 0, ...(refilled ? { postData: refilled } : {}) });
        if (answer.status() >= 300 && answer.status() < 400) {
          stopped(method, url, `it answered a redirect (${answer.status()}), which the runner never follows for a ${method}`);
          await route.abort("blockedbyclient");
          return;
        }
        await route.fulfill({ response: answer });
        // R-112: a local write the fence has answered is done for the settle wait. Chromium never reports
        // requestfinished for a fulfilled POST whose body the page doesn't read (PathfinderPro's Copy record), so
        // waiting on it would hang every Copy press.
        if (local) inFlight.delete(req);
      };
      try {
        const copy = offOrigin(req.url()) ? localCopyUrl(ctx, shot, req.method(), req.url()) : null;
        if (copy !== null) {
          const answer = await route.fetch({ url: copy, maxRedirects: 0 });
          if (answer.status() >= 300 && answer.status() < 400) {
            stopped("GET", req.url(), `its local copy ${copy} answered a redirect (${answer.status()})`);
            await route.abort("blockedbyclient");
            return;
          }
          ctx.extraGets.push(`GET ${copy} for ${req.url()} (${shot.id} ${width})`);
          ctx.log(`LOCAL COPY GET ${req.url()} (${shot.id} ${width}): answered from ${copy}; the production host is not contacted (R-112)`);
          await route.fulfill({ response: answer });
          return;
        }
        if (offOrigin(req.url())) {
          // R-95 A-2 (R-101): the extra origin the shot being captured names: GET only, and every redirect hop stays on it.
          const extra = extraOriginVerdict(ctx.list, shot, req.method(), req.url());
          if (extra === "get" && shot.extraOrigin !== undefined) {
            const named = shot.extraOrigin;
            const offNamed = (url: string): boolean => {
              try {
                return new URL(url).origin !== named;
              } catch {
                return true;
              }
            };
            const walked = await walkRedirects(route, req.url(), offNamed);
            if ("refused" in walked) {
              stopped("GET", walked.target, `a redirect chain from ${plainAddress(req.url())} ${walked.refused}`);
              await route.abort("blockedbyclient");
              return;
            }
            ctx.extraGets.push(`GET ${req.url()} (${shot.id} ${width})`);
            await route.fulfill({ response: req.isNavigationRequest() ? walked.first : walked.last });
            return;
          }
          if (localWriteAllowed(ctx, shot, probed, req.method(), req.url())) {
            await letOutOnce(req.method(), req.url(), "the scene lets its writes reach the local extra origin (R-112)", true);
            return;
          }
          stopped(req.method(), req.url(), extra === "refused-method" ? `the runner lets only GET out to the extra origin ${shot.extraOrigin ?? ""}` : `not the probed origin ${probed}`);
          await route.abort("blockedbyclient");
          return;
        }
        // Prompt 479: a video scene's made-up answers. Never to a page the browser goes to: what a viewer sees is the app's own.
        const told = req.isNavigationRequest() ? null : (ctx.answers?.take(req.method(), req.url()) ?? null);
        if (told === "spent") {
          stopped(req.method(), req.url(), "the scene has given its made-up answers to this already");
          await route.abort("blockedbyclient");
          return;
        }
        if (told !== null) {
          ctx.log(`ANSWERED ${req.method()} ${req.url()} (${shot.id} ${width}): in the browser, from the video plan; the app was not asked`);
          await route.fulfill({ status: 200, contentType: told.contentType, body: told.body });
          if (req.method() !== "GET") inFlight.delete(req); // as below
          return;
        }
        // Prompt 345: a local shot's one made-up answer. The page gets it here; the app is not asked.
        const answered = madeUpAnswer(ctx.list, shot, req.method(), req.url(), probed);
        if (answered !== null) {
          ctx.log(`ANSWERED ${req.method()} ${req.url()} (${shot.id} ${width}): in the browser, from the shot list; the app was not asked`);
          await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(answered) });
          inFlight.delete(req); // as for a local write: a fulfilled POST may never report that it finished
          return;
        }
        // The two non-GETs let out: the list's dev-only POSTs (R-89) and the one PATCH or POST this shot names (R-97, R-99; `shot` is
        // the shot being captured, so no other shot gets it). Sent once, never redirected: a 3xx is aborted, not followed.
        const named =
          req.method() === "POST" && allowedPost(ctx.list, req.url(), probed)
            ? "the shot list's allowPost names this path"
            : allowedRequest(shot, req.method(), req.url(), probed)
              ? "the shot's allowRequest names this path"
              : null;
        if (named !== null) {
          await letOutOnce(req.method(), req.url(), named);
          return;
        }
        if (localWriteAllowed(ctx, shot, probed, req.method(), req.url())) {
          await letOutOnce(req.method(), req.url(), "the scene lets its writes reach the local app (R-112)", true);
          return;
        }
        if (req.method() !== "GET") {
          stopped(req.method(), req.url(), "the runner lets only GET requests out");
          await route.abort("blockedbyclient");
          return;
        }
        // HA-161, HA-230 (R-39): the browser follows a redirect without asking the route again, at every hop. So the
        // runner walks the whole chain itself, one hop at a time without following, and checks every Location before
        // anything is fulfilled: another origin, a loop or more than MAX_REDIRECTS hops aborts the request.
        const walked = await walkRedirects(route, req.url(), offOrigin);
        if ("refused" in walked) {
          stopped("GET", walked.target, `a redirect chain from ${plainAddress(req.url())} ${walked.refused}`);
          await route.abort("blockedbyclient");
          return;
        }
        // A navigation gets the first answer (the 3xx itself, when there was one), so the page ends on the chain's real
        // final URL; the browser then re-follows the checked hops without the route (R-39's accepted residual: the
        // probed app answering one of those GETs differently the second time). Any other request gets the checked
        // final answer itself and is never redirected by the browser at all.
        await route.fulfill({ response: req.isNavigationRequest() ? walked.first : walked.last });
      } catch (err) {
        console.error(`[shoot] routing ${req.method()} ${plainAddress(req.url())} for ${shot.id} ${width} failed: ${message(err)}`);
        // Never left hanging: a request the runner could not check is aborted (the step or the shot then fails).
        await route.abort("failed").catch((e: unknown) => console.error(`[shoot] aborting ${req.method()} ${plainAddress(req.url())} for ${shot.id} ${width} failed: ${message(e)}`));
      }
    });
    const page = await context.newPage();
    page.setDefaultTimeout(STEP_TIMEOUT_MS);
    page.on("request", (r) => inFlight.add(r));
    page.on("requestfinished", (r) => inFlight.delete(r));
    page.on("requestfailed", (r) => inFlight.delete(r));
    // Prompt 345: Chromium never reports an unread `no-store` answer as finished, and Rallyroo asks for things a plan
    // refuses (403) without reading why. In a local shoot a refusal is finished once answered; a good answer is still
    // waited for to its end, because the page may be about to draw it.
    if (localRunOf(ctx.list)) page.on("response", (r) => void (r.status() >= 400 && inFlight.delete(r.request())));
    // HA-161: after each navigation and each step the page must still be on the probed origin.
    const stayOn = (after: string): void => {
      const now = page.url();
      if (offOrigin(now)) throw new ShotFailure(`the page left the probed origin ${probed}: it is at ${now} after ${after}; the runner shoots only the app the mode probe checked`);
    };
    return { context, page, inFlight, offOrigin, stayOn };
  } catch (err) {
    await context.close().catch((e: unknown) => console.error(`[shoot] closing the browser context for ${shot.id} ${width} failed: ${message(e)}`));
    throw err;
  }
}

/**
 * Prompt 365: a figure is never captured open because nobody named its frame. Every frame of the page that is not one of
 * `masked` is looked into, frames inside frames included; one that holds a [data-help-mask] fails the capture and is
 * named, and so does one that can't be read (not known to be empty). A frame that has gone by then shows nothing.
 */
async function refuseUnmaskedFrames(page: Page, masked: readonly Frame[]): Promise<void> {
  for (const f of page.frames()) {
    if (f === page.mainFrame() || masked.includes(f)) continue;
    let name = `the frame at ${addressOf(f)}`;
    let held = 0;
    try {
      name = await nameOf(page, f);
      held = await f.locator(MASK_EVERY_KIND).count();
    } catch (err) {
      if (f.isDetached()) continue;
      throw new ShotFailure(`${name} can't be read, so what it holds may be unmasked: ${message(err)}`);
    }
    if (held > 0) {
      throw new ShotFailure(
        `${name} holds ${held} data-help-mask element${held === 1 ? "" : "s"} that would show unmasked: name the frame in the shot (a step with "frame": its title) or, for a video, in the scene's maskFrames`,
      );
    }
  }
}

const WATCH_KEY = "__helpShotWatch";
type Watched = Record<string, { seen: MutationRecord[]; eye: MutationObserver } | undefined>;

/**
 * Runs in the page and in every frame once the covers are on: from now on, remember every node and every word that changes. A
 * frame with scripts off is told of no change, so each document also watches the frames it can reach; one that can't be reached
 * and has scripts off can only change by being loaded again.
 */
function leaveWatch(key: string): void {
  const seen: MutationRecord[] = [];
  const eye = new MutationObserver((rs) => void seen.push(...rs));
  const docs = [document];
  for (const doc of docs) {
    eye.observe(doc, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["data-help-mask"] });
    for (const f of doc.querySelectorAll("iframe")) if (f.contentDocument) docs.push(f.contentDocument);
  }
  (window as unknown as Watched)[key] = { seen, eye };
}

/** Runs where leaveWatch ran: where something changed since, by tag and the nearest id or data-help, never by its words; null when nothing did. */
function readWatch(key: string): string | null {
  const watch = (window as unknown as Watched)[key];
  if (!watch) return "it came or was loaded again";
  const changed = [...watch.seen, ...watch.eye.takeRecords()];
  watch.eye.disconnect();
  const places = changed.map((r) => {
    const at = r.target.nodeType === Node.ELEMENT_NODE ? (r.target as Element) : r.target.parentElement;
    const near = at?.closest("[id], [data-help]");
    const named = near ? `<${near.tagName.toLowerCase()} ${near.id ? `id="${near.id}"` : `data-help="${near.getAttribute("data-help") ?? ""}"`}>` : null;
    const place = !at ? "something since taken away" : near === at ? named : `<${at.tagName.toLowerCase()}>${named ? ` in ${named}` : ""}`;
    return `${r.type === "characterData" ? "words" : r.type === "childList" ? "something added or removed" : "a data-help-mask mark"} in ${place ?? ""}`;
  });
  return places.length > 0 ? [...new Set(places)].slice(0, 3).join(", ") : null;
}

/** Runs in the page and every frame: takes the covers off again. */
function uncover({ ids, attr }: { ids: string[]; attr: string }): void {
  for (const id of ids) document.getElementById(id)?.remove();
  document.querySelectorAll(`[${attr}]`).forEach((e) => e.removeAttribute(attr));
}

/** HA-1591, HA-1711: an address as a message or a list may give it. A data: address is a frame's own words, and a query can hold a figure. */
function plainAddress(url: string): string {
  if (/^data:/i.test(url)) return "an inline document";
  return url.replace(/[?#].*$/s, "") || "empty";
}
const addressOf = (f: Frame): string => plainAddress(f.url());

/** How a message names the page or one of its frames. */
async function nameOf(page: Page, f: Frame): Promise<string> {
  if (f === page.mainFrame()) return "the page";
  const el = await f.frameElement();
  const title = await el.getAttribute("title");
  await el.dispose();
  return title ? `the iframe "${title}"` : `an iframe with no title (${addressOf(f)})`;
}

/** What is open now, or null: a frame nobody named with a figure in it, a cover that is gone, something a mask matches that has none, or a mark in a drawing that still shows. */
async function openNow(page: Page, shot: Pick<HelpShot, "mask">, frames: readonly Frame[]): Promise<string | null> {
  await refuseUnmaskedFrames(page, frames);
  for (const doc of [page.mainFrame(), ...frames]) {
    if (!(await masksPainted(doc))) return `${await nameOf(page, doc)}: it was loaded again`;
    for (const selector of shot.mask) {
      const open = await doc.locator(selector).evaluateAll((els, attr) => els.filter((e) => !e.hasAttribute(attr)).length, SHOT_MASK_ATTR);
      if (open > 0) return `${await nameOf(page, doc)}: ${selector} was drawn again`;
    }
    // R-148: a page can insist on showing it (an inline `visibility: visible !important`), which no style of the tool's beats.
    const seen = await doc.locator(`:is(${MASKED}):is(${IN_DRAWING})`).evaluateAll((els) => els.find((e) => [e, ...e.querySelectorAll("*")].some((x) => getComputedStyle(x).visibility === "visible"))?.tagName ?? null);
    if (seen !== null) return `${await nameOf(page, doc)}: a marked <${seen}> inside a drawing (SVG) can't be hidden`;
  }
  return null;
}

/** Why a picture just taken can't be kept, or null. The watches are read last: what the look no longer finds has left a record. */
async function changedUnder(page: Page, shot: Pick<HelpShot, "mask">, frames: readonly Frame[]): Promise<string | null> {
  const open = await openNow(page, shot, frames);
  if (open !== null) return open;
  for (const f of page.frames().reverse()) { // a frame before the page round it, to name the right one
    const what = await f.evaluate(readWatch, WATCH_KEY);
    if (what !== null) return `${await nameOf(page, f)}: ${what}`;
  }
  return null;
}

/** R-142: how often a picture is taken before the page is said never to stand still. */
const PICTURE_TRIES = 3;

/**
 * R-142: the masks, the picture, then a look at what happened under it, for the pictures and every frame of a video. The picture
 * is kept only when, from the covers to that look, no node came or went and no words changed in the page or in any frame, no
 * frame came, went or was loaded again, and nothing is open. It isn't asked what changed. Otherwise the picture is thrown away,
 * the covers come off and it is taken again, PICTURE_TRIES times in all; then the capture fails and says what kept changing.
 * The watches start when the covers are on, so nothing the tool adds is ever among the changes. HA-1590: what comes between the
 * covers and the watches leaves no record, so the same look for something open is made once more before the picture. When it
 * finds something, no picture is taken and the try is used.
 *
 * `ready` gets the page ready for each picture (`again` after the first) and gives the frames to mask; `take` takes it.
 */
export async function captureMasked(list: Pick<HelpShotList, "hide">, page: Page, shot: Pick<HelpShot, "mask" | "hide">, ready: (again: boolean) => Promise<Frame[]>, take: () => Promise<Buffer>): Promise<{ png: Buffer; color: string; frames: Frame[] }> {
  const why = new Set<string>();
  for (let n = 1; n <= PICTURE_TRIES; n++) {
    const frames = await ready(n > 1);
    const moved: string[] = [];
    const came = (f: Frame): void => void moved.push(`a frame came (${addressOf(f)})`);
    const went = (f: Frame): void => void moved.push(`a frame went (${addressOf(f)})`);
    page.on("frameattached", came);
    page.on("framedetached", went);
    try {
      const color = await paintMasks(list, page, shot, frames);
      // A frame that can't be watched has no watch to read, which throws the picture away.
      for (const f of page.frames()) await f.evaluate(leaveWatch, WATCH_KEY).catch((err: unknown) => console.error(`[shoot] watching the frame at ${addressOf(f)} failed: ${message(err)}`));
      let changed = await openNow(page, shot, frames).catch((err: unknown) => message(err));
      if (changed === null) {
        const png = await take();
        changed = await changedUnder(page, shot, frames).catch((err: unknown) => message(err));
        if (changed === null && moved.length === 0) return { png, color, frames };
      }
      for (const w of [...(changed === null ? [] : [changed]), ...moved]) why.add(w);
    } finally {
      page.off("frameattached", came);
      page.off("framedetached", went);
    }
    for (const f of page.frames()) await f.evaluate(uncover, { ids: [MASK_STYLE_ID, MASK_FILTER_ID], attr: SHOT_MASK_ATTR }).catch((err: unknown) => console.error(`[shoot] uncovering the frame at ${addressOf(f)} failed: ${message(err)}`));
  }
  throw new ShotFailure(`the page changed under each of ${PICTURE_TRIES} pictures, so none is kept. What changed: ${[...why].join("; ")}`);
}

/**
 * The masks and the hide list, painted in the page and the shot's frames before a capture (R-27, R-32, HA-163, R-95 A-2,
 * R-103). One function for the pictures and (R-111) every frame of a video, so a video can mask nothing a picture
 * wouldn't and miss nothing a picture masks. Safe to call again on the same document: selectors are re-tagged (new
 * elements included) and the style is added once. A frame that holds a mask and isn't in `frames` is refused (prompt 365).
 */
export async function paintMasks(list: Pick<HelpShotList, "hide">, page: Page, shot: Pick<HelpShot, "mask" | "hide">, frames: Frame[]): Promise<string> {
  await refuseUnmaskedFrames(page, frames);
  const token = (await page.evaluate((name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim(), MASK_TOKEN)) || MASK_FALLBACK;
  const maskColor = /^#[0-9a-fA-F]{3,8}$|^rgba?\([0-9.,%\s]+\)$/.test(token) ? token : MASK_FALLBACK;
  // The shot's own mask selectors are tagged, so one style rule covers them and every [data-help-mask].
  // R-95 A-2: the same masks, hide list and mask style inside the shot's frames, in the page's mask colour.
  for (const doc of [page.mainFrame(), ...frames]) {
    const where = doc === page.mainFrame() ? "" : ` in the frame ${addressOf(doc)}`;
    for (const selector of shot.mask) {
      try {
        await doc.locator(selector).evaluateAll((els, attr) => els.forEach((e) => e.setAttribute(attr, "")), SHOT_MASK_ATTR);
      } catch (err) {
        throw new ShotFailure(`mask selector ${selector} can't be used${where}: ${message(err)}`);
      }
    }
    // R-103: the list's hide selectors, then the shot's own.
    for (const selector of [...(list.hide ?? []), ...(shot.hide ?? [])]) {
      try {
        await doc.locator(selector).evaluateAll((els, attr) => els.forEach((e) => e.setAttribute(attr, "")), HIDE_ATTR);
      } catch (err) {
        throw new ShotFailure(`hide selector ${selector} can't be used${where}: ${message(err)}`);
      }
    }
    try {
      // R-111: the recorder paints before every frame; a document that already has the style keeps its one copy.
      if (!(await doc.evaluate((id) => document.getElementById(id) !== null, MASK_FILTER_ID))) {
        await addMaskFilter(doc, maskColor);
        await addMaskStyle(doc, maskColor);
      }
    } catch (err) {
      throw new ShotFailure(`the mask style could not be added${where}: ${message(err)}`);
    }
  }
  return maskColor;
}

/** Stands for the words under a cover. */
const COVERED = "[covered]";

/**
 * How a frame's document is seen, through every iframe it lies in: hidden when one of them is, else covered when one of them is, else
 * typed when one of them lies in something a person types in (a preview in a letter being written).
 */
async function frameShown(doc: Frame): Promise<"seen" | "typed" | "covered" | "hidden"> {
  let covered = false;
  let typed = false;
  for (let f = doc, up = f.parentFrame(); up; f = up, up = f.parentFrame()) {
    const el = await f.frameElement();
    await up.evaluate(drawnPage);
    const at = await el.evaluate((e, masked) => {
      const drawn = (window as DrawnWindow).__helpDrawn!;
      const all = drawn.up(e as Element);
      const cover = all.find((n) => n.matches(masked)) ?? null;
      const box = (e as Element).getBoundingClientRect();
      const there = cover ? cover.checkVisibility() : (e as Element).checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
      return { covered: cover !== null, typed: all.some(drawn.types), there: there && box.width > 0 && box.height > 0 };
    }, MASKED);
    await el.dispose().catch((err: unknown) => console.error(`[shoot] releasing an iframe failed: ${message(err)}`));
    if (!at.there) return "hidden";
    covered ||= at.covered;
    typed ||= at.typed;
  }
  return covered ? "covered" : typed ? "typed" : "seen";
}

/**
 * The words on the page and in `frames`, a line each, for a person to read beside a masked picture. Call it while the covers are
 * on (a `take` of captureMasked): what they cover is given as COVERED, and what is hidden is left out; so is a whole frame that is
 * covered or hidden, or lies in something that is. What a person types in or picks from is left out with everything in it, however the page
 * makes it so, and so is a frame the covers don't reach.
 */
export async function maskedWords(page: Page, frames: readonly Frame[]): Promise<string> {
  const out: string[] = [];
  for (const doc of [page.mainFrame(), ...frames]) {
    const shown = await frameShown(doc);
    if (shown === "hidden") continue;
    await doc.evaluate(drawnPage);
    const lines = shown === "covered" ? [COVERED] : shown === "typed" ? [] : await doc.evaluate(
      ([masked, covered]) => {
        const drawn = (window as DrawnWindow).__helpDrawn!;
        const said: string[] = [];
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let n = walker.nextNode(); n !== null; n = walker.nextNode()) {
          const text = (n.nodeValue ?? "").replace(/\s+/g, " ").trim();
          const at = n.parentElement;
          if (text === "" || !at) continue;
          const all = drawn.up(at);
          if (all.some(drawn.types)) continue;
          const cover = all.find((x) => x.matches(masked));
          if (cover ? !cover.checkVisibility() : !at.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
          const line = cover ? covered : text;
          if (!cover || said[said.length - 1] !== covered) said.push(line);
        }
        return said;
      },
      [MASKED, COVERED] as const,
    );
    out.push(...(doc === page.mainFrame() ? [] : ["", `In the frame ${addressOf(doc)}:`]), ...lines);
  }
  return `${out.join("\n")}\n`;
}

/** The covers in the page and `frames` as painted now, as far as `size` (the picture) shows them. */
async function readCovers(page: Page, frames: readonly Frame[], color: string, scale: number, size: { width: number; height: number }): Promise<Covers> {
  const boxes: number[][] = [];
  for (const doc of [page.mainFrame(), ...frames]) {
    for (const el of await doc.locator(MASKED).elementHandles()) {
      const b = await el.boundingBox(); // from the page's own corner, in a frame too
      await el.dispose();
      if (!b) continue;
      const box = [Math.max(0, Math.floor(b.x * scale)), Math.max(0, Math.floor(b.y * scale)), Math.min(size.width * scale, Math.ceil((b.x + b.width) * scale)), Math.min(size.height * scale, Math.ceil((b.y + b.height) * scale))] as const;
      if (box[0] < box[2] && box[1] < box[3]) boxes.push([...box]);
    }
  }
  return { color, boxes };
}

async function captureWidth(ctx: ShotContext & Pick<FenceContext, "session">, listed: HelpShot, width: HelpShotWidthName): Promise<{ png: Buffer; markers: HelpMarker[]; covers: Covers }> {
  let shot = shotForWidth(ctx.list, listed, width);
  const local = localRunOf(ctx.list) !== null;
  const size = shotSize(ctx.list, shot, width);
  const { context, page, inFlight, stayOn } = await openFencedPage(ctx, shot, width, size, SHOT_SCALE[width]);
  try {
    if (ctx.list.signInPath !== null) {
      const persona = ctx.list.personas[shot.persona] ?? "";
      const signIn = `${ctx.list.signInPath}?persona=${encodeURIComponent(persona)}`;
      const res = await page.goto(`${ctx.origin}${signIn}`).catch((err: unknown) => {
        throw new ShotFailure(`sign-in GET ${signIn} failed: ${message(err)}`);
      });
      if (!res || res.status() !== 200) throw new ShotFailure(`sign-in GET ${signIn} answered ${res?.status() ?? "nothing"}`);
      stayOn(`sign-in GET ${signIn}`);
    }
    const res = await page.goto(`${ctx.origin}${shot.path}`, { waitUntil: "load" }).catch((err: unknown) => {
      throw new ShotFailure(`GET ${shot.path} failed: ${message(err)}`);
    });
    if (!res || res.status() >= 400) throw new ShotFailure(`GET ${shot.path} answered ${res?.status() ?? "nothing"}`);
    stayOn(`GET ${shot.path}`);
    const frames = (): Promise<Frame[]> => shotFrames(page, shot);
    await waitForSettled(page, inFlight, ctx.settleTimeoutMs, `GET ${shot.path}`, frames);
    for (const [j, step] of shot.steps.entries()) {
      const pick = uploadStep(step);
      const put = placeStep(step);
      try {
        if (pick) await pickFile(page, pick, ctx.root);
        else if (put) await placeInView(page, put, width);
        // R-95 A-2: a step inside a frame, at a target found by its text or its role and name.
        else if (isFrameStep(step)) {
          const target = frameTarget(page, step);
          if ("click" in step) await target.click();
          else await target.waitFor({ state: "visible" });
          if ("scrollTo" in step) {
            // Inside the frame (it has its own height and scrolls itself, as PathfinderPro's Home Scout frame does): the
            // target to the top of the frame's view, with the markers' headroom above it. Then the page brings the whole
            // frame into view, the least scroll that does it.
            // R-104: align "end" puts the target's foot at the foot of the frame's view, a margin left below it.
            const end = "align" in step && step.align === "end";
            await target.evaluate(
              (el, [atEnd, h]) => {
                el.scrollIntoView({ block: atEnd ? "end" : "start", inline: "nearest" });
                window.scrollBy(0, atEnd ? h : -h);
              },
              [end, end ? SCROLL_END_MARGIN_PX : SCROLL_HEADROOM_PX] as const,
            );
            await page.locator(frameSelector(step.frame)).evaluate((el) => el.scrollIntoView({ block: "nearest", inline: "nearest" }));
          }
        } else if ("click" in step) await page.locator(step.click).click();
        else if ("waitFor" in step) await page.locator(step.waitFor).waitFor({ state: "visible" });
        else if ("fill" in step) await page.locator(step.fill).fill(step.value);
        else if ("select" in step) await page.locator(step.select).selectOption(step.value, { timeout: 5000 });
        else await page.keyboard.press(step.press);
      } catch (err) {
        throw new ShotFailure(`step ${j + 1} ${JSON.stringify(step)} failed at ${width}: ${message(err)}`);
      }
      stayOn(`step ${j + 1} ${JSON.stringify(step)}`);
    }
    if (shot.steps.length > 0) await waitForSettled(page, inFlight, ctx.settleTimeoutMs, "the last step", frames);
    if (local) {
      shot = await markRoleTargets(page, shot).catch((err: unknown) => {
        throw new ShotFailure(message(err));
      });
    }
    const kinds = await page.locator(MASK_EVERY_KIND).evaluateAll((els) => els.map((e) => e.getAttribute("data-help-mask") ?? ""));
    const odd = [...new Set(kinds)].filter((k) => !(MASK_KINDS as readonly string[]).includes(k));
    if (odd.length > 0) ctx.log(`NOTE ${shot.id} ${width}: masked data-help-mask kinds ${odd.map((k) => JSON.stringify(k)).join(", ")}, which are not ${MASK_KINDS.join("|")}`);
    let markers: HelpMarker[] = [];
    // Again for every picture: what changed under the last one may have moved a target.
    const ready = async (again: boolean): Promise<Frame[]> => {
      if (again) await waitForSettled(page, inFlight, ctx.settleTimeoutMs, "a change under the picture", frames);
      // R-49: a marker target below the fold is scrolled into view (and the page settles again after the scroll).
      if (await bringMarkersIntoView(page, shot, size, width === "desktop" || local)) {
        await waitForSettled(page, inFlight, ctx.settleTimeoutMs, "scrolling the marker targets into view", frames);
      }
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      // Markers are measured on the desktop picture only: the manifest holds one marker list per shot.
      // Prompt 345: a local shot's targets must be on the phone picture too, so they are looked for there and not kept.
      const found = width === "desktop" || local ? await readMarkers(page, shot, size) : [];
      markers = width === "desktop" ? found : [];
      await refuseOutlinesOverLabels(page, shot, markers, size);
      return frames();
    };
    const { png, color, frames: maskedFrames } = await captureMasked(ctx.list, page, shot, ready, () => {
      stayOn("the last step");
      return page.screenshot({ type: "png", scale: "device", animations: "disabled", caret: "hide" });
    });
    const covers = await readCovers(page, maskedFrames, color, SHOT_SCALE[width], size);
    return { png, markers, covers };
  } finally {
    await context.close().catch((err: unknown) => console.error(`[shoot] closing the browser context for ${shot.id} ${width} failed: ${message(err)}`));
  }
}

async function shootOne(ctx: ShotContext & Pick<FenceContext, "session">, shot: HelpShot): Promise<ShotResult> {
  let markers: HelpMarker[] = [];
  const widths: WidthResult[] = [];
  for (const width of WIDTH_NAMES.filter((w) => shot.widths.includes(w))) {
    const captured = await captureWidth(ctx, shot, width);
    if (width === "desktop") markers = captured.markers;
    const picture = await ctx.codec.encode(captured.png);
    const size = shotSize(ctx.list, shot, width);
    if (picture.w !== size.width * SHOT_SCALE[width] || picture.h !== size.height * SHOT_SCALE[width]) {
      throw new ShotFailure(`the ${width} capture is ${picture.w}×${picture.h}, expected ${size.width * SHOT_SCALE[width]}×${size.height * SHOT_SCALE[width]}`);
    }
    const before = ctx.previous?.[width];
    let changed: number | null = null;
    let coverChanged: WidthResult["coverChanged"] = null;
    if (before && existsSync(join(ctx.dir, before.file))) {
      changed = changedShare(await ctx.codec.decode(readFileSync(join(ctx.dir, before.file))), picture);
      const were = ctx.remembered[before.file];
      if (!sameCovers(were, captured.covers)) coverChanged = were === undefined ? "its covers weren't known" : "a cover changed";
    }
    widths.push({ width, picture, covers: captured.covers, changed, coverChanged });
  }
  return { shot, markers, widths };
}

// ─── The run ─────────────────────────────────────────────────────────────────────────────────────────────────────

export async function runShoot(opts: ShootOptions): Promise<ShootRun> {
  const { list, root } = opts;
  const log = opts.log ?? ((line: string) => console.log(line));
  const now = opts.now ?? (() => new Date());
  const settleTimeoutMs = opts.settleTimeoutMs ?? SETTLE_TIMEOUT_MS;
  const run: ShootRun = { code: 1, refused: null, modeLine: null, shot: [], failed: [], skipped: [], aborted: [], allowed: [], extraGets: [], needsALook: [], deleted: [], diffs: {} };
  const refuse = (reason: string, base: string): ShootRun => {
    log(`SHOOT REFUSED app=${list.app} base=${base} reason=${reason}`);
    run.refused = reason;
    return run;
  };

  const base = checkBase(list, { https: opts.https === true });
  if (!base.ok) return refuse(base.errors.join("; "), list.baseUrl);
  const origin = base.value;
  // R-95 A-2: checked here too, for a list that reaches the runner without validateShotList.
  const extraErrors = [...extraOriginErrors(list as unknown as Record<string, unknown>, list.shots), ...localRunErrors(list as unknown as Record<string, unknown>)];
  if (extraErrors.length > 0) return refuse(extraErrors.join("; "), origin);
  const shots = opts.only === undefined ? list.shots : list.shots.filter((s) => s.id === opts.only);
  if (shots.length === 0) return refuse(`--only ${opts.only ?? ""} is not in the shot list (${list.shots.map((s) => s.id).join(", ")})`, origin);
  const dir = join(root, "images", list.app);
  const previous = readManifest(dir);
  if (!previous.ok) return refuse(previous.errors.join("; "), origin);
  const admitted = await admitRun(list, origin, opts, shots.map((s) => s.persona), now);
  if (!admitted.ok) return refuse(admitted.errors.join("; "), origin);
  const { probe, sessions, localRun } = admitted.value;

  run.modeLine = `SHOOT app=${list.app} base=${origin} ${admitted.value.mode}`;
  log(run.modeLine);

  // signInPath null: the app signed itself in as one persona for the whole run (R-15 G-5); other personas wait.
  const runnable: HelpShot[] = [];
  for (const shot of shots) {
    const value = list.personas[shot.persona];
    if (!localRun && list.signInPath === null && value !== probe.persona) {
      const reason = `persona ${shot.persona} (${value ?? "?"}) is not this run's: the app is signed in as ${probe.persona ?? "no demo persona"}`;
      run.skipped.push({ id: shot.id, reason });
      log(`SKIPPED ${shot.id}: ${reason}`);
    } else if (shot.extraOrigin !== undefined && opts.https !== true) {
      // R-95 A-2: the framed app runs only beside an app on local https (PathfinderPro: run-local.sh --home-scout).
      const reason = `it frames ${shot.extraOrigin}, which is shot only in an --https run (the app on local https beside it; PathfinderPro: run-local.sh --home-scout)`;
      run.skipped.push({ id: shot.id, reason });
      log(`SKIPPED ${shot.id}: ${reason}`);
    } else runnable.push(shot);
  }
  if (runnable.length === 0) {
    log(`SHOOT DONE app=${list.app}: nothing shot (0 of ${shots.length}; ${run.skipped.length} for other personas)`);
    return run;
  }

  const remembered = readCoversFile(dir, log);
  let browser: Browser;
  try {
    browser = await (opts.launch ?? (() => chromium.launch()))();
  } catch (err) {
    log(`SHOOT FAILED app=${list.app}: Chromium did not start (${message(err)}); run \`npx playwright install --only-shell chromium\``);
    return run;
  }
  const results: ShotResult[] = [];
  try {
    const codec = await Codec.open(browser);
    for (const shot of runnable) {
      const ctx: ShotContext & Pick<FenceContext, "session"> = { browser, codec, origin, list, dir, previous: previous.value[shot.id], remembered, aborted: run.aborted, allowed: run.allowed, extraGets: run.extraGets, log, settleTimeoutMs, root, session: sessions.get(list.personas[shot.persona] ?? "") ?? null };
      try {
        results.push(await shootOne(ctx, shot));
      } catch (err) {
        const reason = err instanceof ShotFailure ? err.message : `unexpected: ${message(err)}`;
        run.failed.push({ id: shot.id, reason });
        log(`FAILED ${shot.id}: ${reason}. Its old pictures and manifest entry stay.`);
      }
    }
  } finally {
    await browser.close().catch((err: unknown) => console.error(`[shoot] closing Chromium failed: ${message(err)}`));
  }

  let writtenCount = 0;
  let keptCount = 0;
  if (results.length > 0) {
    mkdirSync(dir, { recursive: true });
    const next: Record<string, ManifestEntry> = { ...previous.value };
    if (opts.only === undefined) {
      for (const id of Object.keys(next)) {
        if (list.shots.some((s) => s.id === id) || opts.otherShots?.includes(id)) continue;
        delete next[id];
        log(`DROPPED ${id}: no longer in the shot list`);
      }
    }
    const shotAt = now().toISOString();
    for (const r of results) {
      const id = r.shot.id;
      const before = previous.value[id];
      const moved = markersMoved(before?.markers, r.markers);
      const variants: Partial<Record<HelpShotWidthName, ManifestVariant>> = {};
      let wrote = false;
      let desktopWritten = false;
      // Never "0 %" for a change that is there.
      const percent = (share: number): string => (share > 0 && share < 0.000001 ? "under 0.0001" : String(round4(share * 100)));
      for (const w of r.widths) {
        run.diffs[`${id}.${w.width}`] = w.changed === null ? null : round4(w.changed);
        const kept = before?.[w.width];
        const listed = w.changed === null || w.changed > CHANGED_A_LOT;
        const why = [...(w.coverChanged ? [w.coverChanged] : []), ...(w.width === "desktop" && moved ? ["a marker moved"] : [])];
        if (kept && !listed && why.length === 0) {
          variants[w.width] = kept;
          keptCount += 1;
          log(`PICTURE ${id} ${w.width}: kept, ${percent(w.changed ?? 0)} % changed`);
          continue;
        }
        const file = `${id}.${w.width}.${createHash("sha256").update(w.picture.webp).digest("hex").slice(0, 8)}.webp`;
        if (!existsSync(join(dir, file))) writeFileSync(join(dir, file), w.picture.webp);
        variants[w.width] = { file, w: w.picture.w, h: w.picture.h };
        remembered[file] = w.covers;
        wrote = true;
        if (w.width === "desktop") desktopWritten = true;
        const what = w.changed === null ? "new" : [`${percent(w.changed)} % changed`, ...(listed ? [] : why)].join(", ");
        writtenCount += 1;
        log(`PICTURE ${id} ${w.width}: written (${what}): images/${list.app}/${file}`);
        if (listed) run.needsALook.push({ id, width: w.width, changed: w.changed === null ? null : round4(w.changed), file, articles: [...(opts.articleUses?.[id] ?? [])].sort() });
      }
      const desktop = variants.desktop;
      if (!desktop) continue; // validateShotList requires desktop; never reached
      next[id] = {
        alt: r.shot.alt,
        shotAt: wrote || !before ? shotAt : before.shotAt,
        markers: desktopWritten || !before ? r.markers : before.markers,
        desktop,
        ...(variants.phone ? { phone: variants.phone } : {}),
      };
      run.shot.push(id);
    }
    // HA-1243: words only, no picture: a description changed in the list reaches the manifest whichever shot was taken.
    for (const s of list.shots) {
      const entry = next[s.id];
      if (!entry || entry.alt === s.alt || run.failed.some((f) => f.id === s.id)) continue; // a failed shot's entry stays as it was
      next[s.id] = { ...entry, alt: s.alt };
      log(`WORDS ${s.id}: its description now matches the shot list`);
    }
    writeManifest(dir, next);
    writeNeedsALook(root, list.app, run.needsALook);
    const named = new Set(Object.values(next).flatMap((e) => [e.desktop.file, ...(e.phone ? [e.phone.file] : [])]));
    writeCoversFile(dir, remembered, named);
    for (const f of readdirSync(dir).sort()) {
      if (!f.endsWith(".webp") || named.has(f)) continue;
      unlinkSync(join(dir, f));
      run.deleted.push(f);
      log(`DELETED images/${list.app}/${f}: the manifest no longer names it`);
    }
  }

  run.code = run.failed.length === 0 && results.length > 0 ? 0 : 1;
  log(
    `SHOOT DONE app=${list.app}: shot ${run.shot.length} of ${shots.length} (failed ${run.failed.length}, other personas ${run.skipped.length}) · pictures written ${writtenCount}, kept ${keptCount} · ` +
      `needs a look ${run.needsALook.length} · deleted ${run.deleted.length} · writes aborted ${run.aborted.length}` +
      (list.extraOrigins !== undefined ? ` · extra-origin GETs ${run.extraGets.length}` : ""),
  );
  return run;
}
