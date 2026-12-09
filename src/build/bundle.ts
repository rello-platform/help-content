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
  type HelpGlossaryTerm,
  type HelpImage,
  type HelpImageVariant,
  type HelpMarker,
  type HelpNames,
  type HelpPointer,
  type HelpTopic,
  type HelpVideo,
} from "../types.js";
import { bannedHits, brandHits, brandRules } from "./brand.js";
import { stableStringify } from "./json.js";
import { compileBody, compileInlineText, fold, substPlain, type BuildRule, type CompileContext } from "./markdown.js";
import { READING, readingScore, wordsIn, type ProseUnit } from "./reading.js";
import { buildSearch } from "./search.js";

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
  stats: { articles: number; terms: number; shots: number; standIns: number; gradeMax: number };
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

export function buildBundle(input: BuildInput): BuildResult {
  const { library } = input;
  const app = library.app.app;
  const issues: BuildIssue[] = [];
  const seen: Seen[] = [];
  const notes: string[] = [];

  const names: HelpNames = {
    app: library.app.name,
    helpTitle: library.app.helpTitle,
    supportName: HELP_SUPPORT.supportName,
    supportEmail: HELP_SUPPORT.supportEmail,
  };
  const planNames = Object.fromEntries(Object.entries(library.app.plans).map(([k, p]) => [k, p.name]));
  const terms = new Map<string, string>();
  for (const t of library.glossary.terms) {
    terms.set(fold(t.term), t.term);
    for (const a of t.aliases) terms.set(fold(a), t.term);
  }

  /** A context whose every report lands at `file` + (`line` when known, else `path`). */
  const context = (file: string, path: string, lineOffset: number, shots: ReadonlySet<string>, prose: ProseUnit[] | null, titles: ReadonlyMap<string, string>): CompileContext => ({
    file,
    lineOffset,
    names,
    planNames,
    terms,
    titles,
    shots,
    usedShots: new Set(),
    tokens: [],
    issue: (rule, line, message) => issues.push({ file, line: path ? null : line, path, rule, message }),
    visible: (text, line) => seen.push({ text, file, line: path ? null : line, path }),
    prose: (text, line) => prose?.push({ text, line: path ? null : line }),
  });
  const plain = (text: string, file: string, path: string): string => {
    const v = substPlain(text, null, context(file, path, 0, new Set(), null, new Map()));
    seen.push({ text: v, file, line: null, path });
    return v;
  };

  // Names and plans are visible (the panel title, plan pills).
  const appFile = `apps/${app}.yaml`;
  seen.push({ text: names.app, file: appFile, line: null, path: "name" }, { text: names.helpTitle, file: appFile, line: null, path: "helpTitle" });
  const plans = Object.entries(library.app.plans).map(([key, p]) => {
    seen.push({ text: p.name, file: appFile, line: null, path: `plans.${key}.name` });
    return { key, name: p.name, onSale: p.onSale };
  });

  // Titles first: [[slug]] shows the target's title.
  const titles = new Map<string, string>();
  const byFile = new Map(input.articles.map((a) => [a.slug, a]));
  for (const la of library.articles) titles.set(la.slug, plain(la.frontMatter.title, la.file, "title"));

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
    const quickAnswer = compileInlineText(fm.quickAnswer, context(la.file, "quickAnswer", 0, declared, prose, titles), null);
    const body = compileBody(src.body, bodyCtx);
    const path = fm.path.map((p, i) => plain(p, la.file, `path[${i}]`));

    let video: HelpVideo | null = null;
    if (fm.video === "coming-soon") video = { status: "coming-soon" };
    else if (fm.video !== null) {
      const transcript: HelpBlock[] = compileBody(fm.video.transcript, context(la.file, "video.transcript", 0, declared, null, titles));
      video = { status: "ready", src: fm.video.src, captions: fm.video.captions, transcript, ...(fm.video.poster ? { poster: fm.video.poster } : {}) };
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
        seen.push({ text: m.alt, file: input.manifestFile, line: null, path: `shots.${ref.id}.alt` });
        images[ref.id] = { id: ref.id, alt: m.alt, desktop: m.desktop, ...(m.phone ? { phone: m.phone } : {}), markers, standIn, shotAt: m.shotAt };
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
      plans: fm.plans,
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

  const glossaryFile = `glossary/${app}.yaml`;
  const glossary: HelpGlossaryTerm[] = library.glossary.terms.map((t, i) => {
    seen.push({ text: t.term, file: glossaryFile, line: null, path: `terms[${i}].term` });
    t.aliases.forEach((a, j) => seen.push({ text: a, file: glossaryFile, line: null, path: `terms[${i}].aliases[${j}]` }));
    return { term: t.term, meaning: plain(t.meaning, glossaryFile, `terms[${i}].meaning`), aliases: t.aliases, seeAlso: t.seeAlso };
  });
  const topicsFile = `topics/${app}.yaml`;
  const topics: HelpTopic[] = library.topics.topics
    .map((t, i) => ({ ...t, title: plain(t.title, topicsFile, `topics[${i}].title`), blurb: plain(t.blurb, topicsFile, `topics[${i}].blurb`) }))
    .sort((a, b) => a.order - b.order || byString(a.key, b.key));

  // Route map: "Help for this page" (R-6), ordered by type, then title.
  const routes: Record<string, string[]> = {};
  const ordered = [...articles].sort((a, b) => TYPE_ORDER.indexOf(a.type) - TYPE_ORDER.indexOf(b.type) || byString(a.title, b.title) || byString(a.slug, b.slug));
  for (const a of ordered) for (const r of a.routes) (routes[r] ??= []).push(a.slug);

  // Brand words and banned words over every visible string, after substitution.
  const rules = brandRules(app, library.app.name, input.otherApps, library.app.otherBrandsAllowed);
  for (const s of seen) {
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
  const bundleJson = stableStringify(bundle);
  const pointer: HelpPointer = {
    schemaVersion: HELP_BUNDLE_SCHEMA_VERSION,
    app,
    commit: input.commit,
    commitTime: input.commitTime,
    builtAt: input.commitTime,
    bundlePath: `/${app}/v/${input.commit}/bundle.json`,
    bundleSha256: createHash("sha256").update(bundleJson, "utf8").digest("hex"),
    articleCount: articles.length,
  };
  return { issues, bundle, bundleJson, pointer, pointerJson: stableStringify(pointer), stats, notes };
}
