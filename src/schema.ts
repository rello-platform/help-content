/**
 * The content schema (platform spec §4.1): pure validators over plain objects. No file system, no YAML, no React.
 * `scripts/load-content.ts` reads the files and maps each issue's `path` back to a line number.
 *
 * Every check REFUSES: an unknown key is an issue, never ignored. Each validator returns `{ ok: true, value }`, with
 * defaults filled in, or `{ ok: false, issues }` listing every issue it found, not just the first.
 */
import { APP_SLUGS, PLATFORM_BRAND } from "@rello-platform/slugs";
import { unlistedScreen } from "./routes.js";
import type {
  HelpAppConfig,
  HelpArticleFrontMatter,
  HelpArticleType,
  HelpAudience,
  HelpEvent,
  HelpGlossaryFile,
  HelpGlossaryTerm,
  HelpGoTo,
  HelpMarker,
  HelpRole,
  HelpShotRef,
  HelpSynonymsFile,
  HelpTopic,
  HelpTopicsFile,
  HelpVideoChapter,
  HelpVideoFrontMatter,
  HelpVideoPhoneFrontMatter,
} from "./types.js";

// ─── Constants (exported: the build, the loader and apps read the same rules) ────────────────────────────────────

export const ARTICLE_TYPES: readonly HelpArticleType[] = ["getting-started", "how-to", "explainer", "faq", "troubleshooting"];
export const AUDIENCES: readonly HelpAudience[] = ["everyone", "owner", "officer"];
/** Types that belong to a screen, so they must name at least one route. */
export const ROUTED_TYPES: readonly HelpArticleType[] = ["how-to", "troubleshooting"];

/** lowercase-hyphenated, ≤ 80 characters (the file name). */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const SLUG_MAX = 80;
/** An app path: segments of lowercase-hyphen words or `[name]`, optionally `?tab=<word>` (PFP's only query routing). */
export const ROUTE_PATTERN = /^(?:\/(?:[a-z0-9]+(?:-[a-z0-9]+)*|\[[a-zA-Z][a-zA-Z0-9]*\]))+(?:\?tab=[a-z0-9]+(?:-[a-z0-9]+)*)?$/;
/** e.g. `pfp.account-menu.open`: at least two parts joined by `.`, each lowercase-hyphenated. */
export const SHOT_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\.[a-z0-9]+(?:-[a-z0-9]+)*)+$/;
export const PLAN_KEY_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** A reader role's key (R-121): the app's own word for it, lowercase-hyphenated. */
const ROLE_KEY_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const TOPIC_KEY_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/**
 * A step's goTo guide key (R-19): the app's own `data-guide="<key>"`. Lowercase-hyphenated words, joined by ":" for the
 * app's "<kind>:<value>" keys (R-41; PFP: "section:lenders", "tab:quotes", "nav:locked:rate-widget"). No leading,
 * trailing or doubled ":".
 */
export const GUIDE_KEY_PATTERN = /^[a-z0-9]+(?:[-:][a-z0-9]+)*$/;
export const SHORT_LINK_PATTERN = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;
/** A git commit SHA, 7–40 hex characters. */
export const COMMIT_PATTERN = /^[0-9a-f]{7,40}$/;
/** A help event's `bundleCommit`: the full commit the build writes (`git rev-parse HEAD`), as PFP's route requires. */
export const HELP_EVENT_COMMIT_PATTERN = /^[0-9a-f]{40}$/;
/** A help event's `clientEventId`: 8–100 letters, digits, `-` or `_` (a UUID or nanoid; PFP route, R-34 U-6). */
export const CLIENT_EVENT_ID_PATTERN = /^[A-Za-z0-9_-]{8,100}$/;
/** The plan list meaning every plan. Reserved: no app may name a plan "all". */
export const ALL_PLANS = "all";

export const LIMITS = {
  titleMin: 8,
  titleMax: 90,
  quickAnswerWords: 60,
  pathMin: 2,
  pathMax: 7,
  pathItemMax: 40,
  relatedMax: 6,
  markerNumberMax: 20,
  featuredMax: 5,
  glossaryMeaningWords: 30,
  nameMax: 60,
  blurbMax: 120,
  noteMax: 1000,
  queryMax: 100,
  clientEventIdMax: 100,
} as const;

/**
 * A how-to title starts with one of these (PLAN line 81: "Title starts with a verb for how-tos"). Grow the list in the
 * same PR as the article that needs a new verb; the refusal message names this constant.
 */
export const HOW_TO_VERBS: readonly string[] = [
  "Add", "Ask", "Cancel", "Change", "Check", "Choose", "Connect", "Copy", "Create", "Delete", "Download", "Duplicate",
  "Edit", "Export", "Find", "Fix", "Get", "Give", "Have", "Hide", "Import", "Invite", "Make", "Match", "Move", "Open",
  "Pick", "Put", "Remove", "Rename", "Reply", "Request", "Reset", "Resubscribe", "Run", "Save", "See", "Send", "Set", "Share",
  "Show", "Sign", "Sponsor", "Start", "Switch", "Track", "Turn", "Update", "Upgrade", "Upload", "Use", "Write",
];

/** Who answers support in every app (R-15, Kelly 11-30): read from PLATFORM_BRAND, never typed. */
export const HELP_SUPPORT = Object.freeze({
  supportName: `${PLATFORM_BRAND.name} Support`,
  supportEmail: PLATFORM_BRAND.supportEmail,
});

// ─── Result types ────────────────────────────────────────────────────────────────────────────────────────────────

/** `path` is dotted with `[i]` for list items (`shots[0].markers[1].x`); the loader maps it to a line. */
export interface SchemaIssue {
  file: string;
  path: string;
  message: string;
}

export type Checked<T> = { ok: true; value: T } | { ok: false; issues: SchemaIssue[] };

export interface FrontMatterContext {
  app: HelpAppConfig;
  topicKeys: ReadonlySet<string>;
  /** YYYY-MM-DD; a lastChecked after it is refused. Passed in so tests are deterministic. */
  today: string;
}

export interface HelpLibraryArticle {
  file: string;
  slug: string;
  frontMatter: HelpArticleFrontMatter;
}

