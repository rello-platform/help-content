/**
 * R-111: the help-video recorder (scripts/record-core.ts) against the fixture app (test/fixture-app/server.ts).
 *
 * - The plan: every step of the article has exactly one scene, in order; one poster; no key that lets a request out.
 * - The masks: two runs whose rate, date, time and count differ write the same frames, byte for byte, so no frame shows
 *   one of them (the masks are painted before every frame, as for the pictures).
 * - The fence: a click that tries to write fails its scene, and no write reaches the app.
 * - Assembly (needs ffmpeg with libx264; skipped by name when it is missing): an H.264, fast-start, silent MP4 whose
 *   measured running time is the frames' total, WebVTT cues with the step words, chapters at whole seconds, a WebP poster.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, afterEach, beforeEach, describe, test } from "node:test";
import { isWebP, isWebVtt, readMp4 } from "../src/build/video.js";
import type { HelpArticle, HelpBundle, HelpShotList } from "../src/types.js";
import { assembleVideo, readingMs, runRecord, sectionMismatch, stepCounter, stepWords, strayQuotes, tellsToAct, validateVideoList, type HelpVideoAction, type HelpVideoList, type HelpVideoPlan, type HelpVideoScene, type RecordOptions } from "../scripts/record-core.js";
import { FIXTURE_PERSONA, startFixture, type Fixture } from "./fixture-app/server.js";
import videoPlans from "../shots/pathfinder-pro.videos.js";

const APP = "fixture";
const SLUG = "open-the-menu";
let fixture: Fixture;
let work: string;
const roots: string[] = [];

const p = (text: string) => ({ t: "p" as const, c: [{ t: "text" as const, v: text }] });
const article = {
  slug: SLUG,
  type: "how-to",
  body: [
    p("Intro words are not a step."),
    {
      t: "steps",
      items: [
        { title: "Open the menu", body: [p("Click your name. The menu opens.")] },
        { title: "Find Save changes", body: [p("Look for Save changes.")] },
      ],
    },
  ],
} as unknown as HelpArticle;
const bundle = { articles: [article] } as unknown as HelpBundle;

function shots(): HelpShotList {
  return {
    app: APP,
    baseUrl: "http://127.0.0.1",
    port: fixture.port,
    modeProbePath: "/api/dev/help-shoot-mode",
    signInPath: null,
    widths: { desktop: { width: 480, height: 300 }, phone: { width: 390, height: 300 } },
    personas: { officer: FIXTURE_PERSONA },
    shots: [],
  };
}

function scene(step: number, over: Partial<HelpVideoScene> = {}): HelpVideoScene {
  return { step, persona: "officer", path: "/", mask: ["[data-help-mask='rate']"], actions: [{ hold: 0.2, say: true }], ...over };
}

function plan(scenes: HelpVideoScene[] = [scene(1, { actions: [{ click: "[data-help='account-menu-button']", say: true, poster: true }] }), scene(2, { actions: [{ point: "#save", say: true }] })]): HelpVideoList {
  return { app: APP, videos: [{ article: SLUG, scenes }] };
}

async function record(over: Partial<RecordOptions> = {}) {
  const lines: string[] = [];
  const run = await runRecord({ root: join(work, "repo"), list: shots(), videos: plan(), article: SLUG, bundle, work, log: (l) => lines.push(l), now: () => new Date("2026-12-11T06:00:00Z"), ...over });
  return { ...run, lines };
}

/** sha256 of every frame of every scene, in order. */
function frameHashes(): string[] {
  const out: string[] = [];
  for (const s of ["scene-1", "scene-2"]) {
    const dir = join(work, SLUG, s);
    for (const f of readdirSync(dir).filter((x) => x.endsWith(".png")).sort()) out.push(`${s}/${f} ${createHash("sha256").update(readFileSync(join(dir, f))).digest("hex")}`);
  }
  return out;
}

beforeEach(async () => {
  fixture = await startFixture();
  work = mkdtempSync(join(tmpdir(), "help-record-"));
  roots.push(work);
});
afterEach(async () => {
  await fixture.close();
});
after(() => {
  for (const r of roots) rmSync(r, { recursive: true, force: true });
});

