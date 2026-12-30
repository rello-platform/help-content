/**
 * The guides are in American English: a box is checked, never "ticked". This looks for tick and untick, alone or with -s, -ed or
 * -ing, and for no other British word. It reads the built bundle (guides, chapter titles, terms, topics, picture descriptions), the
 * captions of the videos, and the picture lists. Ids and addresses are not words: `#video-tick-your-states` is a link people may have saved, so it stays.
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { before, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { buildApp } from "./build.js";
import { listApps, todayUtc } from "./load-content.js";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const GIT = { commit: "0".repeat(40), commitTime: "2026-12-29T00:00:00.000Z", updatedAt: () => "2026-12-29T00:00:00.000Z" };
const TICK = /(?<![\p{L}\p{N}])(?:un)?tick(?:s|ed|ing)?(?![\p{L}\p{N}])/iu;
/** Keys that hold ids, addresses and the search index, not words. */
const NOT_WORDS = new Set(["id", "slug", "seeAlso", "related", "featured", "guide", "path", "src", "captions", "poster", "imageId", "shotId", "routes", "shortLink", "topic", "key", "search"]);

type Word = { at: string; text: string };
function words(value: unknown, at: string): Word[] {
  if (typeof value === "string") return [{ at, text: value }];
  if (Array.isArray(value)) return value.flatMap((v, i) => words(v, `${at}[${i}]`));
  if (value === null || typeof value !== "object") return [];
  return Object.entries(value).flatMap(([k, v]) => (NOT_WORDS.has(k) ? [] : words(v, `${at}.${k}`)));
}
const ticks = (list: Word[]): string[] => list.filter((w) => TICK.test(w.text)).map((w) => `${w.at}: ${w.text}`);

const apps = listApps(repo);
const read = new Map<string, { bundle: Record<string, unknown>; captions: Word[]; alts: Word[] }>();
before(async () => {
  for (const app of apps) {
    const b = buildApp(repo, app, { today: todayUtc(), git: GIT });
    assert.ok(b.bundle, `${app} builds: ${JSON.stringify(b.issues.slice(0, 3))}`);
    const dir = join(repo, "videos", app);
    const captions = readdirSync(dir).filter((f) => f.endsWith(".vtt")).map((f) => ({ at: `videos/${app}/${f}`, text: readFileSync(join(dir, f), "utf8") }));
    const alts: Word[] = [];
    for (const f of readdirSync(join(repo, "shots")).filter((x) => x.startsWith(`${app}.`) && x.endsWith(".shots.ts"))) {
      const list = ((await import(pathToFileURL(join(repo, "shots", f)).href)) as { default: { shots: { id: string; alt: string }[] } }).default;
      alts.push(...list.shots.map((s) => ({ at: `shots/${f} ${s.id}`, text: s.alt })));
    }
    read.set(app, { bundle: b.bundle as unknown as Record<string, unknown>, captions, alts });
  }
});
const of = (app: string) => {
  const r = read.get(app);
  assert.ok(r, app);
  return r;
};

for (const app of apps) {
  test(`${app}: no reader is told to tick a box`, () => {
    const { bundle, captions, alts } = of(app);
    assert.ok(captions.length > 0 && alts.length > 0 && words(bundle, "bundle").length > 1000, "the words were read");
    assert.deepEqual(ticks([...words(bundle, "bundle"), ...captions, ...alts]), []);
  });

  test(`${app}: one planted "tick" is found wherever a reader reads`, () => {
    const spots: [string, (b: any) => void][] = [
      ["a guide's title", (b) => { b.articles[0].title = "Tick your states"; }],
      ["a quick answer", (b) => { b.articles[0].quickAnswer = [{ t: "text", v: "Untick the row." }]; }],
      ["a guide's text", (b) => { b.articles[0].body.push({ t: "p", c: [{ t: "text", v: "Make sure it is ticked." }] }); }],
      ["a step's title", (b) => { b.articles[0].body.push({ t: "steps", items: [{ title: "Find the tick box", body: [] }] }); }],
      ["a chapter's title", (b) => { b.articles.find((a: any) => a.video?.chapters?.length).video.chapters[0].title = "Tick the state"; }],
      ["a term's meaning", (b) => { b.glossary[0].meaning = "A box you tick."; }],
      ["a topic's line", (b) => { b.topics[0].blurb = "Boxes to tick"; }],
    ];
    for (const [name, plant] of spots) {
      const copy = structuredClone(of(app).bundle);
      plant(copy);
      assert.equal(ticks(words(copy, "bundle")).length, 1, name);
    }
    const { captions, alts } = of(app);
    assert.equal(ticks([...captions, { at: "planted", text: "WEBVTT\n\n1\n00:00:00.000 --> 00:00:02.000\nNow tick each state.\n" }]).length, 1, "a caption");
    assert.equal(ticks([...alts, { at: "planted", text: "The form with every row ticked." }]).length, 1, "a picture's description");
  });
}

test("words that only hold the letters, and an id, are left alone", () => {
  const quiet = ["A sticky bar.", "Your support ticket.", "Tickets and stickers.", "Tiles, Stack, Strip or Ticker.", "Tickle the ivories.", "Politick."];
  assert.deepEqual(ticks(quiet.map((text) => ({ at: text, text }))), []);
  for (const loud of ["Tick it.", "a tick-box", "unticked rows", "Unticks", "ticking a box", "(tick)", "TICK"]) assert.equal(ticks([{ at: "", text: loud }]).length, 1, loud);
  assert.deepEqual(ticks(words({ id: "tick-your-states", title: "Check your states" }, "chapter")), []);
  assert.ok(apps.some((app) => JSON.stringify(of(app).bundle).includes('"tick-your-states"')), "the id is in a real guide, so leaving ids out is needed");
});