/** One app's validated files, checked together by `validateLibrary`. */
export interface HelpLibrary {
  app: HelpAppConfig;
  topics: HelpTopicsFile;
  glossary: HelpGlossaryFile;
  synonyms: HelpSynonymsFile[];
  articles: HelpLibraryArticle[];
}

// ─── Small helpers ───────────────────────────────────────────────────────────────────────────────────────────────

type Obj = Record<string, unknown>;

class Issues {
  readonly list: SchemaIssue[] = [];
  constructor(readonly file: string) {}
  add(path: string, message: string): void {
    this.list.push({ file: this.file, path, message });
  }
}

function isObj(v: unknown): v is Obj {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function join(base: string, key: string | number): string {
  if (typeof key === "number") return `${base}[${key}]`;
  return base ? `${base}.${key}` : key;
}

/** Refuses keys outside `allowed`. */
function onlyKeys(o: Obj, allowed: readonly string[], base: string, out: Issues): void {
  for (const k of Object.keys(o)) {
    if (!allowed.includes(k)) out.add(join(base, k), `unknown key "${k}" (allowed: ${allowed.join(", ")})`);
  }
}

function words(s: string): number {
  const t = s.trim();
  return t ? t.split(/\s+/).length : 0;
}

function str(o: Obj, key: string, base: string, out: Issues, opts: { min?: number; max?: number } = {}): string | undefined {
  const v = o[key];
  const p = join(base, key);
  if (v === undefined || v === null) {
    out.add(p, "is required");
    return undefined;
  }
  if (typeof v !== "string") {
    out.add(p, `must be text, got ${Array.isArray(v) ? "a list" : typeof v}`);
    return undefined;
  }
  const t = v.trim();
  if (t.length === 0) {
    out.add(p, "is empty");
    return undefined;
  }
  if (t !== v) out.add(p, "has leading or trailing spaces");
  if (opts.min !== undefined && opts.max !== undefined && (t.length < opts.min || t.length > opts.max)) {
    out.add(p, `must be ${opts.min}–${opts.max} characters (is ${t.length})`);
  } else if (opts.max !== undefined && t.length > opts.max) {
    out.add(p, `must be at most ${opts.max} characters (is ${t.length})`);
  }
  return t;
}

function oneOf<T extends string>(o: Obj, key: string, allowed: readonly T[], base: string, out: Issues): T | undefined {
  const v = o[key];
  const p = join(base, key);
  if (v === undefined || v === null) {
    out.add(p, "is required");
    return undefined;
  }
  if (typeof v !== "string" || !(allowed as readonly string[]).includes(v)) {
    out.add(p, `must be one of ${allowed.join(" | ")} (got ${JSON.stringify(v)})`);
    return undefined;
  }
  return v as T;
}

/** A list of strings; refuses non-lists, non-strings, empty strings and duplicates. Returns [value, index] pairs. */
function strList(v: unknown, p: string, out: Issues): { value: string; index: number }[] | undefined {
  if (!Array.isArray(v)) {
    out.add(p, `must be a list, got ${v === null ? "null" : typeof v}`);
    return undefined;
  }
  const seen = new Set<string>();
  const result: { value: string; index: number }[] = [];
  v.forEach((item, index) => {
    if (typeof item !== "string" || item.trim() === "") {
      out.add(join(p, index), "must be non-empty text");
      return;
    }
    if (seen.has(item)) {
      out.add(join(p, index), `duplicate "${item}"`);
      return;
    }
    seen.add(item);
    result.push({ value: item, index });
  });
  return result;
}

const values = (list: { value: string }[] | undefined): string[] => (list ?? []).map((e) => e.value);

function isCalendarDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

function fraction(v: unknown, p: string, out: Issues): number | undefined {
  if (typeof v !== "number" || !Number.isFinite(v)) {
    out.add(p, "must be a number from 0 to 1");
    return undefined;
  }
  if (v < 0 || v > 1) {
    out.add(p, `must be from 0 to 1 (a fraction of the picture), got ${v}`);
    return undefined;
  }
  return v;
}

function done<T>(out: Issues, value: T): Checked<T> {
  return out.list.length === 0 ? { ok: true, value } : { ok: false, issues: out.list };
}

/** Folds case and spaces, for "this term repeats that one" checks. */
function fold(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, " ");
}

function isAppSlug(s: string): boolean {
  return (APP_SLUGS as readonly string[]).includes(s);
}

// ─── App, topics, glossary, synonyms ─────────────────────────────────────────────────────────────────────────────

const APP_KEYS = ["app", "name", "helpTitle", "otherBrandsAllowed", "plans", "roles", "screens"] as const;
const SUPPORT_KEYS: readonly string[] = ["supportName", "supportEmail"];

/** R-121: whether the app sells anything yet. An app whose plans are all off sale is written ahead of its sale day. */
function hasPlanOnSale(plans: HelpAppConfig["plans"]): boolean {
  return Object.values(plans).some((p) => p.onSale);
}

/** R-121: the app's reader roles. Left out = none; `alsoReads` names other declared roles, one level deep. */
function roleList(v: unknown, out: Issues): HelpRole[] {
  if (v === undefined) return [];
  if (!Array.isArray(v)) {
    out.add("roles", "must be a list of { key, alsoReads? }");
    return [];
  }
  if (v.length === 0) out.add("roles", "must list at least one role; leave roles out when the app has none");
  const roles: HelpRole[] = [];
  v.forEach((r, i) => {
    const p = join("roles", i);
    if (!isObj(r)) {
      out.add(p, "must be { key, alsoReads? }");
      return;
    }
    onlyKeys(r, ["key", "alsoReads"], p, out);
    const key = str(r, "key", p, out);
    if (key !== undefined) {
      if (!ROLE_KEY_PATTERN.test(key)) out.add(join(p, "key"), "role key must be lowercase-hyphenated");
      if (roles.some((x) => x.key === key)) out.add(join(p, "key"), `duplicate role "${key}"`);
    }
    const list = r.alsoReads === undefined ? [] : strList(r.alsoReads, join(p, "alsoReads"), out) ?? [];
    list.forEach((e) => {
      const at = join(join(p, "alsoReads"), e.index);
      if (e.value === key) out.add(at, "a role already reads its own articles: it can't name itself");
      else {
        const other = v.find((x): x is Obj => isObj(x) && x.key === e.value);
        if (!other) out.add(at, `"${e.value}" is not a role in this file`);
        else if (other.alsoReads !== undefined) out.add(at, `"${e.value}" has its own alsoReads; list the roles it reads here instead`);
      }
    });
    roles.push({ key: key ?? "", alsoReads: values(list) });
  });
  return roles;
}

