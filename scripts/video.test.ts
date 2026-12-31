/**
 * R-111: a help video in this repo. The front matter names its files in videos/<app>/; check:content and the build
 * refuse a missing file, a wrong kind of file, a file over its size limit, chapters out of order or repeated or at the
 * end, and a video on an article that isn't how-to or getting-started. The build measures the running time from the
 * MP4 (never typed) and emits R-111 point 3's shape exactly.
 */
import assert from "node:assert/strict";
import { closeSync, mkdirSync, mkdtempSync, openSync, rmSync, writeFileSync, writeSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, describe, it } from "node:test";
import { box, edts, elst, film, mp4, sha8, soundEntry, VIDEO_LIMITS, VTT, WEBP, webp, type Edit, type FilmOpts } from "../test/mp4-fixture.js";
import { buildApp, type AppBuild, type GitInfo } from "./build.js";
import { loadApp } from "./load-content.js";
import type { HelpInline } from "../src/types.js";

const APP = "pathfinder-pro";
const TODAY = "2026-12-09";
const GIT: GitInfo = { commit: "0123456789abcdef0123456789abcdef01234567", commitTime: "2026-12-09T23:11:57.000Z", updatedAt: () => "2026-12-09T20:00:00.000Z" };

// ─── A content repo ──────────────────────────────────────────────────────────────────────────────────────────────

const dirs: string[] = [];
after(() => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
});

const BODY = [
  "## Steps",
  "",
  ':::step{title="Open the page"}',
  "Open **My Rates** from the menu.",
  ":::",
  "",
  ':::step{title="Press Save"}',
  "Press **Save borrower**.",
  ":::",
].join("\n");

const CHAPTERS = "  chapters:\n    - { id: open-the-page, title: Open the page, startSeconds: 0 }\n    - { id: press-save, title: Press Save, startSeconds: 40 }";
const READY = `video:\n  src: intro.mp4\n  captions: intro.vtt\n  poster: intro.webp\n${CHAPTERS}`;

function article(video: string, type = "how-to", body = BODY): string {
  return [
    "---",
    "title: Save your sample borrower",
    `type: ${type}`,
    "topic: rates",
    "plans: [rates]",
    "routes: [/dashboard/rates]",
    "audience: everyone",
    'lastChecked: "2026-12-09"',
    'checkedAt: "f2fc9ff5cb"',
    "quickAnswer: Open My Rates and press Save borrower.",
    video,
    "---",
    "",
    body,
    "",
  ].join("\n");
}

function repo(video: string, files: Record<string, Buffer> = { "intro.mp4": mp4(), "intro.vtt": VTT, "intro.webp": WEBP }, type = "how-to", body = BODY): string {
  const dir = mkdtempSync(join(tmpdir(), "help-video-"));
  dirs.push(dir);
  for (const d of ["apps", "topics", "glossary", "synonyms", `articles/${APP}`, `videos/${APP}`]) mkdirSync(join(dir, d), { recursive: true });
  writeFileSync(join(dir, `apps/${APP}.yaml`), `app: ${APP}\nname: PathfinderPro\nhelpTitle: PathfinderPro Help\nplans:\n  rates:\n    name: Rates\n    onSale: true\n`);
  writeFileSync(join(dir, `topics/${APP}.yaml`), `app: ${APP}\ntopics:\n  - key: rates\n    title: Rates\n    blurb: Your lenders\n    order: 1\n`);
  writeFileSync(join(dir, `glossary/${APP}.yaml`), `app: ${APP}\nterms:\n  - term: Default Assumptions\n    meaning: "The sample borrower behind your rates."\n`);
  writeFileSync(join(dir, "synonyms/_shared.yaml"), "synonyms:\n  sign in: [log in]\n");
  writeFileSync(join(dir, `synonyms/${APP}.yaml`), `app: ${APP}\nsynonyms:\n  website rates: [rate widget]\n`);
  writeFileSync(join(dir, `articles/${APP}/save-your-borrower.md`), article(video, type, body));
  for (const [name, bytes] of Object.entries(files)) writeFileSync(join(dir, `videos/${APP}/${name}`), bytes);
  return dir;
}

/** The check:content issues (loadApp is what check:content runs) as [path, message]. */
const checked = (dir: string): [string, string][] => loadApp(dir, APP, TODAY).issues.map((i) => [i.path, i.message]);
const build = (dir: string): AppBuild => buildApp(dir, APP, { today: TODAY, git: GIT });

