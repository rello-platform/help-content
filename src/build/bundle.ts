/**
 * One app's validated library → `bundle.json` + `current.json` (platform spec §4.2 steps 2–9). Pure: the caller
 * (`scripts/build.ts`) reads the files, git and the image manifest and hands them in.
 *
 * Any refusal leaves `bundle` null: a refused build writes nothing. Issues carry a line when the build knows it
 * (article bodies) and a schema path otherwise (front matter and YAML files); the caller maps a path to its line.
 */
import { createHash } from "node:crypto";
import { HELP_SUPPORT, type HelpLibrary } from "../schema.js";
import {
  HELP_BUNDLE_SCHEMA_VERSION,
  type HelpArticle,
  type HelpArticleType,
  type HelpBlock,
  type HelpBundle,
  type HelpCalloutKind,
  type HelpGlossaryTerm,
  type HelpImage,
  type HelpImageVariant,
  type HelpMarker,
  type HelpNames,
  type HelpPointer,
  type HelpRole,
  type HelpTopic,
  type HelpVideo,
  type HelpVideoPhone,
} from "../types.js";
import { roleNameProblems } from "./app-roles.js";
import { bannedHits, brandHits, brandRules, type BrandPlace } from "./brand.js";
import { stableStringify } from "./json.js";
import { compileBody, compileInlineText, fold, substPlain, type BuildRule, type CompileContext } from "./markdown.js";
import { outlinesClearOf } from "./outlines.js";
import { READING, readingScore, wordsIn, type ProseUnit } from "./reading.js";
import { buildSearch } from "./search.js";
import { stepBlocks } from "./steps.js";

export interface BuildIssue {
  file: string;
  /** Known for article bodies; null when `path` locates it. */
  line: number | null;
  /** Schema path in `file` (`title`, `terms[3].meaning`), or "" when `line` is known. */
  path: string;
  rule: BuildRule;
  message: string;
}

/** One shot from `images/<app>/manifest.json`, with each picture's content-addressed `src` already worked out. */
export interface ManifestShot {
  alt: string;
  shotAt: string | null;
  markers: HelpMarker[];
  desktop: HelpImageVariant;
  phone?: HelpImageVariant;
}

export interface BuildArticleInput {
  file: string;
  slug: string;
  body: string;
  /** The file line of the body's first line. */
  bodyLine: number;
  /** Committer time of the last commit that touched the file; null when it has none yet (uncommitted). */
  updatedAt: string | null;
}

export interface BuildInput {
  library: HelpLibrary;
  articles: BuildArticleInput[];
  /** Every other app's display name, from its own apps/<app>.yaml (R-8: another app's name is refused). */
  otherApps: { app: string; name: string }[];
  manifest: Record<string, ManifestShot>;
  manifestFile: string;
  /** R-111: slug → its ready video as measured from its files (scripts/video-files.ts); absent for coming-soon. */
  videos?: Record<string, { durationSeconds: number; src: string; captions: string; poster?: string; phone?: HelpVideoPhone }>;
  commit: string;
  /** ISO, UTC. Also `builtAt`, so the same commit always gives the same bytes. */
  commitTime: string;
}

export interface BuildResult {
  issues: BuildIssue[];
  bundle: HelpBundle | null;
  bundleJson: string | null;
  pointer: HelpPointer | null;
  pointerJson: string | null;
  stats: { articles: number; terms: number; shots: number; standIns: number; gradeMax: number; videoSlots: number; videosReady: number };
  /** Facts worth printing that are not refusals (an uncommitted article's updatedAt). */
  notes: string[];
}

const TYPE_ORDER: readonly HelpArticleType[] = ["getting-started", "how-to", "troubleshooting", "explainer", "faq"];

interface Seen {
  text: string;
  file: string;
  line: number | null;
  path: string;
}