/** The app's own pages, so a route no page answers is refused. Left out = not checked. */
function screenList(v: unknown, out: Issues): string[] {
  if (v === undefined) return [];
  const list = strList(v, "screens", out);
  if (list !== undefined && list.length === 0) out.add("screens", "must list at least one page; leave screens out to check none");
  for (const e of list ?? []) {
    const p = join("screens", e.index);
    if (!ROUTE_PATTERN.test(e.value)) out.add(p, `"${e.value}" is not an app path (e.g. /leads)`);
    else if (e.value.includes("?")) out.add(p, `"${e.value}" must be the page without its tab`);
  }
  return values(list);
}

/** `apps/<app>.yaml`. The file name must be `<app>.yaml`. */
export function validateAppConfig(raw: unknown, file: string): Checked<HelpAppConfig> {
  const out = new Issues(file);
  if (!isObj(raw)) {
    out.add("", "must be a mapping of keys");
    return done(out, raw as HelpAppConfig);
  }
  for (const k of SUPPORT_KEYS) {
    if (k in raw) {
      out.add(k, `must not be set: support is "${HELP_SUPPORT.supportName}" at PLATFORM_BRAND.supportEmail in every app (R-15); the build reads it from @rello-platform/slugs`);
    }
  }
  const rest = Object.fromEntries(Object.entries(raw).filter(([k]) => !SUPPORT_KEYS.includes(k)));
  onlyKeys(rest, APP_KEYS, "", out);

  const app = str(raw, "app", "", out);
  if (app !== undefined) {
    if (!isAppSlug(app)) out.add("app", `"${app}" is not in APP_SLUGS (@rello-platform/slugs)`);
    const base = file.split("/").pop() ?? file;
    if (base !== `${app}.yaml`) out.add("app", `"${app}" does not match the file name ${base} (expected ${app}.yaml)`);
  }
  const name = str(raw, "name", "", out, { max: LIMITS.nameMax });
  const helpTitle = str(raw, "helpTitle", "", out, { max: LIMITS.nameMax });
  const otherBrandsAllowed = raw.otherBrandsAllowed === undefined ? [] : values(strList(raw.otherBrandsAllowed, "otherBrandsAllowed", out));

  const plans: HelpAppConfig["plans"] = {};
  if (!isObj(raw.plans)) {
    out.add("plans", "is required: a mapping of plan key → { name, onSale }");
  } else {
    const entries = Object.entries(raw.plans);
    if (entries.length === 0) out.add("plans", "must list at least one plan");
    for (const [key, plan] of entries) {
      const p = join("plans", key);
      if (key === ALL_PLANS) {
        out.add(p, `"${ALL_PLANS}" is reserved (an article's plans: [all] means every plan)`);
        continue;
      }
      if (!PLAN_KEY_PATTERN.test(key)) out.add(p, "plan key must be lowercase-hyphenated");
      if (!isObj(plan)) {
        out.add(p, "must be { name, onSale }");
        continue;
      }
      onlyKeys(plan, ["name", "onSale"], p, out);
      const planName = str(plan, "name", p, out, { max: LIMITS.nameMax });
      if (typeof plan.onSale !== "boolean") out.add(join(p, "onSale"), "must be true or false");
      if (planName !== undefined && typeof plan.onSale === "boolean") plans[key] = { name: planName, onSale: plan.onSale };
    }
    // R-121 point 1: every plan may be off sale (an app written ahead of its sale day). An article naming only off-sale
    // plans is still refused as soon as one plan is on sale: validateFrontMatter.
  }
  const roles = roleList(raw.roles, out);
  const screens = screenList(raw.screens, out);
  return done(out, { app: app ?? "", name: name ?? "", helpTitle: helpTitle ?? "", otherBrandsAllowed, plans, roles, screens });
}

function fileApp(raw: Obj, out: Issues): string {
  const app = str(raw, "app", "", out);
  if (app !== undefined && !isAppSlug(app)) out.add("app", `"${app}" is not in APP_SLUGS (@rello-platform/slugs)`);
  return app ?? "";
}

/** `topics/<app>.yaml`. */
export function validateTopicsFile(raw: unknown, file: string): Checked<HelpTopicsFile> {
  const out = new Issues(file);
  if (!isObj(raw)) {
    out.add("", "must be a mapping with app and topics");
    return done(out, raw as HelpTopicsFile);
  }
  onlyKeys(raw, ["app", "topics"], "", out);
  const app = fileApp(raw, out);
  const topics: HelpTopic[] = [];
  if (!Array.isArray(raw.topics) || raw.topics.length === 0) {
    out.add("topics", "must be a non-empty list");
  } else {
    const keys = new Set<string>();
    raw.topics.forEach((t, i) => {
      const p = join("topics", i);
      if (!isObj(t)) {
        out.add(p, "must be { key, title, blurb, order, featured }");
        return;
      }
      onlyKeys(t, ["key", "title", "blurb", "order", "featured"], p, out);
      const key = str(t, "key", p, out);
      if (key !== undefined) {
        if (!TOPIC_KEY_PATTERN.test(key)) out.add(join(p, "key"), "topic key must be lowercase-hyphenated");
        if (keys.has(key)) out.add(join(p, "key"), `duplicate topic key "${key}"`);
        keys.add(key);
      }
      const title = str(t, "title", p, out, { max: LIMITS.nameMax });
      const blurb = str(t, "blurb", p, out, { max: LIMITS.blurbMax });
      const order = typeof t.order === "number" && Number.isInteger(t.order) && t.order >= 1 ? t.order : undefined;
      if (order === undefined) out.add(join(p, "order"), "must be a whole number from 1");
      const featured = t.featured === undefined ? [] : values(strList(t.featured, join(p, "featured"), out));
      if (featured.length > LIMITS.featuredMax) out.add(join(p, "featured"), `must list 0–${LIMITS.featuredMax} articles`);
      topics.push({ key: key ?? "", title: title ?? "", blurb: blurb ?? "", order: order ?? 0, featured });
    });
  }
  return done(out, { app, topics });
}