/** Refused by check:content AND by the build, at `path`, with a message matching `message`. */
function refused(dir: string, path: string, message: RegExp): void {
  const issues = checked(dir);
  assert.ok(issues.some(([p, m]) => p === path && message.test(m)), `check:content: expected ${path} ~ ${message}; got ${JSON.stringify(issues)}`);
  const b = build(dir);
  assert.equal(b.bundle, null, "a refused build writes no bundle");
  assert.ok(b.issues.some((i) => message.test(i.message)), `build: expected ~ ${message}; got ${JSON.stringify(b.issues)}`);
}

// ─── check:content and the build ─────────────────────────────────────────────────────────────────────────────────

describe("R-111: check:content and the build refuse a video that can't be served as the contract says", () => {
  it("a missing file", () => {
    refused(repo(READY, { "intro.vtt": VTT, "intro.webp": WEBP }), "video.src", /videos\/pathfinder-pro\/intro\.mp4 does not exist/);
    refused(repo(READY, { "intro.mp4": mp4(), "intro.webp": WEBP }), "video.captions", /intro\.vtt does not exist/);
    refused(repo(READY, { "intro.mp4": mp4(), "intro.vtt": VTT }), "video.poster", /intro\.webp does not exist/);
  });

  it("a wrong type: by its name, and by its bytes", () => {
    refused(repo(READY.replace("intro.mp4", "intro.mov")), "video.src", /ending \.mp4/);
    refused(repo(READY.replace("captions: intro.vtt", "captions: intro.srt")), "video.captions", /ending \.vtt/);
    refused(repo(READY, { "intro.mp4": VTT, "intro.vtt": VTT, "intro.webp": WEBP }), "video.src", /intro\.mp4 is not an MP4/);
    refused(repo(READY, { "intro.mp4": mp4(), "intro.vtt": mp4(), "intro.webp": WEBP }), "video.captions", /is not WebVTT/);
    refused(repo(READY, { "intro.mp4": mp4(), "intro.vtt": VTT, "intro.webp": VTT }), "video.poster", /is not a WebP/);
    refused(repo(READY, { "intro.mp4": mp4({ mdatFirst: true }), "intro.vtt": VTT, "intro.webp": WEBP }), "video.src", /not fast-start/);
    refused(repo(READY, { "intro.mp4": mp4({ sound: [[soundEntry()], [soundEntry()]] }), "intro.vtt": VTT, "intro.webp": WEBP }), "video.src", /2 sound tracks/);
    refused(repo(READY, { "intro.mp4": mp4({ sound: [[soundEntry("ac-3", null)]] }), "intro.vtt": VTT, "intro.webp": WEBP }), "video.src", /ac-3, not AAC/);
    assert.deepEqual(checked(repo(READY, { "intro.mp4": mp4({ sound: [[soundEntry()]] }), "intro.vtt": VTT, "intro.webp": WEBP })), [], "one AAC track is taken");
  });

  it(`a file over its size limit (MP4 ${VIDEO_LIMITS.mp4} bytes): one byte over is refused, the limit itself is not`, () => {
    const base = mp4().length;
    const over = repo(READY, { "intro.mp4": mp4({ pad: VIDEO_LIMITS.mp4 + 1 - base }), "intro.vtt": VTT, "intro.webp": WEBP });
    refused(over, "video.src", /is 10000001 bytes; a help video's \.mp4 may be at most 10000000 bytes/);
    const at = repo(READY, { "intro.mp4": mp4({ pad: VIDEO_LIMITS.mp4 - base }), "intro.vtt": VTT, "intro.webp": WEBP });
    assert.deepEqual(checked(at), []);
    const bigVtt = repo(READY, { "intro.mp4": mp4(), "intro.vtt": Buffer.concat([VTT, Buffer.alloc(VIDEO_LIMITS.vtt, 0x20)]), "intro.webp": WEBP });
    refused(bigVtt, "video.captions", /may be at most 100000 bytes/);
    // A sparse file: the size check reads the size, not the bytes.
    const sparse = repo(READY, { "intro.vtt": VTT, "intro.webp": WEBP });
    const fd = openSync(join(sparse, `videos/${APP}/intro.mp4`), "w");
    writeSync(fd, mp4());
    writeSync(fd, Buffer.from([0]), 0, 1, 50_000_000);
    closeSync(fd);
    refused(sparse, "video.src", /is 50000001 bytes/);
  });

  it("chapters out of order, a first chapter after 0, a duplicate id, a chapter at or past the end", () => {
    refused(repo(READY.replace("startSeconds: 40", "startSeconds: 0")), "video.chapters[1].startSeconds", /after the chapter before it/);
    refused(repo(READY.replace("title: Open the page, startSeconds: 0", "title: Open the page, startSeconds: 3")), "video.chapters[0].startSeconds", /first chapter starts at 0/);
    refused(repo(READY.replace("id: press-save", "id: open-the-page")), "video.chapters[1].id", /duplicate chapter id "open-the-page"/);
    refused(repo(READY.replace("startSeconds: 40", "startSeconds: 83")), "video.chapters[1].startSeconds", /83 is at or past the end of the video \(it runs 83 s\)/);
    refused(repo(READY.replace("startSeconds: 40", "startSeconds: 120")), "video.chapters[1].startSeconds", /at or past the end/);
    refused(repo(READY.replace("id: press-save", "id: Press_Save")), "video.chapters[1].id", /lowercase words/);
    refused(repo(READY.replace("title: Press Save", "title: Press **Save**")), "video.chapters[1].title", /plain text/);
  });

  it("a video on an article that isn't how-to or getting-started", () => {
    refused(repo(READY, undefined, "explainer"), "video", /only a how-to or getting-started article has a video \(R-111\); this one is explainer/);
    refused(repo("video: coming-soon", undefined, "faq"), "video", /this one is faq/);
  });

  it("a typed running time: durationSeconds is not a front matter key (the build measures it)", () => {
    refused(repo(`${READY}\n  durationSeconds: 83`), "video.durationSeconds", /unknown key "durationSeconds"/);
  });
});

describe("R-111 point 3: the bundle's video", () => {
  it("is exactly { status, src, captions, poster, transcript, durationSeconds, chapters }, the files content-addressed", () => {
    const files = { "intro.mp4": mp4(), "intro.vtt": VTT, "intro.webp": WEBP };
    const b = build(repo(READY, files));
    assert.deepEqual(b.issues, []);
    const video = b.bundle?.articles[0]?.video;
    assert.deepEqual(Object.keys(video ?? {}), ["status", "src", "captions", "poster", "transcript", "durationSeconds", "chapters"]);
    assert.deepEqual(video, {
      status: "ready",
      src: `/${APP}/video/${sha8(files["intro.mp4"])}.mp4`,
      captions: `/${APP}/video/${sha8(VTT)}.vtt`,
      poster: `/${APP}/video/${sha8(WEBP)}.webp`,
      transcript: [
        { t: "p", c: [{ t: "strong", c: [{ t: "text", v: "1. Open the page" }] }] },
        { t: "p", c: [{ t: "text", v: "Open " }, { t: "ui", v: "My Rates" }, { t: "text", v: " from the menu." }] },
        { t: "p", c: [{ t: "strong", c: [{ t: "text", v: "2. Press Save" }] }] },
        { t: "p", c: [{ t: "text", v: "Press " }, { t: "ui", v: "Save borrower" }, { t: "text", v: "." }] },
      ],
      durationSeconds: 83,
      chapters: [
        { id: "open-the-page", title: "Open the page", startSeconds: 0 },
        { id: "press-save", title: "Press Save", startSeconds: 40 },
      ],
    });
    assert.match(b.summary, /videos ready 1 of 1 slots/);
  });

  it("durationSeconds follows the file: the same front matter with a 61 s MP4 says 61", () => {
    const b = build(repo(READY, { "intro.mp4": mp4({ duration: 61_000 }), "intro.vtt": VTT, "intro.webp": WEBP }));
    assert.deepEqual(b.issues, []);
    const video = b.bundle?.articles[0]?.video;
    assert.equal(video?.status === "ready" ? video.durationSeconds : null, 61);
  });

  it("no poster: the key is left out, and coming-soon stays { status }", () => {
    const b = build(repo(READY.replace("  poster: intro.webp\n", ""), { "intro.mp4": mp4(), "intro.vtt": VTT }));
    assert.deepEqual(b.issues, []);
    assert.equal("poster" in (b.bundle?.articles[0]?.video ?? {}), false);
    const soon = build(repo("video: coming-soon", {}));
    assert.deepEqual(soon.bundle?.articles[0]?.video, { status: "coming-soon" });
    assert.match(soon.summary, /videos ready 0 of 1 slots/);
  });
});

// ─── R-113: a video of one section ───────────────────────────────────────────────────────────────────────────────

/** Two audiences in two sections, then a section with no steps (as turn-on-your-lenders-and-set-how-youre-paid). */
const TWO = [
  "## Steps for the owner",
  "",
  ':::step{title="Open the page"}',
  "Open **My Rates** from the menu.",
  ":::",
  "",
  ':::step{title="Press Save"}',
  "Press **Save borrower**.",
  ":::",
  "",
  "## Steps for a team member",
  "",
  ':::step{title="Find the company card"}',
  "Find **Your company's lenders**.",
  ":::",
  "",
  "## More about this",
  "",
  "Nothing to press here.",
].join("\n");
const OWNER_STEPS = [
  { t: "p", c: [{ t: "strong", c: [{ t: "text", v: "1. Open the page" }] }] },
  { t: "p", c: [{ t: "text", v: "Open " }, { t: "ui", v: "My Rates" }, { t: "text", v: " from the menu." }] },
  { t: "p", c: [{ t: "strong", c: [{ t: "text", v: "2. Press Save" }] }] },
  { t: "p", c: [{ t: "text", v: "Press " }, { t: "ui", v: "Save borrower" }, { t: "text", v: "." }] },
];
const MEMBER_STEP = [
  { t: "p", c: [{ t: "strong", c: [{ t: "text", v: "1. Find the company card" }] }] },
  { t: "p", c: [{ t: "text", v: "Find " }, { t: "ui", v: "Your company's lenders" }, { t: "text", v: "." }] },
];
const sectioned = (section: string, chapters = CHAPTERS): string => `video:\n  src: intro.mp4\n  captions: intro.vtt\n  poster: intro.webp\n  section: ${section}\n${chapters}`;
const ONE_CHAPTER = "  chapters:\n    - { id: find-the-company-card, title: Find the company card, startSeconds: 0 }";
const twoSections = (video: string): string => repo(video, undefined, "how-to", TWO);

/** Refused by the build (the section is a heading of the compiled body, which check:content does not compile). */
function buildRefused(dir: string, message: RegExp): void {
  const b = build(dir);
  assert.equal(b.bundle, null, "a refused build writes no bundle");
  assert.ok(b.issues.some((i) => message.test(i.message)), `build: expected ~ ${message}; got ${JSON.stringify(b.issues)}`);
}

/** Prompt 370: a guide whose steps sit in two groups under `###` headings (each compiles to a `qa` block). */
const GROUPED = [
  "## Steps",
  "",
  "### Set one loan type",
  "",
  ':::step{title="Open the page"}',
  "Open **My Rates** from the menu.",
  ":::",
  "",
  ':::step{title="Press Save"}',
  "Press **Save borrower**.",
  ":::",
  "",
  "### Copy it to the rest",
  "",
  ':::step{title="Find the company card"}',
  "Find **Your company's lenders**.",
  ":::",
  "",
  "## More about this",
  "",
  "Nothing to press here.",
].join("\n");

describe("prompt 370: steps grouped under ### headings are steps like any other", () => {
  const grouped = (video: string): string => repo(video, undefined, "how-to", GROUPED);
  const counted = [...OWNER_STEPS, { t: "p", c: [{ t: "strong", c: [{ t: "text", v: "3. Find the company card" }] }] }, MEMBER_STEP[1]];

  it("the transcript holds both groups, numbered straight through as the page numbers them", () => {
    const b = build(grouped(READY));
    assert.deepEqual(b.issues, []);
    const video = b.bundle?.articles[0]?.video;
    assert.deepEqual(video?.status === "ready" ? video.transcript : null, counted);
  });

  it("a video may name the ## section that holds the groups", () => {
    const b = build(grouped(sectioned("steps")));
    assert.deepEqual(b.issues, []);
    const video = b.bundle?.articles[0]?.video;
    assert.deepEqual(video?.status === "ready" ? video.transcript : null, counted);
  });

  it("a section with no steps is refused, naming the section that holds the groups", () => {
    buildRefused(grouped(sectioned("more-about-this")), /holds no steps; a video's section is the id of a ## heading that holds steps: steps \(R-113\)/);
  });
});

describe("HA-1350: a transcript counts on across every step the video covers, as the app's page does", () => {
  const step = (title: string): string => `:::step{title="${title}"}\nPress **${title}**.\n:::`;
  const plain = (c: HelpInline[]): string => c.map((i) => ("v" in i ? i.v : "c" in i ? plain(i.c) : "")).join("");
  const numbers = (...parts: string[]): string[] => {
    const b = build(repo(READY, undefined, "how-to", ["## Steps", ...parts].join("\n\n")));
    assert.deepEqual(b.issues, []);
    const video = b.bundle?.articles[0]?.video;
    const steps = video?.status === "ready" ? video.transcript.flatMap((x) => (x.t === "p" && x.c[0]?.t === "strong" ? [plain(x.c)] : [])) : [];
    return steps;
  };
  const A = [step("Open the page"), step("Press Save")];
  const B = [step("Find the card"), step("Copy it")];
  const C = [step("Go back"), step("Look again")];

  it("two top-level blocks", () => {
    assert.deepEqual(numbers(...A, "Then do the rest.", ...B), ["1. Open the page", "2. Press Save", "3. Find the card", "4. Copy it"]);
  });

  it("a group under a ### heading, then a top-level block", () => {
    assert.deepEqual(numbers("### Set one", ...A, "## Then", ...B), ["1. Open the page", "2. Press Save", "3. Find the card", "4. Copy it"]);
  });

  it("top level, group, top level", () => {
    assert.deepEqual(numbers(...A, "### Copy it to the rest", ...B, "## Last", ...C), ["1. Open the page", "2. Press Save", "3. Find the card", "4. Copy it", "5. Go back", "6. Look again"]);
  });
});

describe("R-113: a video may cover one section of its article", () => {
  it("names the owner's section: the transcript is that section's steps only; the bundle's shape is unchanged", () => {
    const b = build(twoSections(sectioned("steps-for-the-owner")));
    assert.deepEqual(b.issues, []);
    const video = b.bundle?.articles[0]?.video;
    assert.deepEqual(Object.keys(video ?? {}), ["status", "src", "captions", "poster", "transcript", "durationSeconds", "chapters"]);
    assert.deepEqual(video?.status === "ready" ? video.transcript : null, OWNER_STEPS);
    assert.match(b.summary, /videos ready 1 of 1 slots/);
  });

  it("names the member's section: its one step, numbered from 1", () => {
    const b = build(twoSections(sectioned("steps-for-a-team-member", ONE_CHAPTER)));
    assert.deepEqual(b.issues, []);
    const video = b.bundle?.articles[0]?.video;
    assert.deepEqual(video?.status === "ready" ? video.transcript : null, MEMBER_STEP);
  });

  it("no section: the whole article, counted straight on into its second section (HA-1350)", () => {
    const b = build(twoSections(READY));
    assert.deepEqual(b.issues, []);
    const video = b.bundle?.articles[0]?.video;
    const third = { t: "p", c: [{ t: "strong", c: [{ t: "text", v: "3. Find the company card" }] }] };
    assert.deepEqual(video?.status === "ready" ? video.transcript : null, [...OWNER_STEPS, third, MEMBER_STEP[1]]);
  });

  it("an unknown section id is refused, naming the sections that hold steps", () => {
    buildRefused(
      twoSections(sectioned("steps-for-nobody")),
      /the video's section "steps-for-nobody" is not a section of this article; a video's section is the id of a ## heading that holds steps: steps-for-the-owner, steps-for-a-team-member \(R-113\)/,
    );
  });

  it("a section that holds no steps is refused", () => {
    buildRefused(twoSections(sectioned("more-about-this")), /the video's section "more-about-this" holds no steps; .*steps-for-the-owner, steps-for-a-team-member \(R-113\)/);
  });

  it("a section id that isn't lowercase words joined by hyphens is refused by check:content and the build", () => {
    refused(twoSections(sectioned("Steps_For_The_Owner")), "video.section", /must be the id of a ## heading: lowercase words joined by hyphens/);
  });
});

// ─── R-203, R-208: a film of its own for a phone ─────────────────────────────────────────────────────────────────

describe("R-208: a video's film for a phone", () => {
  const computer = film();
  const upright = (o: FilmOpts = {}): Buffer => film({ width: 1080, height: 1350, perChunk: 3, ...o });
  const POSTER = webp(540, 675);
  const phone = (madeFrom = sha8(computer), src = "intro-phone.mp4", poster = "intro-phone.webp"): string =>
    READY.replace("  chapters:", `  phone:\n    src: ${src}\n    poster: ${poster}\n    madeFrom: "${madeFrom}"\n  chapters:`);
  const files = (over: Record<string, Buffer> = {}): Record<string, Buffer> => ({
    "intro.mp4": computer, "intro.vtt": VTT, "intro.webp": WEBP, "intro-phone.mp4": upright(), "intro-phone.webp": POSTER, ...over,
  });
  const without = (name: string): Record<string, Buffer> => Object.fromEntries(Object.entries(files()).filter(([k]) => k !== name));
  const WAYS_OUT = /make the phone film again.*tools\/phone-films.*or take the phone field out/s;

  it("the bundle names it with its measured size, after everything a video had before", () => {
    const b = build(repo(phone(), files()));
    assert.deepEqual(b.issues, []);
    const video = b.bundle?.articles[0]?.video;
    assert.deepEqual(video?.status === "ready" ? video.phone : null, {
      src: `/${APP}/video/${sha8(upright())}.mp4`, poster: `/${APP}/video/${sha8(POSTER)}.webp`, width: 1080, height: 1350,
    });
    const plain = build(repo(READY, files())).bundle?.articles[0]?.video;
    assert.equal("phone" in (plain ?? {}), false, "a guide without the field has none");
    const { phone: _, ...rest } = video as unknown as Record<string, unknown>;
    assert.deepEqual(rest, plain, "nothing else of the video changes");
  });

  it("a missing or wrong file is refused, as for the computer's film", () => {
    refused(repo(phone(), without("intro-phone.mp4")), "video.phone.src", /intro-phone\.mp4 does not exist/);
    refused(repo(phone(), without("intro-phone.webp")), "video.phone.poster", /intro-phone\.webp does not exist/);
    refused(repo(phone(), files({ "intro-phone.mp4": VTT })), "video.phone.src", /is not an MP4/);
    refused(repo(phone(), files({ "intro-phone.webp": VTT })), "video.phone.poster", /is not a WebP/);
    refused(repo(phone(), files({ "intro-phone.webp": WEBP })), "video.phone.poster", /size can't be read/);
    refused(repo(phone(), files({ "intro-phone.mp4": mp4() })), "video.phone.src", /tables/);
    const lost = upright();
    const count = lost.indexOf("stco", 0, "latin1") + 8;
    lost.writeUInt32BE(lost.readUInt32BE(count) - 1, count);
    refused(repo(phone(), files({ "intro-phone.mp4": lost })), "video.phone.src", /its tables place \d+ of \d+ samples/);
    refused(repo(phone(), files({ "intro-phone.mp4": Buffer.concat([upright(), Buffer.alloc(VIDEO_LIMITS.mp4)]) })), "video.phone.src", /may be at most 10000000 bytes/);
  });

  it("the field is whole: src, poster and madeFrom, under names that end -phone, beside a computer film", () => {
    for (const key of ["src", "poster", "madeFrom"]) refused(repo(phone().replace(new RegExp(`\n    ${key}: .*`), ""), files()), `video.phone.${key}`, /required/);
    refused(repo(phone(undefined, "intro.mp4"), files()), "video.phone.src", /ending -phone\.mp4/);
    refused(repo(phone(undefined, undefined, "intro.webp"), files()), "video.phone.poster", /ending -phone\.webp/);
    refused(repo(phone("a323"), files()), "video.phone.madeFrom", /first 8/);
    refused(repo(phone().replace("    madeFrom", "    width: 1080\n    madeFrom"), files()), "video.phone.width", /unknown key/);
    refused(repo(READY.replace("  chapters:", "  phone: intro-phone.mp4\n  chapters:"), files()), "video.phone", /\{ src, poster, madeFrom \}/);
    refused(repo(phone().replace("  src: intro.mp4\n", ""), files()), "video.src", /required/);
  });

  it("it stands upright, 4 to 5, and so does its poster", () => {
    refused(repo(phone(), files({ "intro-phone.mp4": film({ perChunk: 3 }) })), "video.phone.src", /1440 x 900.*4 to 5/);
    refused(repo(phone(), files({ "intro-phone.mp4": upright({ height: 1920 }) })), "video.phone.src", /1080 x 1920.*4 to 5/);
    refused(repo(phone(), files({ "intro-phone.webp": webp(540, 338) })), "video.phone.poster", /540 x 338.*4 to 5/);
    for (const form of ["VP8 ", "VP8L", "VP8X"] as const) assert.deepEqual(checked(repo(phone(), files({ "intro-phone.webp": webp(540, 675, form) }))), [], form);
  });

  it("it is the same film: one frame more or less, or another sound, is refused, and the sound may lie elsewhere in the file", () => {
    refused(repo(phone(), files({ "intro-phone.mp4": upright({ frames: 2503 }) })), "video.phone.src", /2503 pictures.*2502/);
    refused(repo(phone(), files({ "intro-phone.mp4": upright({ tick: 513 }) })), "video.phone.src", /2502 pictures in 83\.563 s.*2502 in 83\.4 s/);
    refused(repo(phone(), files({ "intro-phone.mp4": upright({ frames: 5004, tick: 256 }) })), "video.phone.src", /5004 pictures in 83\.4 s.*2502 in 83\.4 s/);
    refused(repo(phone(), files({ "intro-phone.mp4": upright({ sound: "the voice of this film, word for wort" }) })), "video.phone.src", /sound is not the computer film's/);
    refused(repo(phone(), files({ "intro-phone.mp4": upright({ sound: null }) })), "video.phone.src", /sound is not the computer film's/);
    const silent = film({ sound: null });
    assert.deepEqual(checked(repo(phone(sha8(silent)), files({ "intro.mp4": silent, "intro-phone.mp4": upright({ sound: null }) }))), [], "two silent films fit");
    assert.deepEqual(checked(repo(phone(), files({ "intro-phone.mp4": upright({ shortStart: true }) }))), [], "chunks of unequal length");
  });

  // ── HA-2409: the same film plays at the same times ─────────────────────────────────────────────────────────────
  const ALL = 83_400;
  const edit = (...rows: Edit[]): Buffer[] => [edts(elst(rows))];
  const heard = (phoneFilm: FilmOpts, computerFilm: FilmOpts = {}): [string, string][] => {
    const own = film(computerFilm);
    return checked(repo(phone(sha8(own)), files({ "intro.mp4": own, "intro-phone.mp4": upright(phoneFilm) })));
  };
  /** The one issue's list of differences. */
  const unlike = (phoneFilm: FilmOpts, computerFilm: FilmOpts = {}): string => {
    const issues = heard(phoneFilm, computerFilm);
    assert.equal(issues.length, 1, JSON.stringify(issues));
    assert.equal(issues[0]?.[0], "video.phone.src");
    return /doesn't play as \S+ does: (.*)\. The captions and chapters fit only the same film/.exec(issues[0]?.[1] ?? "")?.[1] ?? assert.fail(JSON.stringify(issues));
  };

  it("sound that starts a second late is refused, with what is wrong: the same pictures and the same sound (HA-2409)", () => {
    const late: FilmOpts = { soundEdit: edit([1000, -1], [ALL, 1024]) };
    refused(repo(phone(), files({ "intro-phone.mp4": upright(late) })), "video.phone.src", /intro-phone\.mp4 doesn't play as .*intro\.mp4 does: its sound starts at 1 s, the computer film's at 0 s/);
    assert.equal(unlike(late), "its sound starts at 1 s, the computer film's at 0 s");
  });

  it("every other way of playing at another time is refused too, each by name", () => {
    const cases: [FilmOpts, string][] = [
      [{ lasts: ALL + 1000 }, "it lasts 84.4 s, the computer's film 83.4 s"],
      [{ lasts: ALL + 5 }, "it lasts 83.405 s, the computer's film 83.4 s"],
      [{ soundEdit: edit([ALL, 1024 + 44_100]) }, "its sound leaves out its first 1.023 s, the computer film's 0.023 s"],
      [{ soundEdit: edit([ALL - 1000, 1024]) }, "its sound plays for 82.4 s, the computer film's for 83.4 s"],
      [{ soundTimes: (n) => [[n - 1, 1024], [1, 2048]] }, "its sound doesn't run at the computer film's pace"],
      [{ pictureEdit: edit([40, -1], [ALL, 1024]) }, "its picture starts at 0.04 s, the computer film's at 0 s"],
      [{ holds: [[2502, 2048]] }, "its picture starts at 0.067 s, the computer film's at 0 s"],
      [{ pictureEdit: edit([ALL, 1024 + 1536]) }, "its picture leaves out its first 0.1 s, the computer film's 0 s"],
      [{ pictureEdit: edit([ALL - 2000, 1024]) }, "its picture plays for 81.4 s, the computer film's for 83.4 s"],
      [{ pictureTimes: [[1251, 256], [1251, 768]] }, "its picture doesn't run at the computer film's pace"],
      // A version 1 ctts holds a piece back by less than nothing: the second picture is seen first.
      [{ holdsVersion: 1, holds: [[1, 1024], [1, -256], [2500, 1024]] }, "its picture leaves out its first 0.05 s, the computer film's 0 s"],
      [{ soundEdit: [edts(elst([[1000, -1], [ALL, 1024]], 1))] }, "its sound starts at 1 s, the computer film's at 0 s"],
      // No edit list at all: the sound runs as long as its own pieces do, and nothing of it is left out.
      [{ soundEdit: [] }, "its sound leaves out its first 0 s, the computer film's 0.023 s; its sound plays for 0.139 s, the computer film's for 83.4 s"],
    ];
    for (const [o, words] of cases) assert.equal(unlike(o), words);
  });

  it("what plays alike passes, however it is written down", () => {
    const plain: FilmOpts = { pictureEdit: [], soundEdit: [], holds: [] };
    const cases: [string, FilmOpts, FilmOpts?][] = [
      ["held back half as far, and left out half as much", { holds: [[2502, 512]], pictureEdit: edit([ALL, 512]) }],
      ["no edit list and no ctts, in both", plain, plain],
      ["version 1 edit lists", { pictureEdit: [edts(elst([[ALL, 1024]], 1))], soundEdit: [edts(elst([[ALL, 1024]], 1))] }],
      ["a thousandth of a second apart", { lasts: ALL + 1 }],
      ["one row of lengths written as two", { pictureTimes: [[100, 512], [2402, 512]] }],
    ];
    for (const [name, o, computerFilm] of cases) assert.deepEqual(heard(o, computerFilm), [], name);
  });

  it("a silent computer film beside a phone film with sound is refused for the sound, and nothing else is made of it", () => {
    const issues = heard({}, { sound: null });
    assert.equal(issues.length, 1, JSON.stringify(issues));
    assert.match(issues[0]?.[1] ?? "", /its sound is not the computer film's/);
  });

  it("a film laid out in a way the build doesn't understand is its own refusal, never the same film", () => {
    // Version 2, a clock of 1,000 a second, 83,400 long: readMp4 takes it for a short one, the comparison doesn't.
    const mvhd2 = box("mvhd", Buffer.from([2, 0, 0, 0]), Buffer.alloc(8), Buffer.from([0, 0, 0x03, 0xe8, 0, 1, 0x45, 0xc8]), Buffer.alloc(80));
    const cases: [FilmOpts, RegExp][] = [
      [{ extra: [box("mvex")] }, /cut in fragments \(an mvex box\)/],
      [{ mvhd: mvhd2 }, /an mvhd box whose running time can't be read/],
      [{ soundEdit: [edts(elst([[ALL, 1024]], 2))] }, /an edit list of version 2/],
      [{ soundEdit: edit([ALL / 2, 1024], [ALL / 2, 90_000]) }, /goes on after the part that plays/],
      [{ soundEdit: edit([ALL, 1024], [1000, -1]) }, /goes on after the part that plays/],
      [{ soundEdit: edit([ALL, 1024, 0x20000]) }, /another speed/],
      [{ soundEdit: edit([ALL, -2]) }, /no start or no length/],
      [{ soundEdit: edit([0, 1024]) }, /no start or no length/],
      [{ soundEdit: edit([1000, -1]) }, /nothing plays/],
      [{ soundEdit: edit() }, /nothing plays/],
      [{ soundEdit: [edts(elst([[ALL, 1024]], 0, 2))] }, /an? elst box shorter than its 2 rows/],
      [{ soundEdit: [...edit([ALL, 1024]), ...edit([ALL, 1024])] }, /not one in one edts box/],
      [{ soundEdit: [edts(elst([[ALL, 1024]]), elst([[ALL, 1024]]))] }, /not one in one edts box/],
      [{ pictureEdit: [edts()] }, /not one in one edts box/],
      [{ soundEdit: [...edit([ALL, 1024]), edts()] }, /not one in one edts box/],
      [{ twoPictures: true }, /two video tracks/],
      [{ soundTimes: (n) => [[n - 1, 1024]] }, /its stts box counts \d+ of \d+ pieces/],
      [{ holds: [[2501, 1024]] }, /its ctts box counts 2501 of 2502 pieces/],
      [{ holdsVersion: 2 }, /a ctts box of version 2/],
      [{ soundMdhdVersion: 1 }, /an mdhd box of the long form/],
      [{ soundScale: 0 }, /an mdhd timescale of 0/],
    ];
    for (const [o, words] of cases) {
      const issues = heard(o);
      assert.equal(issues.length, 1, `${String(words)}: ${JSON.stringify(issues)}`);
      assert.match(issues[0]?.[1] ?? "", /has tables that can't be read or aren't understood: /);
      assert.match(issues[0]?.[1] ?? "", words);
    }
    // Both films written the same odd way: still not "the same".
    const odd: FilmOpts = { soundEdit: edit([ALL, 1024, 0x20000]) };
    const both = heard(odd, odd);
    assert.equal(both.length, 2, JSON.stringify(both));
    assert.match(both[1]?.[1] ?? "", /intro\.mp4 has tables that can't be read or aren't understood: an edit at another speed.*can't be compared with it/);
  });

  it("a computer film taken again refuses the old phone film, and the refusal names both ways out", () => {
    const again = film({ sound: "the voice of another take, word by word" });
    const dir = repo(phone(), files({ "intro.mp4": again }));
    refused(dir, "video.phone.madeFrom", new RegExp(`${sha8(computer)}.*${sha8(again)}`, "s"));
    refused(dir, "video.phone.madeFrom", WAYS_OUT);
    assert.equal(checked(dir).length, 1, "the one cause is named, not what follows from it");
  });
});