describe("record: the plan (R-111)", () => {
  const steps = (slug: string) => (slug === SLUG ? 2 : null);
  test("a plan with one scene per step, in order, and one poster is accepted", () => {
    const r = validateVideoList(plan(), shots(), steps);
    assert.equal(r.ok, true, r.ok ? "" : r.errors.join("; "));
  });
  test("a missing step, a repeated step, steps out of order and an unknown article are refused", () => {
    const one = validateVideoList(plan([scene(1, { actions: [{ hold: 1, poster: true }] })]), shots(), steps);
    assert.equal(one.ok, false);
    assert.match(one.ok ? "" : one.errors.join("\n"), /step 2 has 0 scenes; every step of the article has exactly one/);
    const twice = validateVideoList(plan([scene(1, { actions: [{ hold: 1, poster: true }] }), scene(1), scene(2)]), shots(), steps);
    assert.match(twice.ok ? "" : twice.errors.join("\n"), /step 1 has 2 scenes/);
    const order = validateVideoList(plan([scene(2, { actions: [{ hold: 1, poster: true }] }), scene(1)]), shots(), steps);
    assert.match(order.ok ? "" : order.errors.join("\n"), /scenes must follow the article's step order/);
    const unknown = validateVideoList({ app: APP, videos: [{ article: "nope", scenes: [] }] }, shots(), steps);
    assert.match(unknown.ok ? "" : unknown.errors.join("\n"), /"nope" is not an article with steps/);
  });
  test("a scene names no request to let out: allowRequest is an unknown key (R-112: writes: \"local\" is the only way)", () => {
    const r = validateVideoList(plan([scene(1, { actions: [{ hold: 1, poster: true }], allowRequest: ["POST /api/save"] } as Partial<HelpVideoScene>), scene(2)]), shots(), steps);
    assert.match(r.ok ? "" : r.errors.join("\n"), /unknown key "allowRequest" \(a scene names no request to let out: there is no allowRequest; writes: "local"/);
  });
  test("R-112: a typing, upload or frame-click action needs writes: \"local\"; writes takes only \"local\"; uploads come from shots/", () => {
    const noWrites = validateVideoList(plan([scene(1, { actions: [{ type: "760", into: "#n", poster: true }] }), scene(2)]), shots(), steps);
    assert.ok(!noWrites.ok && noWrites.errors.some((e) => /writes: "local"/.test(e)), JSON.stringify(noWrites));
    const ok = validateVideoList(plan([scene(1, { writes: "local", actions: [{ type: "760", into: "#n", poster: true }] }), scene(2)]), shots(), steps);
    assert.ok(ok.ok, JSON.stringify(ok));
    const badWrites = validateVideoList(plan([scene(1, { writes: "remote", actions: [{ hold: 1, poster: true }] } as unknown as Partial<HelpVideoScene>), scene(2)]), shots(), steps);
    assert.ok(!badWrites.ok);
    const badUpload = validateVideoList(plan([scene(1, { writes: "local", actions: [{ upload: "../secrets.png", into: "#f", poster: true }] }), scene(2)]), shots(), steps);
    assert.ok(!badUpload.ok);
    const control = validateVideoList(plan([scene(1, { writes: "local", actions: [{ type: "a\u0007b", into: "#n", poster: true }] }), scene(2)]), shots(), steps);
    assert.ok(!control.ok, "a control character is refused");
  });
  test("continues: never on the first scene, and only with the previous scene's persona, extra origin and writes", () => {
    const ok = validateVideoList(plan([scene(1, { writes: "local", actions: [{ type: "760", into: "#n", poster: true }] }), scene(2, { writes: "local", continues: true })]), shots(), steps);
    assert.ok(ok.ok, JSON.stringify(ok));
    const first = validateVideoList(plan([scene(1, { continues: true, actions: [{ hold: 1, poster: true }] }), scene(2)]), shots(), steps);
    assert.match(first.ok ? "" : first.errors.join("\n"), /the first scene has no page to continue/);
    const writes = validateVideoList(plan([scene(1, { actions: [{ hold: 1, poster: true }] }), scene(2, { writes: "local", continues: true })]), shots(), steps);
    assert.match(writes.ok ? "" : writes.errors.join("\n"), /keeps the previous scene's persona, extraOrigin and writes/);
    const notTrue = validateVideoList(plan([scene(1, { actions: [{ hold: 1, poster: true }] }), scene(2, { continues: false } as unknown as Partial<HelpVideoScene>)]), shots(), steps);
    assert.match(notTrue.ok ? "" : notTrue.errors.join("\n"), /continues must be true or left out/);
  });
  test("prompt 469: press takes Enter and no other key, in a scene with writes: \"local\"", () => {
    const pressing = (over: Partial<HelpVideoScene>) => validateVideoList(plan([scene(1, over), scene(2)]), shots(), steps);
    const ok = pressing({ writes: "local", actions: [{ press: "Enter", say: true, poster: true }] });
    assert.ok(ok.ok, JSON.stringify(ok));
    const noWrites = pressing({ actions: [{ press: "Enter", poster: true }] });
    assert.match(noWrites.ok ? "" : noWrites.errors.join("\n"), /actions\[0\]: press writes, so its scene needs writes: "local"/);
    for (const key of ["Tab", "enter", "Meta+Q", "", null]) {
      const r = pressing({ writes: "local", actions: [{ press: key, poster: true } as unknown as HelpVideoAction] });
      assert.match(r.ok ? "" : r.errors.join("\n"), /must be one of click, point, .*press \(Enter, no other key\)/, String(key));
    }
  });
  test("exactly one poster; a bad action is refused", () => {
    const none = validateVideoList(plan([scene(1), scene(2)]), shots(), steps);
    assert.match(none.ok ? "" : none.errors.join("\n"), /exactly one action is the poster \(has 0\)/);
    const bad = validateVideoList(plan([scene(1, { actions: [{ type: "x" } as never, { hold: 1, poster: true }] }), scene(2)]), shots(), steps);
    assert.match(bad.ok ? "" : bad.errors.join("\n"), /actions\[0\] must be one of click, point/);
  });
});

describe("record: masks inside an iframe with scripts off (maskFrames)", () => {
  const previewPlan = (maskFrames: string[] | undefined) => {
    const over: Partial<HelpVideoScene> = { path: "/preview", ...(maskFrames ? { maskFrames } : {}) };
    return plan([scene(1, { ...over, actions: [{ point: "[data-help='account-menu-button']", say: true, poster: true }] }), scene(2, { ...over, actions: [{ point: "#save", say: true }] })]);
  };
  const framesAt = async (rate: string, maskFrames: string[] | undefined): Promise<string[]> => {
    fixture.state.rate = rate;
    const run = await record({ videos: previewPlan(maskFrames) });
    assert.equal(run.code, 0, run.lines.join("\n"));
    return frameHashes();
  };

  test("a named iframe's rate is masked: two rates write the same frames", { timeout: 60_000 }, async () => {
    assert.deepEqual(await framesAt("6.125%", ["Preview"]), await framesAt("7.875%", ["Preview"]));
  });
  test("prompt 365: with the iframe not named, no frame is written and the step names it", { timeout: 60_000 }, async () => {
    const run = await record({ videos: previewPlan(undefined) });
    assert.equal(run.code, 1);
    assert.match(run.failed.map((f) => f.reason).join("\n"), /the iframe "Preview" holds 1 data-help-mask element that would show unmasked/);
    for (const s of ["scene-1", "scene-2"]) assert.equal(existsSync(join(work, SLUG, s)), false, `${s} was kept`);
  });
  test("a named iframe that never appears fails the step; a misspelt one leaves the real one refused", { timeout: 60_000 }, async () => {
    const never = await record({ videos: plan([scene(1, { maskFrames: ["Preveiw"], actions: [{ hold: 0.2, say: true, poster: true }] }), scene(2)]) });
    assert.equal(never.code, 1);
    assert.match(never.failed.map((f) => f.reason).join("\n"), /no iframe titled "Preveiw" appeared in any frame of this step/);
    const misspelt = await record({ videos: previewPlan(["Preveiw"]) });
    assert.equal(misspelt.code, 1);
    assert.match(misspelt.failed.map((f) => f.reason).join("\n"), /the iframe "Preview" holds 1 data-help-mask element/);
  });
  test("maskFrames takes a non-empty list of titles without quotes", () => {
    for (const bad of [[], "Preview", [""], ['a"b'], ["a\\b"], [3]]) {
      const r = validateVideoList(plan([scene(1, { actions: [{ hold: 1, poster: true }], maskFrames: bad as never }), scene(2)]), shots(), (s) => (s === SLUG ? 2 : null));
      assert.match(r.ok ? "" : r.errors.join("\n"), /maskFrames must be a non-empty list of iframe titles/, JSON.stringify(bad));
    }
    const ok = validateVideoList(plan([scene(1, { actions: [{ hold: 1, poster: true }], maskFrames: ["Your signature, as it will look in an email"] }), scene(2)]), shots(), (s) => (s === SLUG ? 2 : null));
    assert.equal(ok.ok, true, ok.ok ? "" : ok.errors.join("; "));
  });
});

describe("record: prompt 401 (HA-1470): what comes after the look is in no video frame", () => {
  for (const [what, path, mask, why] of [
    ["a frame that comes with a figure", "/frame-comes", [], /iframe "Late" holds 1 data-help-mask element/],
    ["a figure that comes in a frame that was there", "/frame-fills", [], /iframe "Late" holds 1 data-help-mask element/],
  ] as const) {
    // One frame long, so no later look can find it.
    test(`${what}: the step fails and leaves no frame`, async () => {
      const run = await record({ videos: plan([scene(1, { path, mask: [...mask], actions: [{ hold: 0.2, say: true, poster: true }] }), scene(2)]), step: 1 });
      assert.match(run.failed[0]?.reason ?? "", why, run.lines.join("\n"));
      assert.equal(existsSync(join(work, SLUG, "scene-1")), false);
    });
  }
});

describe("record: captions are the article's step words (R-88)", () => {
  test("each step's title and its body sentences, in order", () => {
    assert.deepEqual(stepWords(article), [
      { title: "Open the menu", sentences: ["Click your name.", "The menu opens."] },
      { title: "Find Save changes", sentences: ["Look for Save changes."] },
    ]);
  });
  test("what the screen says in quotation marks is never cut in two", () => {
    const words = (text: string) => stepWords({ ...article, body: [{ t: "steps", items: [{ title: "Copy it", body: [p(text)] }] }] } as unknown as HelpArticle)?.[0]?.sentences;
    assert.deepEqual(words('Press Copy. You see "Copied. Paste it into your mail app." The button now reads Copy again.'), ["Press Copy.", 'You see "Copied. Paste it into your mail app."', "The button now reads Copy again."]);
    assert.deepEqual(words("You see “Saved. All done.” Press Close."), ["You see “Saved. All done.”", "Press Close."]);
    assert.deepEqual(words('If you see "Paid. Nothing is due.", go on. "Next" is ready.'), ['If you see "Paid. Nothing is due.", go on.', '"Next" is ready.']);
  });
  test("HA-1351: a quotation mark that never closes, or an inch mark, joins nothing", () => {
    const step = (text: string) => ({ ...article, body: [{ t: "steps", items: [{ title: "Copy it", body: [p(text)] }] }] }) as unknown as HelpArticle;
    const words = (text: string) => stepWords(step(text))?.[0]?.sentences;
    assert.deepEqual(words('You see "Copied. Paste it. Press Save.'), ['You see "Copied.', "Paste it.", "Press Save."]);
    assert.deepEqual(words("You see “Copied. Paste it. Press Save."), ["You see “Copied.", "Paste it.", "Press Save."]);
    assert.deepEqual(words('Use 5". Press Save. Next.'), ['Use 5".', "Press Save.", "Next."]);
    assert.deepEqual(words('Pick the 5" size. Press Save.'), ['Pick the 5" size.', "Press Save."]);
    // A stray mark doesn't undo the marks that do close, before it or after it.
    assert.deepEqual(words('Use 5" paper. You see "Saved. All done." Press Close.'), ['Use 5" paper.', 'You see "Saved. All done."', "Press Close."]);
    assert.deepEqual(words('You see "Saved. All done." Then "Next. Press Close.'), ['You see "Saved. All done."', 'Then "Next.', "Press Close."]);
    // A digit just before the mark that closes a quotation is no inch mark.
    assert.deepEqual(words('You see "Step 1. Done 5". Press Close.'), ['You see "Step 1. Done 5".', "Press Close."]);
  });
  test("prompt 377: what the screen says in bold stays in one caption, and an ellipsis takes no full stop after it", () => {
    const text = (v: string) => ({ t: "text", v });
    const ui = (v: string) => ({ t: "ui", v });
    const words = (...c: unknown[]) => stepWords({ ...article, body: [{ t: "steps", items: [{ title: "Wait", body: [{ t: "p", c }] }] }] } as unknown as HelpArticle)?.[0]?.sentences;
    assert.deepEqual(words(text("It says "), ui("Saved. Checking that it reached your page…"), text(". Then the row shows "), ui("Done"), text(".")), [
      "It says Saved. Checking that it reached your page…",
      "Then the row shows Done.",
    ]);
    // Control: the same words not in bold are two sentences, and a sentence that ends in bold still ends there.
    assert.deepEqual(words(text("It says Saved. Checking it.")), ["It says Saved.", "Checking it."]);
    assert.deepEqual(words(text("Press "), ui("Save."), text(" Then press "), ui("Done"), text(".")), ["Press Save.", "Then press Done."]);
  });
  test("HA-1430: a sentence that starts with a web address gets its own caption", () => {
    const words = (t: string) => stepWords({ ...article, body: [{ t: "steps", items: [{ title: "Add it", body: [p(t)] }] }] } as unknown as HelpArticle)?.[0]?.sentences;
    assert.deepEqual(words("For a booking link, type the address. https:// is added for you."), ["For a booking link, type the address.", "https:// is added for you."]);
    assert.deepEqual(words("Type it. http://example.com opens."), ["Type it.", "http://example.com opens."]);
    // Control: another small letter after a full stop starts no sentence.
    assert.deepEqual(words("Ask for approx. https is safer."), ["Ask for approx. https is safer."]);
  });
  test("HA-1351: strayQuotes names each step with such a mark, and none that closes", () => {
    const steps = ['Use 5" paper. Press Save.', 'You see "Saved. All done."', "You see “Copied. Press Save."].map((t, i) => ({ title: `Step ${i + 1}`, body: [p(t)] }));
    assert.deepEqual(strayQuotes({ ...article, body: [{ t: "steps", items: steps }] } as unknown as HelpArticle), [
      { step: 1, near: 'Use 5" paper. Press Save.' },
      { step: 3, near: "You see “Copied. Press Save." },
    ]);
    assert.deepEqual(strayQuotes(article), []);
  });
  test("HA-1351: the recorder names the guide and the step before it records, and still records", async () => {
    const stray = { ...article, body: [{ t: "steps", items: [{ title: "Open the menu", body: [p("Click your name.")] }, { title: "Find Save changes", body: [p('Use 5" paper. Press Save.')] }] }] } as unknown as HelpArticle;
    const run = await record({ bundle: { ...bundle, articles: [stray] } as HelpBundle });
    assert.equal(run.code, 0, run.lines.join("\n"));
    const at = run.lines.findIndex((l) => l === `NOTE ${SLUG} step 2: a quotation mark that never closes, or an inch mark, in: Use 5" paper. Press Save. (its captions are split as if the mark weren't there)`);
    assert.ok(at !== -1, run.lines.join("\n"));
    assert.ok(at < run.lines.findIndex((l) => l.startsWith("RECORDED ")), "named before the first scene");
    assert.equal((await record()).lines.some((l) => l.startsWith("NOTE ")), false, "a guide with no such mark gets no note");
  });
  test("checking a box is an order, and checking that something is right is not", () => {
    for (const c of ["Under Licensed states, check the box for every state.", "Check the box.", "Read the terms and check the box.", "Check its box, or leave it checked.", "Uncheck that row first.", "For a yearly price, uncheck Monthly."]) assert.equal(tellsToAct(c), true, c);
    for (const c of ["Check that your lenders are on.", "Check the line under it.", "Check your spam folder.", "Every row starts checked.", "A box you checked stays checked."]) assert.equal(tellsToAct(c), false, c);
  });
  test("a caption stays up long enough to read, never under 2.2 s", () => {
    assert.equal(readingMs("Short."), 2200);
    assert.equal(readingMs("one two three four five six seven eight nine ten"), 700 + 10 * 330);
  });
});

describe("record: steps grouped under ### headings (prompt 370)", () => {
  const group = (title: string, ...steps: string[]) => ({ t: "qa" as const, q: [{ t: "text" as const, v: title }], a: [{ t: "steps" as const, items: steps.map((x) => ({ title: x, body: [p(`${x} now.`)] })) }] });
  const grouped = {
    slug: "two-groups",
    type: "how-to",
    body: [{ t: "h2", id: "steps", c: [{ t: "text", v: "Steps" }] }, group("Set one", "Open it", "Save it"), group("Copy it", "Press Proceed"), { t: "h2", id: "more", c: [{ t: "text", v: "More" }] }, p("No steps.")],
  } as unknown as HelpArticle;
  test("stepWords reads both groups in order, and stepCounter counts them", () => {
    assert.deepEqual(stepWords(grouped), [
      { title: "Open it", sentences: ["Open it now."] },
      { title: "Save it", sentences: ["Save it now."] },
      { title: "Press Proceed", sentences: ["Press Proceed now."] },
    ]);
    assert.equal(stepCounter([grouped])("two-groups"), 3);
    assert.equal(stepCounter([grouped])("two-groups", "steps"), 3);
  });
});

describe("record: a video of one section (R-113)", () => {
  const h2 = (id: string) => ({ t: "h2" as const, id, c: [{ t: "text" as const, v: id }] });
  const two = {
    slug: "two-audiences",
    type: "how-to",
    body: [
      p("Before you start."),
      h2("for-the-owner"),
      { t: "steps", items: [{ title: "Open My Rates", body: [p("Choose My Rates.")] }, { title: "Add a lender", body: [p("Press Add.")] }] },
      h2("for-a-member"),
      { t: "steps", items: [{ title: "Find the company card", body: [p("Find it.")] }] },
      h2("more-about-this"),
      p("No steps here."),
    ],
  } as unknown as HelpArticle;
  const count = stepCounter([two, { ...article, type: "explainer", slug: "an-explainer" } as unknown as HelpArticle]);
  const sectionPlan = (section: string | undefined, scenes: HelpVideoScene[]): HelpVideoList => ({ app: APP, videos: [{ article: "two-audiences", ...(section !== undefined ? { section } : {}), scenes }] });
  const owner = [scene(1, { actions: [{ hold: 1, poster: true }] }), scene(2)];

  test("stepWords takes one section's steps; an unknown section is null; no section is every step", () => {
    assert.deepEqual(stepWords(two, "for-the-owner")?.map((s) => s.title), ["Open My Rates", "Add a lender"]);
    assert.deepEqual(stepWords(two, "for-a-member")?.map((s) => s.title), ["Find the company card"]);
    assert.deepEqual(stepWords(two, "more-about-this"), []);
    assert.equal(stepWords(two, "nope"), null);
    assert.deepEqual(stepWords(two)?.map((s) => s.title), ["Open My Rates", "Add a lender", "Find the company card"]);
  });

  test("a plan naming a section needs one scene per step of that section only", () => {
    const r = validateVideoList(sectionPlan("for-the-owner", owner), shots(), count);
    assert.equal(r.ok, true, r.ok ? "" : r.errors.join("; "));
    const member = validateVideoList(sectionPlan("for-a-member", [scene(1, { actions: [{ hold: 1, poster: true }] })]), shots(), count);
    assert.equal(member.ok, true, member.ok ? "" : member.errors.join("; "));
  });

  test("control: the same two scenes with no section are refused (the article has three steps)", () => {
    const r = validateVideoList(sectionPlan(undefined, owner), shots(), count);
    assert.match(r.ok ? "" : r.errors.join("\n"), /step 3 has 0 scenes; every step of the article has exactly one/);
  });

  test("a scene count that doesn't match the section is refused, with the counts", () => {
    const r = validateVideoList(sectionPlan("for-the-owner", [...owner, scene(3)]), shots(), count);
    const errors = r.ok ? "" : r.errors.join("\n");
    assert.match(errors, /videos\[0\]: 3 scenes, but section "for-the-owner" of two-audiences has 2 steps: one scene per step of the section \(R-113\)/);
    assert.match(errors, /scenes\[2\]\.step must be a step of section "for-the-owner" of two-audiences \(1 to 2\)/);
    const short = validateVideoList(sectionPlan("for-the-owner", [scene(1, { actions: [{ hold: 1, poster: true }] })]), shots(), count);
    assert.match(short.ok ? "" : short.errors.join("\n"), /1 scenes, but section "for-the-owner" of two-audiences has 2 steps/);
  });

  test("an unknown section, a section with no steps, and a malformed section are refused by name", () => {
    const unknown = validateVideoList(sectionPlan("nope", owner), shots(), count);
    assert.match(unknown.ok ? "" : unknown.errors.join("\n"), /videos\[0\]\.section: "nope" is not a section of two-audiences; the sections that hold steps are for-the-owner, for-a-member \(R-113\)/);
    const empty = validateVideoList(sectionPlan("more-about-this", owner), shots(), count);
    assert.match(empty.ok ? "" : empty.errors.join("\n"), /videos\[0\]\.section: "more-about-this" holds no steps in two-audiences/);
    const bad = validateVideoList(sectionPlan("For_The_Owner", owner), shots(), count);
    assert.match(bad.ok ? "" : bad.errors.join("\n"), /videos\[0\]\.section must be the id of a ## heading: lowercase words joined by hyphens/);
    const explainer = validateVideoList({ app: APP, videos: [{ article: "an-explainer", scenes: owner }] }, shots(), count);
    assert.match(explainer.ok ? "" : explainer.errors.join("\n"), /is not an article with steps in this app/);
  });

  test("the plan's section and the article's front matter must agree once the video is ready", () => {
    const ready = { src: "a.mp4", captions: "a.vtt", chapters: [] };
    assert.equal(sectionMismatch("for-the-owner", "coming-soon"), null);
    assert.equal(sectionMismatch("for-the-owner", null), null);
    assert.equal(sectionMismatch("for-the-owner", { ...ready, section: "for-the-owner" }), null);
    assert.equal(sectionMismatch(undefined, ready), null);
    assert.match(sectionMismatch("for-the-owner", ready) ?? "", /the plan names section "for-the-owner" but the article's front matter names none/);
    assert.match(sectionMismatch(undefined, { ...ready, section: "for-a-member" }) ?? "", /the plan names no section but the article's front matter names "for-a-member"/);
    assert.match(sectionMismatch("for-the-owner", { ...ready, section: "for-a-member" }) ?? "", /the plan names section "for-the-owner" but the article's front matter names "for-a-member"/);
  });
});

describe("record: the recorder against the fixture app (R-111)", () => {
  test("every frame is masked: two runs whose rate, date, time and count differ write the same frames", async () => {
    const first = await record();
    assert.equal(first.code, 0, first.lines.join("\n"));
    assert.deepEqual(first.recorded, [1, 2]);
    const a = frameHashes();
    assert.ok(a.length > 10, `${a.length} frames`);
    fixture.state.rate = "7.875%";
    fixture.state.date = "Jan 3";
    fixture.state.time = "4:12 PM";
    fixture.state.count = "97 quotes";
    const second = await record();
    assert.equal(second.code, 0, second.lines.join("\n"));
    assert.deepEqual(frameHashes(), a, "a frame changed with the rate, date, time or count: it was not masked");
    assert.deepEqual(fixture.writes, []);
  });
  test("the scene record carries the step words as timed captions and the poster frame", async () => {
    const run = await record();
    assert.equal(run.code, 0, run.lines.join("\n"));
    const s1 = JSON.parse(readFileSync(join(work, SLUG, "scene-1", "scene.json"), "utf8")) as { cues: { startMs: number; endMs: number; text: string }[]; poster: string | null; frames: { ms: number }[] };
    assert.deepEqual(
      s1.cues.map((c) => c.text),
      ["1. Open the menu", "Click your name.", "The menu opens."],
    );
    const total = s1.frames.reduce((x, f) => x + f.ms, 0);
    assert.equal(s1.cues[s1.cues.length - 1]?.endMs, total);
    for (const [i, c] of s1.cues.entries()) assert.ok(c.endMs - c.startMs >= (i < s1.cues.length - 1 ? 2200 : 0), JSON.stringify(c));
    assert.match(s1.poster ?? "", /^f-\d{4}\.png$/);
  });
  test("a click that tries to write fails its scene, and the write never reaches the app", async () => {
    const run = await record({ videos: plan([scene(1, { actions: [{ hold: 0.2, poster: true }] }), scene(2, { actions: [{ click: "#save" }] })]) });
    assert.equal(run.code, 1);
    assert.deepEqual(run.recorded, [1]);
    assert.match(run.failed[0]?.reason ?? "", /clicking #save tried to write \(POST http:\/\/127\.0\.0\.1:\d+\/api\/save\), which the fence aborted; point at a control that saves/);
    assert.deepEqual(fixture.writes, []);
  });
  describe("HA-1461: a caption that tells the reader to press something starts before the press", () => {
    // The step's words decide it, so the article is swapped for one whose second caption is under test.
    const saying = (sentence: string): HelpBundle => {
      const steps = { t: "steps", items: [{ title: "Your name", body: [p("The menu.")] }, { title: "The settings", body: [p(sentence)] }] };
      return { articles: [{ slug: SLUG, type: "how-to", body: [steps] }] } as unknown as HelpBundle;
    };
    /** When the second caption of step 2 starts, with `act` as the action that carries it, and the picture on screen at that moment. */
    const startOf = async (sentence: string, act: HelpVideoAction): Promise<{ at: number; shown: string; last: string }> => {
      const videos = plan([scene(1, { writes: "local", actions: [{ hold: 0.2, poster: true }] }), scene(2, { writes: "local", actions: [{ hold: 0.2, say: true }, act] })]);
      const run = await record({ videos, bundle: saying(sentence) });
      assert.equal(run.code, 0, JSON.stringify(run.failed));
      const dir = join(work, SLUG, "scene-2");
      const rec = JSON.parse(readFileSync(join(dir, "scene.json"), "utf8")) as { frames: { file: string; ms: number }[]; cues: { startMs: number; text: string }[] };
      const cue = rec.cues[1];
      assert.equal(cue?.text, sentence);
      let t = 0;
      // The caption goes up on the last picture drawn before it.
      const shown = rec.frames.filter((f) => (t += f.ms) <= cue!.startMs || t - f.ms < cue!.startMs).at(-1)!.file;
      const hash = (f: string) => createHash("sha256").update(readFileSync(join(dir, f))).digest("hex");
      return { at: cue!.startMs, shown: hash(shown), last: hash(rec.frames.at(-1)!.file) };
    };
    const MENU = "[data-help='account-menu-button']";
    for (const sentence of ["Click your name.", "Then press your name.", "Under your photo, choose your name.", "Point at it and open the menu.", "Points is optional, so you can press Next: Add to Website ›."]) {
      test(`"${sentence}" is up while the pointer is on the control, exactly as for a point`, { timeout: 60_000 }, async () => {
        const pointed = await startOf(sentence, { point: MENU, say: true });
        const clicked = await startOf(sentence, { click: MENU, say: true });
        assert.equal(clicked.at, pointed.at);
        assert.equal(clicked.shown, pointed.shown, "the page as it was before the press");
        assert.notEqual(clicked.last, clicked.shown, "and the press still happens, after it");
      });
    }
    // HA-1800: "so you can press" asks for a press; "You can't change" doesn't.
    for (const sentence of ["The menu opens.", "When you press it, the menu opens.", "You can't change the legal words, only your details."]) {
      test(`control: "${sentence}" says what the press did, so it starts after it`, { timeout: 60_000 }, async () => {
        const pointed = await startOf(sentence, { point: MENU, say: true });
        const clicked = await startOf(sentence, { click: MENU, say: true });
        assert.ok(clicked.at > pointed.at, `${clicked.at} > ${pointed.at}`);
        assert.equal(clicked.shown, clicked.last);
      });
    }
    // HA-1803: "Give each button its words" asks for the typing as "Type" does.
    for (const sentence of ["Type your name.", "Give each button its words and a link."]) {
      test(`typing: "${sentence}" is up before the first letter`, { timeout: 60_000 }, async () => {
        const pointed = await startOf(sentence, { point: "#nickname", say: true });
        const typed = await startOf(sentence, { type: "Megan", into: "#nickname", say: true });
        assert.equal(typed.at, pointed.at);
        assert.equal(typed.shown, pointed.shown);
      });
    }
  });
  test("R-112: a writes scene lets its click's POST reach the local app, listed in allowed", async () => {
    const run = await record({ videos: plan([scene(1, { actions: [{ hold: 0.2, poster: true }] }), scene(2, { writes: "local", actions: [{ click: "#save", say: true }] })]) });
    assert.equal(run.code, 0, JSON.stringify(run.failed));
    assert.deepEqual(fixture.writes, ["POST /api/save"]);
    assert.equal(run.allowed.length, 1);
    assert.match(run.allowed[0] ?? "", /^POST http:\/\/127\.0\.0\.1:\d+\/api\/save$/);
    assert.ok(run.lines.some((l) => /^ALLOWED POST .*\/api\/save .*R-112/.test(l)));
  });
  test("R-112: a writes scene still refuses a write to any other origin, and the app gets nothing from it", async () => {
    const run = await record({ videos: plan([scene(1, { actions: [{ hold: 0.2, poster: true }] }), scene(2, { writes: "local", actions: [{ click: "#off", say: true }] })]) });
    assert.equal(run.code, 0, JSON.stringify(run.failed));
    assert.deepEqual(run.allowed, []);
    assert.ok(run.aborted.includes("POST http://192.0.2.1/api/save"), JSON.stringify(run.aborted));
    assert.deepEqual(fixture.writes, []);
  });
  test("R-112: a path in the plan's quiet list stays aborted even in a writes scene", async () => {
    const list = plan([scene(1, { actions: [{ hold: 0.2, poster: true }] }), scene(2, { writes: "local", actions: [{ click: "#save", say: true }] })]);
    (list.videos[0] as HelpVideoPlan).quiet = ["/api/save"];
    const run = await record({ videos: list });
    assert.equal(run.code, 0, JSON.stringify(run.failed));
    assert.deepEqual(run.allowed, []);
    assert.ok(run.aborted.some((x) => /^POST http:\/\/127\.0\.0\.1:\d+\/api\/save$/.test(x)), JSON.stringify(run.aborted));
    assert.deepEqual(fixture.writes, [], "the quiet path never reached the app");
  });
  test("prompt 310: a picked file's bytes reach the app in the upload's body (the route is shown it empty)", async () => {
    const rel = "shots/fixtures/demo-company-logo.png";
    mkdirSync(join(work, "repo", "shots", "fixtures"), { recursive: true });
    const bytes = readFileSync(new URL(`../${rel}`, import.meta.url));
    writeFileSync(join(work, "repo", rel), bytes);
    const upload = plan([scene(1, { path: "/upload", writes: "local", actions: [{ upload: rel, into: "#pick", say: true, poster: true }, { click: "#send", say: true }] }), scene(2, { path: "/upload", actions: [{ hold: 0.2, say: true }] })]);
    const run = await record({ videos: upload });
    assert.equal(run.code, 0, JSON.stringify(run.failed));
    assert.deepEqual(fixture.writes, ["POST /api/upload"]);
    assert.equal(fixture.uploads.length, 1);
    const body = fixture.uploads[0] as Buffer;
    assert.ok(body.includes(bytes), "the app received the picked PNG's bytes");
    assert.ok(body.includes(Buffer.from('filename="demo-company-logo.png"')));
    assert.equal(run.allowed.length, 1);
    assert.match(run.allowed[0] ?? "", /^POST http:\/\/127\.0\.0\.1:\d+\/api\/upload$/);
  });
  test("R-112: a type action types the made-up text a character at a time into the field", async () => {
    const run = await record({ videos: plan([scene(1, { actions: [{ hold: 0.2, poster: true }] }), scene(2, { writes: "local", actions: [{ type: "Megan", into: "#nickname", say: true }] })]) });
    assert.equal(run.code, 0, JSON.stringify(run.failed));
    const s2 = JSON.parse(readFileSync(join(work, SLUG, "scene-2", "scene.json"), "utf8")) as { frames: { ms: number }[] };
    assert.ok(s2.frames.filter((f) => f.ms === 110).length >= 5, "one frame per typed character");
  });
  test("prompt 377: a date typed month, day, year is accepted as the date the field then holds; another date is not", async () => {
    const typing = (type: string) => record({ videos: plan([scene(1, { actions: [{ hold: 0.2, poster: true }] }), scene(2, { writes: "local", actions: [{ type, into: "#starts-on", say: true }] })]) });
    const ok = await typing("12222026");
    assert.equal(ok.code, 0, JSON.stringify(ok.failed));
    // No 13th month: the field makes another date of it (or none), and the scene fails instead of showing it.
    const bad = await typing("13222026");
    assert.equal(bad.code, 1);
    assert.match(bad.failed[0]?.reason ?? "", /the field reads "2026-12-22" after typing "13222026"/);
  });
  test("HA-1431: a date field the page swaps away once it is filled fails the step: its date can't be read", async () => {
    const typing = (type: string) => record({ videos: plan([scene(1, { actions: [{ hold: 0.2, poster: true }] }), scene(2, { writes: "local", actions: [{ type, into: "#ends-on", say: true }] })]) });
    const swapped = await typing("12312037");
    assert.equal(swapped.code, 1);
    assert.match(swapped.failed[0]?.reason ?? "", /the date field can't be read after typing "12312037"/);
    // Control: the same field with a date it keeps is read, and the step records.
    const kept = await typing("12312035");
    assert.equal(kept.code, 0, JSON.stringify(kept.failed));
  });
  test("HA-1432: a text field that reads like a date is compared as typed, never as month, day, year", async () => {
    const typing = (type: string) => record({ videos: plan([scene(1, { actions: [{ hold: 0.2, poster: true }] }), scene(2, { writes: "local", actions: [{ type, into: "#code", say: true }] })]) });
    const ok = await typing("20261222");
    assert.equal(ok.code, 0, JSON.stringify(ok.failed));
  });
  test("continues: the next step starts on the page as the last one left it, so a typed value not saved yet is still there", async () => {
    const typed = plan([scene(1, { writes: "local", actions: [{ type: "Megan", into: "#nickname", say: true, poster: true }] }), scene(2, { writes: "local", continues: true, actions: [{ hold: 0.2, say: true }, { click: "#save" }] })]);
    const run = await record({ videos: typed });
    assert.equal(run.code, 0, JSON.stringify(run.failed));
    assert.ok(run.lines.some((l) => /^RECORDED step 2 \(officer\) continuing step 1:/.test(l)), run.lines.join("\n"));
    // The continued step's own write is listed under it, on the page step 1 opened.
    assert.ok(run.lines.some((l) => /^ALLOWED POST http:\/\/127\.0\.0\.1:\d+\/api\/save \(video\.open-the-menu\.step-2 desktop\)/.test(l)), run.lines.join("\n"));
    assert.deepEqual(run.allowed.length, 1);
    assert.deepEqual(fixture.writes, ["POST /api/save"]);
    const h = frameHashes();
    const lastOf1 = h.filter((x) => x.startsWith("scene-1/")).pop()?.split(" ")[1];
    const firstOf2 = h.find((x) => x.startsWith("scene-2/"))?.split(" ")[1];
    assert.equal(firstOf2, lastOf1, "step 2 opens on step 1's last picture: the typed name, the pointer where it was");
  });
  test("prompt 410: a page that reloads itself after refused sockets keeps its place: the socket is held open, joined to nothing", { timeout: 60_000 }, async () => {
    const actions: HelpVideoAction[] = [{ type: "Megan", into: "#n", say: true, poster: true }, { waitFor: "#kept" }, { hold: 1 }, { point: "#kept" }];
    const run = await record({ videos: plan([scene(1, { path: "/dev-socket", writes: "local", actions }), scene(2)]) });
    assert.equal(run.code, 0, JSON.stringify(run.failed));
    assert.equal(run.aborted.filter((x) => x === `WEBSOCKET ws://127.0.0.1:${fixture.port}/hmr`).length, 1, "one socket, never refused, so never tried again");
    assert.equal(fixture.sockets, 0, "a WebSocket reached the app");
  });
  test("continues control: without it, the next step loads its path again and the typed value is gone", async () => {
    const typed = plan([scene(1, { writes: "local", actions: [{ type: "Megan", into: "#nickname", say: true, poster: true }] }), scene(2, { writes: "local", actions: [{ hold: 0.2, say: true }] })]);
    const run = await record({ videos: typed });
    assert.equal(run.code, 0, JSON.stringify(run.failed));
    const h = frameHashes();
    assert.notEqual(h.find((x) => x.startsWith("scene-2/"))?.split(" ")[1], h.filter((x) => x.startsWith("scene-1/")).pop()?.split(" ")[1]);
  });
  test("continues: a continued step recorded alone (--step) fails, naming the step it continues", async () => {
    const typed = plan([scene(1, { writes: "local", actions: [{ type: "Megan", into: "#nickname", poster: true }] }), scene(2, { writes: "local", continues: true })]);
    const run = await record({ videos: typed, step: 2 });
    assert.equal(run.code, 1);
    assert.deepEqual(run.failed, [{ step: 2, reason: "it continues step 1, which was not recorded just before it in this run (record the steps together, without --step)" }]);
  });
  test("HA-1062: Check Your Rate step 8's masks hide the domain check's time: two runs whose time differs write the same frames", async () => {
    const cyr = (videoPlans as HelpVideoList).videos.find((v) => v.article === "get-started-with-check-your-rate");
    const goLive = cyr?.scenes.find((s) => s.step === 8);
    assert.ok(goLive, "the plan has Check Your Rate step 8");
    const masks = goLive.mask;
    const list = () => plan([scene(1, { path: "/domain", mask: masks, actions: [{ point: "#done", say: true, poster: true }] }), scene(2, { path: "/domain", mask: masks, actions: [{ hold: 0.2, say: true }] })]);
    fixture.state.checked = "05:38 PM";
    const a = await record({ videos: list() });
    assert.equal(a.code, 0, JSON.stringify(a.failed));
    const first = frameHashes();
    fixture.state.checked = "11:02 AM";
    const b = await record({ videos: list() });
    assert.equal(b.code, 0, JSON.stringify(b.failed));
    assert.deepEqual(frameHashes(), first, "the check's time shows through Check Your Rate step 8's masks");
  });
  test("HA-1062 control: without the domain-check mask, the same two runs write different frames", async () => {
    const masks = ["[data-help-mask='rate']"];
    const list = () => plan([scene(1, { path: "/domain", mask: masks, actions: [{ point: "#done", say: true, poster: true }] }), scene(2, { path: "/domain", mask: masks, actions: [{ hold: 0.2, say: true }] })]);
    fixture.state.checked = "05:38 PM";
    await record({ videos: list() });
    const first = frameHashes();
    fixture.state.checked = "11:02 AM";
    await record({ videos: list() });
    assert.notDeepEqual(frameHashes(), first, "the fixture's time must be visible when unmasked, or the test above proves nothing");
  });
  test("R-115: Rate Check by text step 1's masks hide Home's card date and time: two runs whose date and time differ write the same frames", async () => {
    const v7 = (videoPlans as HelpVideoList).videos.find((v) => v.article === "turn-on-rate-check-by-text");
    const open = v7?.scenes.find((s) => s.step === 1);
    assert.ok(open, "the plan has Rate Check by text step 1");
    assert.equal(open.path, "/dashboard/scenarios", "step 1 opens on Home");
    const masks = open.mask;
    const list = () => plan([scene(1, { path: "/home-card", mask: masks, actions: [{ point: "#done", say: true, poster: true }] }), scene(2, { path: "/home-card", mask: masks, actions: [{ hold: 0.2, say: true }] })]);
    fixture.state.received = "Dec 1, 2026, 12:00 PM";
    const a = await record({ videos: list() });
    assert.equal(a.code, 0, JSON.stringify(a.failed));
    const first = frameHashes();
    // Same characters wide (digits only differ): a mask box follows the text it covers, so a longer date would change the frames by itself.
    fixture.state.received = "Dec 7, 2026, 03:41 PM";
    const b = await record({ videos: list() });
    assert.equal(b.code, 0, JSON.stringify(b.failed));
    assert.deepEqual(frameHashes(), first, "Home's card date and time show through Rate Check by text step 1's masks");
  });
  test("R-115 control: without the card's mask, the same two runs write different frames", async () => {
    const masks = ["[data-help-mask='rate']"];
    const list = () => plan([scene(1, { path: "/home-card", mask: masks, actions: [{ point: "#done", say: true, poster: true }] }), scene(2, { path: "/home-card", mask: masks, actions: [{ hold: 0.2, say: true }] })]);
    fixture.state.received = "Dec 1, 2026, 12:00 PM";
    await record({ videos: list() });
    const first = frameHashes();
    fixture.state.received = "Dec 7, 2026, 03:41 PM";
    await record({ videos: list() });
    assert.notDeepEqual(frameHashes(), first, "the fixture's date and time must be visible when unmasked, or the test above proves nothing");
  });
  test("refused before any browser when the probe is not a demo branch", async () => {
    fixture.state.probe = "production";
    const run = await record({ launch: () => Promise.reject(new Error("no browser may start")) });
    assert.equal(run.code, 1);
    assert.match(run.refused ?? "", /.+/);
  });
});

const ffmpeg = spawnSync("ffmpeg", ["-hide_banner", "-encoders"], { encoding: "utf8" });
const hasX264 = ffmpeg.status === 0 && /libx264/.test(ffmpeg.stdout);

describe("record: assembling the video (R-111)", () => {
  test("H.264, fast-start, silent; the running time is the frames'; WebVTT cues; chapters at whole seconds; a WebP poster", { skip: hasX264 ? false : "ffmpeg with libx264 is not installed (brew install ffmpeg)" }, async () => {
    const run = await record();
    assert.equal(run.code, 0, run.lines.join("\n"));
    const p0 = plan().videos[0] as HelpVideoPlan;
    const r = await assembleVideo({ root: join(work, "repo"), app: APP, article: SLUG, plan: p0, titles: ["Open the menu", "Find Save changes"], work });
    assert.equal(r.code, 0, r.lines.join("\n"));
    const mp4 = readMp4(new Uint8Array(readFileSync(join(work, "repo", "videos", APP, `${SLUG}.mp4`))));
    assert.equal(mp4.ok, true, mp4.ok ? "" : mp4.reason);
    assert.equal(mp4.ok && mp4.value.durationSeconds, r.durationSeconds);
    assert.equal(r.chapters[0]?.startSeconds, 0);
    assert.deepEqual(
      r.chapters.map((c) => c.id),
      ["open-the-menu", "find-save-changes"],
    );
    assert.ok(Number.isInteger(r.chapters[1]?.startSeconds) && (r.chapters[1]?.startSeconds ?? 0) > 0);
    const vtt = readFileSync(join(work, "repo", "videos", APP, `${SLUG}.vtt`));
    assert.equal(isWebVtt(new Uint8Array(vtt)), true);
    assert.match(vtt.toString("utf8"), /00:00:0\d\.\d{3} --> .*\n1\. Open the menu\n/);
    assert.match(vtt.toString("utf8"), /\n2\. Find Save changes\n/);
    assert.equal(isWebP(new Uint8Array(readFileSync(join(work, "repo", "videos", APP, `${SLUG}.webp`)))), true);
    // R-113: no section, no section line; a plan with a section prints it in the front matter, before the chapters.
    assert.equal(r.lines.some((l) => /^  section:/.test(l)), false);
    const s = await assembleVideo({ root: join(work, "repo"), app: APP, article: SLUG, plan: { ...p0, section: "for-the-owner" }, titles: ["Open the menu", "Find Save changes"], work });
    assert.equal(s.code, 0, s.lines.join("\n"));
    const fm = s.lines.slice(s.lines.indexOf("FRONT MATTER:") + 1);
    assert.deepEqual(fm.slice(0, 6), ["video:", `  src: ${SLUG}.mp4`, `  captions: ${SLUG}.vtt`, `  poster: ${SLUG}.webp`, "  section: for-the-owner", "  chapters:"]);
  });
});