/** `glossary/<app>.yaml`. A term may not repeat another term or alias (case-insensitive). */
export function validateGlossaryFile(raw: unknown, file: string): Checked<HelpGlossaryFile> {
  const out = new Issues(file);
  if (!isObj(raw)) {
    out.add("", "must be a mapping with app and terms");
    return done(out, raw as HelpGlossaryFile);
  }
  onlyKeys(raw, ["app", "terms"], "", out);
  const app = fileApp(raw, out);
  const terms: HelpGlossaryTerm[] = [];
  if (!Array.isArray(raw.terms)) {
    out.add("terms", "must be a list");
  } else {
    const seen = new Map<string, string>();
    raw.terms.forEach((t, i) => {
      const p = join("terms", i);
      if (!isObj(t)) {
        out.add(p, "must be { term, meaning, aliases?, seeAlso? }");
        return;
      }
      onlyKeys(t, ["term", "meaning", "aliases", "seeAlso"], p, out);
      const term = str(t, "term", p, out, { max: LIMITS.nameMax });
      const meaning = str(t, "meaning", p, out);
      if (meaning !== undefined && words(meaning) > LIMITS.glossaryMeaningWords) {
        out.add(join(p, "meaning"), `must be at most ${LIMITS.glossaryMeaningWords} words (is ${words(meaning)})`);
      }
      const aliasList = t.aliases === undefined ? [] : strList(t.aliases, join(p, "aliases"), out) ?? [];
      for (const a of aliasList) {
        if (a.value.trim() !== a.value) out.add(join(join(p, "aliases"), a.index), "aliases must have no outer spaces");
      }
      let seeAlso: string | null = null;
      if (t.seeAlso !== undefined && t.seeAlso !== null) {
        const s = str(t, "seeAlso", p, out);
        if (s !== undefined && !SLUG_PATTERN.test(s)) out.add(join(p, "seeAlso"), "must be an article slug");
        seeAlso = s ?? null;
      }
      if (term !== undefined) {
        const names: [string, string][] = [[term, join(p, "term")], ...aliasList.map((a): [string, string] => [a.value, join(join(p, "aliases"), a.index)])];
        for (const [n, np] of names) {
          const f = fold(n);
          const prior = seen.get(f);
          if (prior !== undefined) out.add(np, `"${n}" repeats ${prior}`);
          else seen.set(f, `"${n}" (${np})`);
        }
      }
      terms.push({ term: term ?? "", meaning: meaning ?? "", aliases: values(aliasList), seeAlso });
    });
  }
  return done(out, { app, terms });
}

/** `synonyms/_shared.yaml` (no app) or `synonyms/<app>.yaml`. Keys and words are lowercase with no outer spaces; each lists ≥ 1 word. */
export function validateSynonymsFile(raw: unknown, file: string): Checked<HelpSynonymsFile> {
  const out = new Issues(file);
  if (!isObj(raw)) {
    out.add("", "must be a mapping with synonyms (and app, except _shared.yaml)");
    return done(out, raw as HelpSynonymsFile);
  }
  onlyKeys(raw, ["app", "synonyms"], "", out);
  const shared = (file.split("/").pop() ?? "") === "_shared.yaml";
  let app: string | null = null;
  if (shared) {
    if (raw.app !== undefined) out.add("app", "_shared.yaml applies to every app and names none");
  } else {
    app = fileApp(raw, out);
  }
  const synonyms: Record<string, string[]> = {};
  if (!isObj(raw.synonyms)) {
    out.add("synonyms", "must be a mapping of word → list of words");
  } else {
    for (const [key, list] of Object.entries(raw.synonyms)) {
      const p = join("synonyms", key);
      if (key === "" || key !== key.toLowerCase() || key.trim() !== key) out.add(p, "the word must be lowercase with no outer spaces");
      if (!Array.isArray(list) || list.length === 0) {
        out.add(p, "must list at least one word");
        continue;
      }
      const entries = strList(list, p, out) ?? [];
      for (const e of entries) {
        if (e.value !== e.value.toLowerCase()) out.add(join(p, e.index), "words must be lowercase");
        if (e.value.trim() !== e.value) out.add(join(p, e.index), "words must have no outer spaces"); // HA-41
      }
      synonyms[key] = values(entries);
    }
  }
  return done(out, { app, synonyms });
}

// ─── Front matter ────────────────────────────────────────────────────────────────────────────────────────────────

export const FRONT_MATTER_KEYS: readonly string[] = [
  "title", "type", "topic", "plans", "roles", "routes", "audience", "lastChecked", "checkedAt", "quickAnswer", "path", "shots",
  "video", "related", "shortLink",
];

function validateMarker(m: unknown, p: string, out: Issues): HelpMarker | undefined {
  if (!isObj(m)) {
    out.add(p, "must be { n?, kind, x, y, w?, h? }");
    return undefined;
  }
  onlyKeys(m, ["n", "kind", "x", "y", "w", "h"], p, out);
  const kind = oneOf(m, "kind", ["circle", "box"] as const, p, out);
  const x = fraction(m.x, join(p, "x"), out);
  const y = fraction(m.y, join(p, "y"), out);
  let n: number | undefined;
  if (m.n !== undefined) {
    if (typeof m.n !== "number" || !Number.isInteger(m.n) || m.n < 1 || m.n > LIMITS.markerNumberMax) {
      out.add(join(p, "n"), `must be a whole number from 1 to ${LIMITS.markerNumberMax}`);
    } else n = m.n;
  }
  const withN = n === undefined ? {} : { n };
  if (kind === "circle") {
    if (m.w !== undefined || m.h !== undefined) {
      out.add(p, "a circle has no w or h");
      return undefined;
    }
    return x === undefined || y === undefined ? undefined : { ...withN, kind, x, y };
  }
  if (kind === "box") {
    if (m.w === undefined || m.h === undefined) {
      out.add(p, "a box needs w and h");
      return undefined;
    }
    const w = fraction(m.w, join(p, "w"), out);
    const h = fraction(m.h, join(p, "h"), out);
    if (w === undefined || h === undefined || x === undefined || y === undefined) return undefined;
    if (w === 0 || h === 0) {
      out.add(p, "a box needs w and h above 0");
      return undefined;
    }
    if (x + w > 1 + 1e-9 || y + h > 1 + 1e-9) {
      out.add(p, "the box must sit inside the picture (x + w ≤ 1, y + h ≤ 1)");
      return undefined;
    }
    return { ...withN, kind, x, y, w, h };
  }
  return undefined;
}

