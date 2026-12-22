/**
 * Reads this repo's content files for one app (or all), runs the schema over them, and points every issue at its
 * file and line. Used by `npm run check:content` (the pre-push hook) and by the tests. Not shipped in the package:
 * it reads the file system and parses YAML.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { LineCounter, parseDocument, type Document } from "yaml";
import {
  validateAppConfig,
  validateFrontMatter,
  validateGlossaryFile,
  validateLibrary,
  validateSynonymsFile,
  validateTopicsFile,
  type Checked,
  type HelpLibrary,
  type HelpLibraryArticle,
  type SchemaIssue,
} from "../src/schema.js";
import { numbersInWords, usedShotIds } from "../src/build/markdown.js";
import type { HelpMarker, HelpSynonymsFile } from "../src/types.js";
import { checkVideoFiles, type MeasuredVideo } from "./video-files.js";

export interface LocatedIssue extends SchemaIssue {
  line: number;
}

export interface AppContent {
  app: string;
  library: HelpLibrary | null;
  bodies: Record<string, string>;
  /** slug → the file line of the body's first line. */
  bodyLines: Record<string, number>;
  /** R-111: slug → its ready video, measured from the files in videos/<app>/ (scripts/video-files.ts). */
  videos: Record<string, MeasuredVideo>;
  issues: LocatedIssue[];
}

interface Parsed {
  data: unknown;
  locate: (path: string) => number;
  issues: LocatedIssue[];
}