function byString(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * The compile steps, a parameter so a test can stand in a faulty compiler (HA-183: a compiler fault must end as the
 * named "output" refusal, never a throw). Every real build uses COMPILER.
 */
export interface Compiler {
  body: typeof compileBody;
  inlineText: typeof compileInlineText;
}
export const COMPILER: Compiler = { body: compileBody, inlineText: compileInlineText };

/**
 * R-111: a ready video's transcript is the article's own steps (R-88: the steps are the truth), never typed apart from
 * them: each step's title in bold, then its body. Pictures and "Take me there" stay with the article.
 */
/**
 * R-113: the blocks of one `##` section of an article body, from just after the heading whose id is `section` up to the
 * next `##` heading (or the end). With no section, the whole body. null when no `##` heading has that id. The one place
 * a section is cut out: the bundle's transcript (below) and the recorder's captions and chapters
 * (scripts/record-core.ts stepWords) both read it.
 */
export function sectionBody(body: HelpBlock[], section: string | undefined): HelpBlock[] | null {
  if (section === undefined) return body;
  const at = body.findIndex((b) => b.t === "h2" && b.id === section);
  if (at === -1) return null;
  const next = body.findIndex((b, i) => i > at && b.t === "h2");
  return body.slice(at + 1, next === -1 ? body.length : next);
}

/** R-113: the ids of the `##` sections that hold steps, in order (a refusal names them). */
export function stepSections(body: HelpBlock[]): string[] {
  const out: string[] = [];
  for (const b of body) {
    if (b.t !== "h2") continue;
    if (stepBlocks(sectionBody(body, b.id) ?? []).some((x) => x.items.length > 0)) out.push(b.id);
  }
  return out;
}

export function transcriptOf(body: HelpBlock[]): HelpBlock[] {
  const out: HelpBlock[] = [];
  // One count across every step the video covers, whatever blocks hold them: the app's page numbers them so (HA-1350).
  let n = 0;
  for (const block of stepBlocks(body)) {
    block.items.forEach((s) => {
      n += 1;
      out.push({ t: "p", c: [{ t: "strong", c: [{ t: "text", v: `${n}. ${s.title}` }] }] });
      out.push(...s.body.filter((b) => b.t !== "figure"));
    });
  }
  return out;
}

/**
 * R-121: every declared role that reads an article naming `named`: those roles, and each role whose `alsoReads` names
 * one of them. The one place `alsoReads` is applied, so an app only looks for the reader's role in the bundle's list.
 */
function readersOf(declared: readonly HelpRole[], named: readonly string[]): string[] {
  return declared.filter((r) => named.includes(r.key) || r.alsoReads.some((k) => named.includes(k))).map((r) => r.key);
}

export function buildBundle(input: BuildInput, compile: Compiler = COMPILER): BuildResult {
  const { library } = input;
  const app = library.app.app;
  const issues: BuildIssue[] = [];
  const seen: Seen[] = [];
  const notes: string[] = [];

  // Filled in field by field below, each through `emit`: a later field may use an earlier one ({{app}} in helpTitle).
  const names: HelpNames = {
    app: library.app.name,
    helpTitle: library.app.helpTitle,
    supportName: HELP_SUPPORT.supportName,
    supportEmail: HELP_SUPPORT.supportEmail,
  };
  const planNames: Record<string, string> = Object.fromEntries(Object.entries(library.app.plans).map(([k, p]) => [k, p.name]));
  /** folded term or alias → the term, from the emitted glossary (filled in below, before any article compiles). */
  const terms = new Map<string, string>();

  /** A context whose every report lands at `file` + (`line` when known, else `path`). */
  const context = (file: string, path: string, lineOffset: number, shots: ReadonlySet<string>, prose: ProseUnit[] | null, titles: ReadonlyMap<string, string>): CompileContext => ({
    file,
    lineOffset,
    names,
    planNames,
    app: library.app,
    terms,
    titles,
    shots,
    usedShots: new Set(),
    tokens: [],
    issue: (rule, line, message) => issues.push({ file, line: path ? null : line, path, rule, message }),
    visible: (text, line) => seen.push({ text, file, line: path ? null : line, path }),
    prose: (text, line) => prose?.push({ text, line: path ? null : line }),
  });
  /**
   * Every customer string outside an article body enters the bundle through here (HA-44): names, plan names, titles,
   * breadcrumbs, glossary, topics and image alt text. It substitutes {{app}} / {{plan:<key>}} / {{support}}, refuses an
   * unknown token or a "{{" left over (naming `file` + `path`), and records the result for the brand and banned-word
   * scans. Article bodies take the same substitution in markdown.ts and are scanned from their compiled blocks.
   * `scan: false` is only for the template-supplied support address (R-15: allowed when the template supplies it).
   */
  const emit = (text: string, file: string, path: string, scan = true): string => {
    const v = substPlain(text, null, context(file, path, 0, new Set(), null, new Map()));
    if (scan) seen.push({ text: v, file, line: null, path });
    return v;
  };

  // Names and plans are visible (the panel title, plan pills).
  const appFile = `apps/${app}.yaml`;
  const brandFile = "PLATFORM_BRAND (@rello-platform/slugs)";
  for (const p of roleNameProblems(library.app)) issues.push({ file: appFile, line: null, path: p.path, rule: "schema", message: `${p.path}: ${p.message}` });
  names.app = emit(library.app.name, appFile, "name");
  names.helpTitle = emit(library.app.helpTitle, appFile, "helpTitle");
  names.supportName = emit(HELP_SUPPORT.supportName, brandFile, "HELP_SUPPORT.supportName");
  names.supportEmail = emit(HELP_SUPPORT.supportEmail, brandFile, "HELP_SUPPORT.supportEmail", false);
  for (const key of Object.keys(planNames)) planNames[key] = emit(planNames[key] ?? "", appFile, `plans.${key}.name`);
  const plans = Object.entries(library.app.plans).map(([key, p]) => ({ key, name: planNames[key] ?? p.name, onSale: p.onSale }));
  // One key for each plan name, the first in the app file: rello-ui prints a name per key. Comes out when rello-ui compares names.
  const oneKeyPerName = (keys: string[]): string[] =>
    keys.filter((key) => {
      const plan = plans.find((p) => p.key === key);
      return !plan || plans.find((p) => p.name === plan.name && keys.includes(p.key)) === plan;
    });

  // The glossary before the articles: {{term:…}} looks a term up by its emitted name.
  const glossaryFile = `glossary/${app}.yaml`;
  const glossary: HelpGlossaryTerm[] = library.glossary.terms.map((t, i) => ({
    term: emit(t.term, glossaryFile, `terms[${i}].term`),
    meaning: emit(t.meaning, glossaryFile, `terms[${i}].meaning`),
    aliases: t.aliases.map((a, j) => emit(a, glossaryFile, `terms[${i}].aliases[${j}]`)),
    seeAlso: t.seeAlso,
  }));
  for (const t of glossary) {
    terms.set(fold(t.term), t.term);
    for (const a of t.aliases) terms.set(fold(a), t.term);
  }

  // Titles first: [[slug]] shows the target's title.
  const titles = new Map<string, string>();
  const byFile = new Map(input.articles.map((a) => [a.slug, a]));
  for (const la of library.articles) titles.set(la.slug, emit(la.frontMatter.title, la.file, "title"));

  const articles: HelpArticle[] = [];
  const images: Record<string, HelpImage> = {};
  let gradeMax = 0;
  for (const la of [...library.articles].sort((a, b) => byString(a.slug, b.slug))) {
    const fm = la.frontMatter;
    const src = byFile.get(la.slug);
    if (!src) {
      issues.push({ file: la.file, line: 1, path: "", rule: "markdown", message: "the article body could not be read" });
      continue;
    }
    const declared = new Set(fm.shots.map((s) => s.id));
    const prose: ProseUnit[] = [];
    const bodyCtx = context(la.file, "", src.bodyLine - 1, declared, prose, titles);
    const quickAnswer = compile.inlineText(fm.quickAnswer, context(la.file, "quickAnswer", 0, declared, prose, titles), null);
    const body = compile.body(src.body, bodyCtx);
    const path = fm.path.map((p, i) => emit(p, la.file, `path[${i}]`));

    let video: HelpVideo | null = null;
    if (fm.video === "coming-soon") video = { status: "coming-soon" };
    else if (fm.video !== null) {
      // R-111: the files were read and measured by scripts/video-files.ts; the running time is never typed.
      const measured = input.videos?.[la.slug];
      if (!measured) {
        issues.push({ file: la.file, line: null, path: "video.src", rule: "schema", message: "the video's files were not measured, so its running time is unknown; nothing is written" });
      } else {
        // R-113: a video that names a section covers that section's steps only; with none, the whole article.
        const section = fm.video.section;
        const covered = sectionBody(body, section);
        const named = `a video's section is the id of a ## heading that holds steps: ${stepSections(body).join(", ") || "(this article has none)"} (R-113)`;
        const chapters = fm.video.chapters.map((c, i) => ({ id: c.id, title: emit(c.title, la.file, `video.chapters[${i}].title`), startSeconds: c.startSeconds }));
        if (covered === null) {
          issues.push({ file: la.file, line: null, path: "video.section", rule: "schema", message: `the video's section "${section ?? ""}" is not a section of this article; ${named}` });
        } else if (section !== undefined && !stepBlocks(covered).some((b) => b.items.length > 0)) {
          issues.push({ file: la.file, line: null, path: "video.section", rule: "schema", message: `the video's section "${section ?? ""}" holds no steps; ${named}` });
        } else video = {
          status: "ready",
          src: measured.src,
          captions: measured.captions,
          ...(measured.poster ? { poster: measured.poster } : {}),
          ...(measured.phone ? { phone: measured.phone } : {}),
          transcript: transcriptOf(covered),
          durationSeconds: measured.durationSeconds,
          chapters,
        };
      }
    }

    // Shots: every declared shot is in the image manifest, or is a stand-in (platform spec §4.1).
    fm.shots.forEach((ref, i) => {
      const m = input.manifest[ref.id];
      const standIn = ref.standIn === true;
      if (!m && !standIn) {
        issues.push({ file: la.file, line: null, path: `shots[${i}].id`, rule: "shot", message: `shot "${ref.id}" is not in ${input.manifestFile} and is not a standIn` });
        return;
      }
      if (images[ref.id]) return;
      const markers = ref.markers ?? m?.markers ?? [];
      if (m) {
        const alt = emit(m.alt, input.manifestFile, `shots.${ref.id}.alt`);
        // The one place an outline is moved clear of what it marks; the manifest keeps the measured place.
        const drawn = outlinesClearOf(markers, m.desktop);
        images[ref.id] = { id: ref.id, alt, desktop: m.desktop, ...(m.phone ? { phone: m.phone } : {}), markers: drawn, standIn, shotAt: m.shotAt };
      } else {
        images[ref.id] = { id: ref.id, alt: null, desktop: null, markers, standIn: true, shotAt: null };
      }
    });

    const score = readingScore(prose);
    gradeMax = Math.max(gradeMax, score.grade);
    if (score.words >= READING.minWords && score.grade > READING.maxGrade) {
      const hard = score.hardest ? ` Hardest sentence${score.hardest.line ? ` (line ${score.hardest.line})` : ""}: "${score.hardest.text}"` : "";
      issues.push({
        file: la.file,
        line: 1,
        path: "",
        rule: "reading-level",
        message: `grade ${score.grade.toFixed(1)} is above ${READING.maxGrade.toFixed(1)} over ${score.words} words (Flesch–Kincaid; rewrite with shorter sentences and words).${hard}`,
      });
    }
    const allWords = prose.reduce((n, u) => n + wordsIn(u.text).length, 0);
    if (src.updatedAt === null) notes.push(`UNCOMMITTED ${la.file}: updatedAt = the commit time`);

    articles.push({
      slug: la.slug,
      title: titles.get(la.slug) ?? fm.title,
      type: fm.type,
      topic: fm.topic,
      plans: oneKeyPerName(fm.plans),
      ...(fm.roles && fm.roles.length > 0 ? { roles: readersOf(library.app.roles ?? [], fm.roles) } : {}),
      routes: fm.routes,
      audience: fm.audience,
      lastChecked: fm.lastChecked,
      checkedAt: fm.checkedAt,
      readMinutes: Math.max(1, Math.ceil(allWords / 200)),
      updatedAt: src.updatedAt ?? input.commitTime,
      quickAnswer,
      path,
      body,
      video,
      related: fm.related,
      shortLink: fm.shortLink,
    });
  }

  // The output walk, here: on the compiled articles, before search indexing, the route map or anything else reads
  // them (HA-183), so a compiler fault is the named "output" refusal and never a throw further on. emitBundle walks
  // the written bytes again as the last step.
  issues.push(...outputIssues(app, JSON.parse(stableStringify(articles)) as unknown[]));

  const topicsFile = `topics/${app}.yaml`;
  const topics: HelpTopic[] = library.topics.topics
    .map((t, i) => ({ ...t, title: emit(t.title, topicsFile, `topics[${i}].title`), blurb: emit(t.blurb, topicsFile, `topics[${i}].blurb`) }))
    .sort((a, b) => a.order - b.order || byString(a.key, b.key));

  // Route map: "Help for this page" (R-6), ordered by type, then title.
  const routes: Record<string, string[]> = {};
  const ordered = [...articles].sort((a, b) => TYPE_ORDER.indexOf(a.type) - TYPE_ORDER.indexOf(b.type) || byString(a.title, b.title) || byString(a.slug, b.slug));
  for (const a of ordered) for (const r of a.routes) (routes[r] ??= []).push(a.slug);

  // Brand words and banned words over every visible string, after substitution.
  // An article's own text takes the article rules (R-109: the Full-offer phrases); the alt text, glossary, topics and
  // app file are scanned under the other rules even when a string came from an article's file.
  const rulesFor = (place: BrandPlace) => brandRules(app, library.app.name, input.otherApps, library.app.otherBrandsAllowed, place);
  const articleRules = rulesFor("article");
  const otherRules = rulesFor("other");
  const articleFiles = new Set(library.articles.map((la) => la.file));
  for (const s of seen) {
    const rules = articleFiles.has(s.file) ? articleRules : otherRules;
    for (const hit of brandHits(s.text, rules)) {
      issues.push({ file: s.file, line: s.line, path: s.path, rule: "brand", message: `"${hit.word}" is ${hit.why}` });
    }
    for (const w of bannedHits(s.text)) {
      issues.push({ file: s.file, line: s.line, path: s.path, rule: "banned-word", message: `"${w}" is a banned word (PLAN line 81: no "simply", "just", "easy", "obviously"); rewrite the sentence` });
    }
  }

  const stats = {
    articles: articles.length,
    terms: glossary.length,
    shots: Object.keys(images).length,
    standIns: Object.values(images).filter((i) => i.standIn).length,
    gradeMax,
    videoSlots: articles.filter((a) => a.video !== null).length,
    videosReady: articles.filter((a) => a.video?.status === "ready").length,
  };
  issues.sort((a, b) => byString(a.file, b.file) || (a.line ?? 0) - (b.line ?? 0) || byString(a.path, b.path) || byString(a.rule, b.rule) || byString(a.message, b.message));
  if (issues.length > 0) return { issues, bundle: null, bundleJson: null, pointer: null, pointerJson: null, stats, notes };

  const bundle: HelpBundle = {
    schemaVersion: HELP_BUNDLE_SCHEMA_VERSION,
    app,
    commit: input.commit,
    commitTime: input.commitTime,
    builtAt: input.commitTime,
    names,
    plans,
    topics,
    articles,
    glossary,
    images,
    routes,
    search: buildSearch(articles, library.synonyms, glossary),
  };
  const out = emitBundle(bundle);
  if (out.issues.length > 0) return { issues: out.issues, bundle: null, bundleJson: null, pointer: null, pointerJson: null, stats, notes };
  return { issues, bundle, bundleJson: out.bundleJson, pointer: out.pointer, pointerJson: out.pointerJson, stats, notes };
}

export interface EmittedBundle {
  issues: BuildIssue[];
  bundleJson: string | null;
  pointer: HelpPointer | null;
  pointerJson: string | null;
}

// ─── The build checks its own output (R-31) ──────────────────────────────────────────────────────────────────────
// The compiler emits blocks from typed code, so a null or an unknown kind here means a compiler bug. The check sits
// with the writer that can be wrong, not with every reader: the loader stays shallow (R-29) so a new block kind under
// the same schemaVersion never strands older apps on stale help (R-31).

const BLOCK_KINDS = ["p", "h2", "ul", "ol", "steps", "callout", "qa", "figure"] as const;
const INLINE_KINDS = ["text", "strong", "em", "code", "ui", "link", "article", "term"] as const;
const CALLOUT_KINDS: readonly HelpCalloutKind[] = ["before-you-start", "good-to-know", "tip", "troubleshooting"];

type Problem = { path: string; problem: string };
type Node = Record<string, unknown>;

const isNode = (v: unknown): v is Node => typeof v === "object" && v !== null && !Array.isArray(v);
const at = (path: string, key: string | number) => (typeof key === "number" ? `${path}[${key}]` : `${path}.${key}`);

function str(o: Node, key: string, path: string, out: Problem[], optional = false): void {
  if (optional && o[key] === undefined) return;
  if (typeof o[key] !== "string") out.push({ path: at(path, key), problem: `${JSON.stringify(o[key]) ?? "missing"} where a string belongs` });
}

function inlines(v: unknown, path: string, out: Problem[]): void {
  if (!Array.isArray(v)) return void out.push({ path, problem: `${JSON.stringify(v) ?? "missing"} where a list of inlines belongs` });
  v.forEach((n, i) => inline(n, at(path, i), out));
}

function inline(n: unknown, path: string, out: Problem[]): void {
  if (!isNode(n)) return void out.push({ path, problem: `${JSON.stringify(n) ?? "missing"} (null or not an object) where an inline belongs` });
  if (!(INLINE_KINDS as readonly unknown[]).includes(n.t)) return void out.push({ path, problem: `unknown inline kind ${JSON.stringify(n.t)}` });
  switch (n.t) {
    case "text":
    case "code":
    case "ui":
      return str(n, "v", path, out);
    case "link":
      str(n, "href", path, out);
      if (typeof n.external !== "boolean") out.push({ path: at(path, "external"), problem: `${JSON.stringify(n.external) ?? "missing"} where true or false belongs` });
      break;
    case "article":
      str(n, "slug", path, out);
      break;
    case "term":
      str(n, "term", path, out);
      break;
  }
  inlines(n.c, at(path, "c"), out);
}

function blocks(v: unknown, path: string, out: Problem[]): void {
  if (!Array.isArray(v)) return void out.push({ path, problem: `${JSON.stringify(v) ?? "missing"} where a list of blocks belongs` });
  v.forEach((n, i) => block(n, at(path, i), out));
}

function block(n: unknown, path: string, out: Problem[]): void {
  if (!isNode(n)) return void out.push({ path, problem: `${JSON.stringify(n) ?? "missing"} (null or not an object) where a block belongs` });
  if (!(BLOCK_KINDS as readonly unknown[]).includes(n.t)) return void out.push({ path, problem: `unknown block kind ${JSON.stringify(n.t)}` });
  switch (n.t) {
    case "p":
      return inlines(n.c, at(path, "c"), out);
    case "h2":
      str(n, "id", path, out);
      return inlines(n.c, at(path, "c"), out);
    case "ul":
    case "ol":
      if (!Array.isArray(n.items)) return void out.push({ path: at(path, "items"), problem: `${JSON.stringify(n.items) ?? "missing"} where a list of items belongs` });
      return n.items.forEach((item, i) => inlines(item, at(at(path, "items"), i), out));
    case "steps":
      if (!Array.isArray(n.items)) return void out.push({ path: at(path, "items"), problem: `${JSON.stringify(n.items) ?? "missing"} where a list of steps belongs` });
      return n.items.forEach((s, i) => step(s, at(at(path, "items"), i), out));
    case "callout":
      if (!(CALLOUT_KINDS as readonly unknown[]).includes(n.kind)) out.push({ path: at(path, "kind"), problem: `${JSON.stringify(n.kind) ?? "missing"} is not a callout kind (${CALLOUT_KINDS.join(", ")})` });
      str(n, "title", path, out, true);
      return blocks(n.c, at(path, "c"), out);
    case "qa":
      inlines(n.q, at(path, "q"), out);
      return blocks(n.a, at(path, "a"), out);
    case "figure":
      str(n, "imageId", path, out);
      if (n.caption !== undefined) inlines(n.caption, at(path, "caption"), out);
      return;
  }
}

function step(s: unknown, path: string, out: Problem[]): void {
  if (!isNode(s)) return void out.push({ path, problem: `${JSON.stringify(s) ?? "missing"} (null or not an object) where a step belongs` });
  str(s, "title", path, out);
  blocks(s.body, at(path, "body"), out);
  str(s, "shotId", path, out, true);
  if (s.goTo !== undefined) {
    if (!isNode(s.goTo)) out.push({ path: at(path, "goTo"), problem: `${JSON.stringify(s.goTo)} where { path, guide } belongs` });
    else {
      str(s.goTo, "path", at(path, "goTo"), out);
      str(s.goTo, "guide", at(path, "goTo"), out);
    }
  }
}

/** Every block and inline an emitted article carries: quick answer, body (steps, callouts, qa answers), video transcript. */
export function checkEmittedArticle(article: unknown): Problem[] {
  const out: Problem[] = [];
  if (!isNode(article)) return [{ path: "", problem: `${JSON.stringify(article)} where an article belongs` }];
  inlines(article.quickAnswer, "quickAnswer", out);
  blocks(article.body, "body", out);
  const video = article.video;
  if (video !== null) {
    if (!isNode(video) || (video.status !== "coming-soon" && video.status !== "ready")) out.push({ path: "video", problem: `${JSON.stringify(video) ?? "missing"} is not null, coming-soon or a ready video` });
    else if (video.status === "ready") {
      str(video, "src", "video", out);
      str(video, "captions", "video", out);
      str(video, "poster", "video", out, true); // HA-180: optional, a string when present
      const phone = video.phone; // R-208: optional, whole when present
      if (phone !== undefined) {
        if (!isNode(phone)) out.push({ path: "video.phone", problem: `${JSON.stringify(phone)} where { src, poster, width, height } belongs` });
        else {
          str(phone, "src", "video.phone", out);
          str(phone, "poster", "video.phone", out);
          for (const key of ["width", "height"]) {
            const n = phone[key];
            if (typeof n !== "number" || !Number.isInteger(n) || n <= 0) out.push({ path: `video.phone.${key}`, problem: `${JSON.stringify(n) ?? "missing"} where a whole number above 0 belongs` });
          }
        }
      }
      blocks(video.transcript, "video.transcript", out);
      // R-111 point 3: a whole number of seconds > 0, and chapters in order, each before the end.
      const d = video.durationSeconds;
      const okDuration = typeof d === "number" && Number.isInteger(d) && d > 0;
      if (!okDuration) out.push({ path: "video.durationSeconds", problem: `${JSON.stringify(d) ?? "missing"} where a whole number of seconds above 0 belongs` });
      if (!Array.isArray(video.chapters)) out.push({ path: "video.chapters", problem: `${JSON.stringify(video.chapters) ?? "missing"} where a list belongs` });
      else {
        let prev = -1;
        const ids = new Set<string>();
        video.chapters.forEach((c: unknown, i: number) => {
          const at = `video.chapters[${i}]`;
          if (!isNode(c)) return void out.push({ path: at, problem: `${JSON.stringify(c)} where { id, title, startSeconds } belongs` });
          str(c, "id", at, out);
          str(c, "title", at, out);
          const s = c.startSeconds;
          if (typeof c.id === "string") {
            if (ids.has(c.id)) out.push({ path: `${at}.id`, problem: `duplicate chapter id ${JSON.stringify(c.id)}` });
            ids.add(c.id);
          }
          if (typeof s !== "number" || !Number.isInteger(s) || (i === 0 ? s !== 0 : s <= prev) || (okDuration && s >= (d as number))) {
            out.push({ path: `${at}.startSeconds`, problem: `${JSON.stringify(s) ?? "missing"} is not a start in order (first 0, then increasing, each before the end)` });
          }
          if (typeof s === "number") prev = s;
        });
      }
    }
  }
  return out;
}

/** Every article's output problems as "output" refusals, each naming the article's file and the exact path. */
function outputIssues(app: string, articles: unknown[]): BuildIssue[] {
  const issues: BuildIssue[] = [];
  articles.forEach((a, i) => {
    const slug = isNode(a) && typeof a.slug === "string" ? a.slug : `#${i}`;
    for (const p of checkEmittedArticle(a)) {
      issues.push({ file: `articles/${app}/${slug}.md`, line: null, path: p.path, rule: "output", message: `the build emitted ${p.path}: ${p.problem}. This is a compiler bug; nothing is written` });
    }
  });
  return issues;
}

/**
 * The last step before the bytes: check every block and inline the compiler emitted (on the serialized form, so the
 * check sees exactly what is written), then point at the bundle. Any problem is a named "output" refusal and nothing
 * is emitted.
 */
export function emitBundle(bundle: HelpBundle): EmittedBundle {
  const bundleJson = stableStringify(bundle);
  const written = JSON.parse(bundleJson) as { app: string; articles: unknown[] };
  const issues = outputIssues(written.app, written.articles);
  if (issues.length > 0) return { issues, bundleJson: null, pointer: null, pointerJson: null };
  const pointer: HelpPointer = {
    schemaVersion: HELP_BUNDLE_SCHEMA_VERSION,
    app: bundle.app,
    commit: bundle.commit,
    commitTime: bundle.commitTime,
    builtAt: bundle.builtAt,
    bundlePath: `/${bundle.app}/v/${bundle.commit}/bundle.json`,
    bundleSha256: createHash("sha256").update(bundleJson, "utf8").digest("hex"),
    articleCount: bundle.articles.length,
  };
  return { issues: [], bundleJson, pointer, pointerJson: stableStringify(pointer) };
}