/** A list of markers at `p`, each through validateMarker. Undefined when `v` is not a list (reported). */
function markerList(v: unknown, p: string, out: Issues): HelpMarker[] | undefined {
  if (!Array.isArray(v)) {
    out.add(p, "must be a list");
    return undefined;
  }
  return v.map((m, j) => validateMarker(m, join(p, j), out)).filter((m): m is HelpMarker => m !== undefined);
}

/**
 * Checks a list of screenshot markers with the front matter's rules (kind, x/y in [0, 1], a box inside the picture,
 * no unknown key). The build checks `images/<app>/manifest.json` markers with it (HA-45); `base` is the list's issue
 * path there (e.g. `shots.pfp.rate-widget.list.markers`), so an issue names the marker as `<base>[<i>]`.
 */
export function validateMarkers(raw: unknown, file: string, base: string): Checked<HelpMarker[]> {
  const out = new Issues(file);
  return done(out, markerList(raw, base, out) ?? []);
}

function validateShots(v: unknown, out: Issues): HelpShotRef[] {
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v)) {
    out.add("shots", "must be a list of { id, standIn?, markers? }");
    return [];
  }
  const ids = new Set<string>();
  const shots: HelpShotRef[] = [];
  v.forEach((s, i) => {
    const p = join("shots", i);
    if (!isObj(s)) {
      out.add(p, "must be { id, standIn?, markers? }");
      return;
    }
    onlyKeys(s, ["id", "standIn", "markers"], p, out);
    const id = str(s, "id", p, out);
    if (id !== undefined) {
      if (!SHOT_ID_PATTERN.test(id)) out.add(join(p, "id"), `"${id}" is not a shot id (e.g. pfp.account-menu.open)`);
      else if (ids.has(id)) out.add(join(p, "id"), `duplicate shot "${id}"`);
      ids.add(id);
    }
    if (s.standIn !== undefined && typeof s.standIn !== "boolean") out.add(join(p, "standIn"), "must be true or false");
    const markers = s.markers === undefined ? undefined : markerList(s.markers, join(p, "markers"), out);
    shots.push({ id: id ?? "", ...(s.standIn === true ? { standIn: true } : {}), ...(markers ? { markers } : {}) });
  });
  return shots;
}

/** R-111: the video file names in front matter: lowercase words joined by hyphens, then the kind's extension. */
const VIDEO_FILE_PATTERN = {
  src: /^[a-z0-9]+(?:-[a-z0-9]+)*\.mp4$/,
  captions: /^[a-z0-9]+(?:-[a-z0-9]+)*\.vtt$/,
  poster: /^[a-z0-9]+(?:-[a-z0-9]+)*\.webp$/,
} as const;
/** R-208: the phone's film and poster end -phone, so nobody takes one for its sibling. */
const PHONE_FILE_PATTERN = { src: /^[a-z0-9]+(?:-[a-z0-9]+)*-phone\.mp4$/, poster: /^[a-z0-9]+(?:-[a-z0-9]+)*-phone\.webp$/ } as const;
/** R-111: the article types a video belongs to. */
const VIDEO_ARTICLE_TYPES: readonly HelpArticleType[] = ["how-to", "getting-started"];
/** R-111: a chapter id (the player's anchor is `video-<id>`). */
const CHAPTER_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** Characters a plain-text chapter title may not hold (Markdown and markup). */
const NOT_PLAIN = /[*_`[\]{}<>#|\\]/;

/** R-111 point 3: each chapter's id, title and start, in order. The "before the end" rule needs the file (scripts/video-files.ts). */
function chapterList(v: unknown, out: Issues): HelpVideoChapter[] | undefined {
  const p = "video.chapters";
  if (v === undefined || v === null) {
    out.add(p, "is required: a list of { id, title, startSeconds } (empty when the video has no chapters)");
    return undefined;
  }
  if (!Array.isArray(v)) {
    out.add(p, `must be a list, got ${typeof v}`);
    return undefined;
  }
  const chapters: HelpVideoChapter[] = [];
  const ids = new Set<string>();
  let prev: number | null = null;
  let ok = true;
  v.forEach((c, i) => {
    const at = join(p, i);
    if (!isObj(c)) {
      out.add(at, "must be { id, title, startSeconds }");
      ok = false;
      return;
    }
    onlyKeys(c, ["id", "title", "startSeconds"], at, out);
    const id = str(c, "id", at, out);
    if (id !== undefined && !CHAPTER_ID_PATTERN.test(id)) {
      out.add(join(at, "id"), "must be lowercase words joined by hyphens");
      ok = false;
    } else if (id !== undefined && ids.has(id)) {
      out.add(join(at, "id"), `duplicate chapter id "${id}"`);
      ok = false;
    }
    if (id !== undefined) ids.add(id);
    const title = str(c, "title", at, out, { max: 80 });
    if (title !== undefined && NOT_PLAIN.test(title)) {
      out.add(join(at, "title"), "must be plain text (no Markdown or markup characters)");
      ok = false;
    }
    const start = c.startSeconds;
    if (typeof start !== "number" || !Number.isInteger(start) || start < 0) {
      out.add(join(at, "startSeconds"), "must be a whole number of seconds, 0 or more");
      ok = false;
    } else if (i === 0 && start !== 0) {
      out.add(join(at, "startSeconds"), "the first chapter starts at 0");
      ok = false;
    } else if (prev !== null && start <= prev) {
      out.add(join(at, "startSeconds"), `must be after the chapter before it (${prev}): chapters are in order`);
      ok = false;
    }
    if (typeof start === "number" && Number.isInteger(start)) prev = start;
    if (id === undefined || title === undefined || typeof start !== "number") ok = false;
    else chapters.push({ id, title, startSeconds: start });
  });
  return ok ? chapters : undefined;
}

/** R-208: a video's film for a phone. Whole or not there: every key is required. */
function validatePhone(v: unknown, out: Issues): HelpVideoPhoneFrontMatter | null {
  const p = "video.phone";
  if (!isObj(v)) {
    out.add(p, "must be { src, poster, madeFrom }");
    return null;
  }
  onlyKeys(v, ["src", "poster", "madeFrom"], p, out);
  const src = str(v, "src", p, out);
  const poster = str(v, "poster", p, out);
  const madeFrom = str(v, "madeFrom", p, out);
  let ok = true;
  for (const [k, val, ending] of [["src", src, "-phone.mp4"], ["poster", poster, "-phone.webp"]] as const) {
    if (val !== undefined && !PHONE_FILE_PATTERN[k].test(val)) {
      out.add(join(p, k), `must be a file name in videos/<app>/ ending ${ending}: lowercase words joined by hyphens (got ${JSON.stringify(val)})`);
      ok = false;
    }
  }
  if (madeFrom !== undefined && !/^[0-9a-f]{8}$/.test(madeFrom)) {
    out.add(join(p, "madeFrom"), `must be the first 8 of the sha256 of the computer's film, in quotes (got ${JSON.stringify(madeFrom)})`);
    ok = false;
  }
  return ok && src !== undefined && poster !== undefined && madeFrom !== undefined ? { src, poster, madeFrom } : null;
}