/** `shots[0].markers[1].x` → ["shots", 0, "markers", 1, "x"]. */
export function pathKeys(path: string): (string | number)[] {
  const keys: (string | number)[] = [];
  for (const part of path.split(".")) {
    if (part === "") continue;
    const m = /^([^[]*)((?:\[\d+\])*)$/.exec(part);
    if (!m) {
      keys.push(part);
      continue;
    }
    if (m[1]) keys.push(m[1]);
    for (const idx of (m[2] ?? "").matchAll(/\[(\d+)\]/g)) keys.push(Number(idx[1]));
  }
  return keys;
}

/** Parses YAML text whose first line is `lineOffset + 1` in the file. */
function parseYaml(text: string, file: string, lineOffset: number): Parsed {
  const lc = new LineCounter();
  const doc: Document = parseDocument(text, { lineCounter: lc, uniqueKeys: true, prettyErrors: false });
  const lineAt = (offset: number) => lc.linePos(offset).line + lineOffset;
  const issues: LocatedIssue[] = [...doc.errors, ...doc.warnings].map((e) => ({
    file,
    path: "",
    line: lineAt(e.pos[0]),
    message: `YAML: ${e.message.split("\n")[0]}`,
  }));
  const locate = (path: string): number => {
    const keys = pathKeys(path);
    // The deepest node that exists on the path: a missing key points at its parent.
    for (let n = keys.length; n > 0; n--) {
      const node = doc.getIn(keys.slice(0, n), true) as { range?: [number, number, number] } | undefined;
      if (node && node.range) return lineAt(node.range[0]);
    }
    return lineOffset + 1;
  };
  return { data: doc.errors.length ? undefined : doc.toJS(), locate, issues };
}

function readYamlFile(root: string, rel: string): Parsed {
  const abs = join(root, rel);
  if (!existsSync(abs)) return { data: undefined, locate: () => 1, issues: [{ file: rel, path: "", line: 1, message: "file is missing" }] };
  return parseYaml(readFileSync(abs, "utf8"), rel, 0);
}

function located<T>(checked: Checked<T>, parsed: Parsed): { value: T | null; issues: LocatedIssue[] } {
  if (checked.ok) return { value: checked.value, issues: [] };
  return { value: null, issues: checked.issues.map((i) => ({ ...i, line: parsed.locate(i.path) })) };
}

/** Splits `---\n<yaml>\n---\n<body>`; the YAML starts on line 2. */
export function splitFrontMatter(text: string): { yaml: string; body: string; bodyLine: number } | null {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  if (!m) return null;
  const yaml = m[1] ?? "";
  return { yaml, body: m[2] ?? "", bodyLine: yaml.split("\n").length + 3 };
}

/** Today's date in UTC, YYYY-MM-DD. */
export function todayUtc(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/**
 * The numbers on each picture's marks, as `images/<app>/manifest.json` has them. No file: no pictures yet. The build checks
 * the file's shape (`readManifest`, scripts/build.ts); null means it can't be read, which is never "no numbers".
 */
function manifestNumbers(root: string, app: string): Map<string, number[]> | null {
  const file = join(root, `images/${app}/manifest.json`);
  if (!existsSync(file)) return new Map();
  try {
    const { shots } = JSON.parse(readFileSync(file, "utf8")) as { shots: Record<string, { markers?: Partial<HelpMarker>[] }> };
    return new Map(Object.entries(shots).map(([id, s]) => [id, (s.markers ?? []).flatMap((m) => (typeof m.n === "number" ? [m.n] : []))]));
  } catch (err) {
    console.error(`images/${app}/manifest.json: ${err instanceof Error ? err.message : String(err)}`);
    return null;
  }
}

export function loadApp(root: string, app: string, today: string): AppContent {
  const issues: LocatedIssue[] = [];
  const bodies: Record<string, string> = {};
  const bodyLines: Record<string, number> = {};
  const videos: Record<string, MeasuredVideo> = {};

  const appRel = `apps/${app}.yaml`;
  const appParsed = readYamlFile(root, appRel);
  issues.push(...appParsed.issues);
  const appCfg = appParsed.data === undefined ? null : located(validateAppConfig(appParsed.data, appRel), appParsed);
  if (appCfg) issues.push(...appCfg.issues);

  const topicsRel = `topics/${app}.yaml`;
  const topicsParsed = readYamlFile(root, topicsRel);
  issues.push(...topicsParsed.issues);
  const topics = topicsParsed.data === undefined ? null : located(validateTopicsFile(topicsParsed.data, topicsRel), topicsParsed);
  if (topics) issues.push(...topics.issues);

  const glossaryRel = `glossary/${app}.yaml`;
  const glossaryParsed = readYamlFile(root, glossaryRel);
  issues.push(...glossaryParsed.issues);
  const glossary = glossaryParsed.data === undefined ? null : located(validateGlossaryFile(glossaryParsed.data, glossaryRel), glossaryParsed);
  if (glossary) issues.push(...glossary.issues);

  const synonyms: HelpSynonymsFile[] = [];
  for (const rel of ["synonyms/_shared.yaml", `synonyms/${app}.yaml`]) {
    const parsed = readYamlFile(root, rel);
    issues.push(...parsed.issues);
    if (parsed.data === undefined) continue;
    const s = located(validateSynonymsFile(parsed.data, rel), parsed);
    issues.push(...s.issues);
    if (s.value) synonyms.push(s.value);
  }

  const numbers = manifestNumbers(root, app);
  if (!numbers) issues.push({ file: `images/${app}/manifest.json`, path: "", line: 1, message: "can't be read, so the numbers on the pictures' marks weren't checked" });

  const articles: HelpLibraryArticle[] = [];
  const dir = join(root, "articles", app);
  const appValue = appCfg?.value ?? null;
  const topicKeys = new Set((topics?.value?.topics ?? []).map((t) => t.key));
  if (!existsSync(dir)) {
    issues.push({ file: `articles/${app}/`, path: "", line: 1, message: "folder is missing" });
  } else {
    for (const name of readdirSync(dir).sort()) {
      const rel = relative(root, join(dir, name));
      if (statSync(join(dir, name)).isDirectory()) {
        issues.push({ file: rel, path: "", line: 1, message: "articles/<app>/ holds .md files only, no folders" });
        continue;
      }
      if (!name.endsWith(".md")) {
        issues.push({ file: rel, path: "", line: 1, message: "articles/<app>/ holds .md files only" });
        continue;
      }
      const split = splitFrontMatter(readFileSync(join(dir, name), "utf8"));
      if (!split) {
        issues.push({ file: rel, path: "", line: 1, message: "must start with front matter between --- lines" });
        continue;
      }
      if (split.body.trim() === "") issues.push({ file: rel, path: "", line: split.bodyLine, message: "the article body is empty" });
      const parsed = parseYaml(split.yaml, rel, 1);
      issues.push(...parsed.issues);
      if (parsed.data === undefined || appValue === null) continue;
      const fm = located(validateFrontMatter(parsed.data, rel, { app: appValue, topicKeys, today }), parsed);
      issues.push(...fm.issues);
      if (fm.value) {
        const slug = name.slice(0, -".md".length);
        // R-111: a ready video's files are read here, so check:content and the build refuse the same things.
        const video = fm.value.video;
        if (video !== null && video !== "coming-soon") {
          const v = checkVideoFiles(root, app, video);
          issues.push(...v.issues.map((i) => ({ file: rel, path: i.path, message: i.message, line: parsed.locate(i.path) })));
          if (v.measured) videos[slug] = v.measured;
        }
        // Prompt 365: here for the same reason. A picture that is only listed is never shown, and nothing said so.
        const drawn = usedShotIds(split.body);
        const inWords = numbersInWords(`${fm.value.quickAnswer}\n\n${split.body}`);
        fm.value.shots.forEach((shot, i) => {
          const path = `shots[${i}].id`;
          for (const n of shot.markers?.flatMap((m) => m.n ?? []) ?? numbers?.get(shot.id) ?? []) {
            if (inWords.has(n)) continue;
            issues.push({ file: rel, path, line: parsed.locate(path), message: `the picture "${shot.id}" has a mark with the number ${n}, which this guide's words don't use: its badge covers words. Take \`n\` off the mark (the shot list and images/${app}/manifest.json), or write "number ${n}" in the guide` });
          }
          if (drawn.has(shot.id)) return;
          issues.push({ file: rel, path, line: parsed.locate(path), message: `the picture "${shot.id}" is listed but never shown: put it under its words (a step's shot="…", or ::figure{image="…"}), or take it off the list` });
        });
        articles.push({ file: rel, slug, frontMatter: fm.value });
        bodies[slug] = split.body;
        bodyLines[slug] = split.bodyLine;
      }
    }
  }

  let library: HelpLibrary | null = null;
  if (appValue && topics?.value && glossary?.value) {
    library = { app: appValue, topics: topics.value, glossary: glossary.value, synonyms, articles };
    issues.push(...validateLibrary(library).map((i) => ({ ...i, line: lineFor(root, i) })));
  }
  return { app, library, bodies, bodyLines, videos, issues };
}

/** An issue that names a file and a schema path (library and build issues): re-read that file to find the line. */
export function lineFor(root: string, issue: { file: string; path: string }): number {
  const abs = join(root, issue.file);
  if (!existsSync(abs)) return 1;
  const text = readFileSync(abs, "utf8");
  if (issue.file.endsWith(".json")) return 1;
  if (issue.file.endsWith(".md")) {
    const split = splitFrontMatter(text);
    return split ? parseYaml(split.yaml, issue.file, 1).locate(issue.path) : 1;
  }
  return parseYaml(text, issue.file, 0).locate(issue.path);
}

/** Every app with an `apps/<app>.yaml`, plus any `articles/<app>/` folder that has none (reported as missing). */
export function listApps(root: string): string[] {
  const fromApps = existsSync(join(root, "apps"))
    ? readdirSync(join(root, "apps")).filter((f) => f.endsWith(".yaml")).map((f) => f.slice(0, -".yaml".length))
    : [];
  const fromArticles = existsSync(join(root, "articles"))
    ? readdirSync(join(root, "articles")).filter((d) => statSync(join(root, "articles", d)).isDirectory())
    : [];
  return [...new Set([...fromApps, ...fromArticles])].sort();
}