function validateVideo(v: unknown, type: HelpArticleType | undefined, out: Issues): HelpVideoFrontMatter | null {
  if (v === undefined || v === null) {
    if (type === "how-to") out.add("video", "every how-to has a video slot: set video: coming-soon (PLAN line 33)");
    return null;
  }
  if (type !== undefined && !VIDEO_ARTICLE_TYPES.includes(type)) {
    out.add("video", `only a ${VIDEO_ARTICLE_TYPES.join(" or ")} article has a video (R-111); this one is ${type}`);
    return null;
  }
  if (v === "coming-soon") return "coming-soon";
  if (!isObj(v)) {
    out.add("video", "must be coming-soon or { src, captions, poster?, phone?, section?, chapters }");
    return null;
  }
  onlyKeys(v, ["src", "captions", "poster", "phone", "section", "chapters"], "video", out);
  const src = str(v, "src", "video", out);
  const captions = str(v, "captions", "video", out);
  const poster = v.poster === undefined ? undefined : str(v, "poster", "video", out);
  const kinds = { src: ".mp4 (H.264)", captions: ".vtt (WebVTT)", poster: ".webp" } as const;
  let named = true;
  for (const [k, val] of [["src", src], ["captions", captions], ["poster", poster]] as const) {
    if (val !== undefined && !VIDEO_FILE_PATTERN[k].test(val)) {
      out.add(join("video", k), `must be a file name in videos/<app>/ ending ${kinds[k]}: lowercase words joined by hyphens (got ${JSON.stringify(val)})`);
      named = false;
    }
  }
  // R-113: one section of the article, by its ## heading's id. That the heading exists and holds steps needs the
  // compiled body, so the build checks it (src/build/bundle.ts).
  const section = v.section === undefined ? undefined : str(v, "section", "video", out);
  if (section !== undefined && !CHAPTER_ID_PATTERN.test(section)) {
    out.add(join("video", "section"), `must be the id of a ## heading: lowercase words joined by hyphens (got ${JSON.stringify(section)})`);
    named = false;
  }
  const phone = v.phone === undefined ? undefined : validatePhone(v.phone, out);
  const chapters = chapterList(v.chapters, out);
  if (phone === null || src === undefined || captions === undefined || chapters === undefined || !named || (v.section !== undefined && section === undefined)) return null;
  return { src, captions, ...(poster !== undefined ? { poster } : {}), ...(phone !== undefined ? { phone } : {}), ...(section !== undefined ? { section } : {}), chapters };
}

/** One article's front matter. Fills defaults: routes/path/shots/related → [], video → null, shortLink → null. */
export function validateFrontMatter(raw: unknown, file: string, ctx: FrontMatterContext): Checked<HelpArticleFrontMatter> {
  const out = new Issues(file);
  if (!isObj(raw)) {
    out.add("", "front matter must be a mapping of keys");
    return done(out, raw as HelpArticleFrontMatter);
  }
  onlyKeys(raw, FRONT_MATTER_KEYS, "", out);

  const type = oneOf(raw, "type", ARTICLE_TYPES, "", out);
  const title = str(raw, "title", "", out, { min: LIMITS.titleMin, max: LIMITS.titleMax });
  if (title !== undefined && type === "how-to") {
    const first = title.split(/\s+/)[0] ?? "";
    if (!HOW_TO_VERBS.includes(first)) out.add("title", `a how-to title starts with a verb from HOW_TO_VERBS (got "${first}")`);
  }

  const topic = str(raw, "topic", "", out);
  if (topic !== undefined && !ctx.topicKeys.has(topic)) out.add("topic", `"${topic}" is not a topic in topics/${ctx.app.app}.yaml`);

  let plans: string[] = [];
  if (raw.plans === undefined || raw.plans === null) {
    out.add("plans", "is required: plan keys from apps/<app>.yaml, or [all]");
  } else {
    const list = strList(raw.plans, "plans", out);
    plans = values(list);
    if (Array.isArray(raw.plans) && raw.plans.length === 0) out.add("plans", "must list at least one plan, or [all]");
    if (plans.includes(ALL_PLANS)) {
      if (plans.length > 1) out.add("plans", "[all] stands alone");
    } else if (list) {
      for (const e of list) {
        if (!Object.hasOwn(ctx.app.plans, e.value)) out.add(join("plans", e.index), `"${e.value}" is not a plan in apps/${ctx.app.app}.yaml`);
      }
      const known = plans.filter((k) => Object.hasOwn(ctx.app.plans, k));
      // R-121: with no plan of the app on sale yet, there is no on-sale plan to add.
      if (hasPlanOnSale(ctx.app.plans) && known.length > 0 && known.length === plans.length && !known.some((k) => ctx.app.plans[k]?.onSale)) {
        out.add("plans", "lists only plans that are not on sale; add the on-sale plan the same screen serves (R-11)");
      }
    }
  }

  // R-121: who it is for. Left out = everyone; an empty list is refused, so "everyone" is never a slip.
  const roleEntries = raw.roles === undefined ? [] : strList(raw.roles, "roles", out) ?? [];
  const roles = values(roleEntries);
  if (Array.isArray(raw.roles) && raw.roles.length === 0) out.add("roles", "must list at least one role; leave roles out for everyone");
  for (const e of roleEntries) {
    const role = ctx.app.roles?.find((r) => r.key === e.value);
    const covered = role?.alsoReads.find((k) => roles.includes(k));
    if (!role) out.add(join("roles", e.index), `"${e.value}" is not a role in apps/${ctx.app.app}.yaml`);
    else if (covered !== undefined) out.add(join("roles", e.index), `"${e.value}" already reads what "${covered}" reads (alsoReads in apps/${ctx.app.app}.yaml); list "${covered}" alone`);
  }

  let routes: string[] = [];
  if (raw.routes !== undefined && raw.routes !== null) {
    const list = strList(raw.routes, "routes", out);
    routes = values(list);
    for (const e of list ?? []) {
      if (!ROUTE_PATTERN.test(e.value)) {
        out.add(join("routes", e.index), `"${e.value}" is not an app path (e.g. /dashboard/rates, /dashboard/loan-programs/[slug], /dashboard/settings?tab=billing)`);
      } else {
        const why = unlistedScreen(e.value, ctx.app);
        if (why !== null) out.add(join("routes", e.index), why);
      }
    }
  }
  if (type !== undefined && ROUTED_TYPES.includes(type) && routes.length === 0 && !out.list.some((i) => i.path.startsWith("routes"))) {
    out.add("routes", `a ${type} needs at least one route (the screen it belongs to)`);
  }

  const audience = oneOf(raw, "audience", AUDIENCES, "", out);

  const lastChecked = str(raw, "lastChecked", "", out);
  if (lastChecked !== undefined) {
    if (!isCalendarDate(lastChecked)) out.add("lastChecked", `"${lastChecked}" is not a calendar date (YYYY-MM-DD)`);
    else if (lastChecked > ctx.today) out.add("lastChecked", `${lastChecked} is in the future (today ${ctx.today})`);
  }

  let checkedAt: string | undefined;
  if (typeof raw.checkedAt === "number") {
    out.add("checkedAt", "must be quoted: YAML read this SHA as a number");
  } else {
    checkedAt = str(raw, "checkedAt", "", out);
    if (checkedAt !== undefined && !COMMIT_PATTERN.test(checkedAt)) out.add("checkedAt", `"${checkedAt}" is not a commit SHA (7–40 lowercase hex)`);
  }

  const quickAnswer = str(raw, "quickAnswer", "", out);
  if (quickAnswer !== undefined && words(quickAnswer) > LIMITS.quickAnswerWords) {
    out.add("quickAnswer", `must be at most ${LIMITS.quickAnswerWords} words (is ${words(quickAnswer)})`);
  }

  let path: string[] = [];
  if (raw.path !== undefined && raw.path !== null) {
    const list = strList(raw.path, "path", out);
    path = values(list);
    if (Array.isArray(raw.path) && (raw.path.length < LIMITS.pathMin || raw.path.length > LIMITS.pathMax)) {
      out.add("path", `must have ${LIMITS.pathMin}–${LIMITS.pathMax} steps`);
    }
    for (const e of list ?? []) {
      if (e.value.length > LIMITS.pathItemMax) out.add(join("path", e.index), `must be at most ${LIMITS.pathItemMax} characters`);
    }
  }

  const shots = validateShots(raw.shots, out);
  const video = validateVideo(raw.video, type, out);

  let related: string[] = [];
  if (raw.related !== undefined && raw.related !== null) {
    const list = strList(raw.related, "related", out);
    related = values(list);
    if (Array.isArray(raw.related) && raw.related.length > LIMITS.relatedMax) out.add("related", `must list 0–${LIMITS.relatedMax} articles`);
    for (const e of list ?? []) {
      if (!SLUG_PATTERN.test(e.value)) out.add(join("related", e.index), `"${e.value}" is not an article slug`);
    }
  }

  let shortLink: string | null = null;
  if (raw.shortLink !== undefined && raw.shortLink !== null) {
    const s = str(raw, "shortLink", "", out);
    if (s !== undefined && !SHORT_LINK_PATTERN.test(s)) out.add("shortLink", `"${s}" is not a short link (3–40 of a-z, 0-9, -)`);
    shortLink = s ?? null;
  }

  return done(out, {
    title: title ?? "",
    type: type ?? "how-to",
    topic: topic ?? "",
    plans,
    roles,
    routes,
    audience: audience ?? "everyone",
    lastChecked: lastChecked ?? "",
    checkedAt: checkedAt ?? "",
    quickAnswer: quickAnswer ?? "",
    path,
    shots,
    video,
    related,
    shortLink,
  });
}

// ─── Across files ────────────────────────────────────────────────────────────────────────────────────────────────

/** Checks one app's files together: slugs, links between articles, featured and seeAlso, and that every file is this app's. */
export function validateLibrary(lib: HelpLibrary): SchemaIssue[] {
  const issues: SchemaIssue[] = [];
  const app = lib.app.app;
  const add = (file: string, path: string, message: string) => issues.push({ file, path, message });

  const owned: [string, string | null][] = [
    ["topics", lib.topics.app],
    ["glossary", lib.glossary.app],
    ...lib.synonyms.filter((s) => s.app !== null).map((s): [string, string | null] => ["synonyms", s.app]),
  ];
  for (const [kind, fileAppSlug] of owned) {
    if (fileAppSlug !== app) add(`${kind}/${fileAppSlug ?? "?"}.yaml`, "app", `belongs to "${fileAppSlug}", but this library is ${app}`);
  }

  const slugs = new Set<string>();
  const shortLinks = new Map<string, string>();
  for (const a of lib.articles) {
    if (!SLUG_PATTERN.test(a.slug) || a.slug.length > SLUG_MAX) {
      add(a.file, "slug", `"${a.slug}" is not a slug: the file name must be lowercase-hyphenated, ≤ ${SLUG_MAX} characters`);
    }
    if (slugs.has(a.slug)) add(a.file, "slug", `duplicate slug "${a.slug}"`);
    slugs.add(a.slug);
    const sl = a.frontMatter.shortLink;
    if (sl !== null) {
      const prior = shortLinks.get(sl);
      if (prior !== undefined) add(a.file, "shortLink", `duplicate short link "${sl}" (also ${prior})`);
      else shortLinks.set(sl, a.file);
    }
  }
  for (const a of lib.articles) {
    a.frontMatter.related.forEach((r, i) => {
      if (r === a.slug) add(a.file, join("related", i), "an article cannot relate to itself");
      else if (!slugs.has(r)) add(a.file, join("related", i), `no article "${r}" in articles/${app}/`);
    });
  }
  lib.topics.topics.forEach((t, i) => {
    t.featured.forEach((s, j) => {
      if (!slugs.has(s)) add(`topics/${app}.yaml`, join(join(join("topics", i), "featured"), j), `no article "${s}" in articles/${app}/`);
    });
  });
  lib.glossary.terms.forEach((t, i) => {
    if (t.seeAlso !== null && !slugs.has(t.seeAlso)) add(`glossary/${app}.yaml`, join(join("terms", i), "seeAlso"), `no article "${t.seeAlso}" in articles/${app}/`);
  });
  return issues;
}

// ─── A step's goTo (R-19) ────────────────────────────────────────────────────────────────────────────────────────

/**
 * Checks the shape of a step's `goTo` (R-19): `path` in the front matter's route syntax, `guide` lowercase-hyphen.
 * `base` is the issue path of the step (the build passes e.g. `step`). Whether the guide key exists on the page is the
 * app's runtime check, so no app list lives here.
 */
export function validateGoTo(raw: unknown, file: string, base: string): Checked<HelpGoTo> {
  const out = new Issues(file);
  const p = join(base, "goTo");
  if (!isObj(raw)) {
    out.add(p, "must be { path, guide }");
    return done(out, raw as HelpGoTo);
  }
  onlyKeys(raw, ["path", "guide"], p, out);
  const path = str(raw, "path", p, out);
  if (path !== undefined && !ROUTE_PATTERN.test(path)) {
    out.add(join(p, "path"), `"${path}" is not an app path (e.g. /dashboard/rate-widget, /dashboard/settings?tab=billing)`);
  }
  const guide = str(raw, "guide", p, out);
  if (guide !== undefined && !GUIDE_KEY_PATTERN.test(guide)) {
    out.add(join(p, "guide"), `"${guide}" must be the app's data-guide key: lowercase-hyphenated words, joined by ":" (e.g. section:lenders)`);
  }
  return done(out, { path: path ?? "", guide: guide ?? "" });
}

// ─── Help events (R-10) ──────────────────────────────────────────────────────────────────────────────────────────

/** Validates a `HelpFeedbackEvent` or `HelpSearchMissEvent` body exactly (PFP's POST /api/help/events reads this). */
export function validateHelpEvent(raw: unknown): Checked<HelpEvent> {
  const out = new Issues("event");
  if (!isObj(raw)) {
    out.add("", "must be an object");
    return done(out, raw as HelpEvent);
  }
  const kind = oneOf(raw, "kind", ["helpful", "search-zero"] as const, "", out);
  const common = ["kind", "app", "bundleCommit", "clientEventId"];
  const app = str(raw, "app", "", out);
  if (app !== undefined && !isAppSlug(app)) out.add("app", `"${app}" is not in APP_SLUGS`);
  const bundleCommit = str(raw, "bundleCommit", "", out);
  if (bundleCommit !== undefined && !HELP_EVENT_COMMIT_PATTERN.test(bundleCommit)) out.add("bundleCommit", "must be the bundle's full commit SHA (40 lowercase hex)");
  const clientEventId = str(raw, "clientEventId", "", out, { max: LIMITS.clientEventIdMax });
  if (clientEventId !== undefined && !CLIENT_EVENT_ID_PATTERN.test(clientEventId)) out.add("clientEventId", "must be 8–100 letters, digits, '-' or '_'");

  if (kind === "helpful") {
    onlyKeys(raw, [...common, "slug", "helpful", "note"], "", out);
    const slug = str(raw, "slug", "", out);
    if (slug !== undefined && !SLUG_PATTERN.test(slug)) out.add("slug", "must be an article slug");
    if (typeof raw.helpful !== "boolean") out.add("helpful", "must be true or false");
    let note: string | null = null;
    if (raw.note !== undefined && raw.note !== null) {
      if (typeof raw.note !== "string") out.add("note", "must be text or null");
      else if (raw.note.length > LIMITS.noteMax) out.add("note", `must be at most ${LIMITS.noteMax} characters (is ${raw.note.length})`);
      else note = raw.note.trim() === "" ? null : raw.note.trim();
    }
    if (note !== null && raw.helpful === true) out.add("note", 'a note goes only with helpful: false ("What were you looking for?")');
    return done(out, {
      kind,
      app: app ?? "",
      slug: slug ?? "",
      helpful: raw.helpful === true,
      note,
      bundleCommit: bundleCommit ?? "",
      clientEventId: clientEventId ?? "",
    });
  }
  if (kind === "search-zero") {
    onlyKeys(raw, [...common, "query", "surface"], "", out);
    const query = str(raw, "query", "", out, { max: LIMITS.queryMax });
    if (query !== undefined && query !== query.toLowerCase()) out.add("query", "must be lowercase (the app lowercases it before sending)");
    if (query !== undefined && query !== query.trim()) out.add("query", "must be trimmed (the app trims it before sending)");
    const surface = oneOf(raw, "surface", ["center", "bubble"] as const, "", out);
    return done(out, {
      kind,
      app: app ?? "",
      query: query ?? "",
      surface: surface ?? "center",
      bundleCommit: bundleCommit ?? "",
      clientEventId: clientEventId ?? "",
    });
  }
  // `kind` was missing or unknown, so `out` already holds that issue and this value is never returned as ok.
  return done(out, raw as unknown as HelpEvent);
}
