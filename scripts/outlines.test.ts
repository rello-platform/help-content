/**
 * Prompt 365: a box outline is drawn clear of what it marks (src/build/outlines.ts), and a picture listed only at a
 * guide's top is refused (scripts/load-content.ts).
 */
import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { numbersInWords, usedShotIds } from "../src/build/markdown.js";
import { GUIDE_PICTURE_WIDTH, OUTLINE_CLEARANCE, OUTLINE_SLIT, OUTLINE_SQUEEZED_SIDES, outlinesClearOf } from "../src/build/outlines.js";
import { validateMarkers } from "../src/schema.js";
import type { HelpBlock, HelpBundle, HelpMarker } from "../src/types.js";
import { buildApp, readGit } from "./build.js";
import { listApps, loadApp, splitFrontMatter, todayUtc } from "./load-content.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PICTURE = { w: 2880, h: 1800 };
/** Fractions of the picture → pixels in the guide, where the outline's border is drawn. */
const GUIDE_W = GUIDE_PICTURE_WIDTH;
const guideH = (p: { w: number; h: number }) => (GUIDE_W * p.h) / p.w;

type Edges = { l: number; t: number; r: number; b: number };
function edges(m: HelpMarker | undefined, p = PICTURE): Edges {
  assert.ok(m && m.kind === "box" && m.w !== undefined && m.h !== undefined, `expected a box, got ${JSON.stringify(m)}`);
  return { l: m.x * GUIDE_W, t: m.y * guideH(p), r: (m.x + m.w) * GUIDE_W, b: (m.y + m.h) * guideH(p) };
}
/** Within a hundredth of a guide pixel. */
const near = (a: number, b: number, what: string) => assert.ok(Math.abs(a - b) < 0.02, `${what}: ${a} is not ${b}`);
const apart = (a: Edges, b: Edges) => Math.max(b.l - a.r, a.l - b.r, b.t - a.b, a.t - b.b);

describe("an outline is drawn clear of what it marks", () => {
  it("moves each side out by the clearance, in guide pixels, whatever the picture's shape", () => {
    const box: HelpMarker = { kind: "box", x: 0.3, y: 0.4, w: 0.2, h: 0.1 };
    for (const p of [PICTURE, { w: 2880, h: 5440 }]) {
      const was = edges(box, p);
      const now = edges(outlinesClearOf([box], p)[0], p);
      near(was.l - now.l, OUTLINE_CLEARANCE, "left");
      near(was.t - now.t, OUTLINE_CLEARANCE, "top");
      near(now.r - was.r, OUTLINE_CLEARANCE, "right");
      near(now.b - was.b, OUTLINE_CLEARANCE, "bottom");
    }
  });

  it("stays inside the picture at every edge", () => {
    const out = outlinesClearOf([{ kind: "box", x: 0, y: 0, w: 1, h: 1 }, { kind: "box", x: 0.001, y: 0.95, w: 0.2, h: 0.05 }], PICTURE);
    assert.deepEqual(out[0], { kind: "box", x: 0, y: 0, w: 1, h: 1 });
    assert.equal(out[1]?.x, 0);
    near((out[1]?.y ?? 0) + (out[1]?.h ?? 0), 1, "bottom edge");
    assert.equal(validateMarkers(out, "f", "m").ok, true);
  });

  it("shares the space when two would touch, sideways, stacked, and corner to corner", () => {
    const gap = (OUTLINE_CLEARANCE * 1.2) / GUIDE_W; // less than two clearances
    const gapDown = (OUTLINE_CLEARANCE * 1.2) / guideH(PICTURE);
    const a: HelpMarker = { kind: "box", x: 0.3, y: 0.3, w: 0.1, h: 0.1 };
    for (const [b, left] of [
      [{ kind: "box", x: 0.4 + gap, y: 0.3, w: 0.1, h: 0.1 }, OUTLINE_CLEARANCE],
      [{ kind: "box", x: 0.3, y: 0.4 + gapDown, w: 0.1, h: 0.1 }, OUTLINE_SQUEEZED_SIDES],
      [{ kind: "box", x: 0.4 + gap, y: 0.4 + gapDown / 2, w: 0.1, h: 0.1 }, OUTLINE_CLEARANCE], // apart sideways first
    ] satisfies [HelpMarker, number][]) {
      for (const pair of [[a, b], [b, a]]) {
        const out = outlinesClearOf(pair, PICTURE);
        near(apart(edges(out[0]), edges(out[1])), OUTLINE_SLIT, "the slit left between them");
        // Only the sides that face each other give way: the far ones keep the whole clearance, or more beside a squeezed top.
        const first = out[pair.indexOf(a)];
        near(edges(a).l - edges(first).l, left, "far left");
        near(edges(a).t - edges(first).t, OUTLINE_CLEARANCE, "far top");
      }
    }
  });

  it("leaves the facing sides alone when there is no space to share, and one inside another keeps its own", () => {
    const a: HelpMarker = { kind: "box", x: 0.3, y: 0.3, w: 0.1, h: 0.1 };
    const beside: HelpMarker = { kind: "box", x: 0.4 + 1 / GUIDE_W, y: 0.3, w: 0.1, h: 0.1 };
    const tight = outlinesClearOf([a, beside], PICTURE);
    near(edges(tight[0]).r, edges(a).r, "facing side of the first");
    near(edges(tight[1]).l, edges(beside).l, "facing side of the second");
    const inner: HelpMarker = { kind: "box", x: 0.35, y: 0.35, w: 0.02, h: 0.02 };
    const nested = outlinesClearOf([a, inner], PICTURE);
    near(edges(a).l - edges(nested[0]).l, OUTLINE_CLEARANCE, "outer");
    near(edges(inner).l - edges(nested[1]).l, OUTLINE_CLEARANCE, "inner");
  });

  it("leaves a circle, a number and the list it was given as they were", () => {
    const given: HelpMarker[] = [{ n: 1, kind: "circle", x: 0.5, y: 0.25 }, { n: 2, kind: "box", x: 0.1, y: 0.1, w: 0.3, h: 0.2 }];
    const copy = structuredClone(given);
    const out = outlinesClearOf(given, PICTURE);
    assert.deepEqual(given, copy, "the manifest's own list is not changed");
    assert.deepEqual(out[0], given[0]);
    assert.equal(out[1]?.n, 2);
  });

  it("holds for 3,000 random pictures: inside, never smaller, and no two that were apart come to touch", () => {
    let seed = 365;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    let shared = 0;
    for (let k = 0; k < 3000; k++) {
      const p = { w: 2880, h: 1800 + Math.floor(rnd() * 3600) };
      const marks: HelpMarker[] = Array.from({ length: 1 + Math.floor(rnd() * 5) }, () => {
        const x = Math.round(rnd() * 9000) / 10000;
        const y = Math.round(rnd() * 9000) / 10000;
        return { kind: "box", x, y, w: Math.max(0.0001, Math.round(rnd() * Math.min(0.3, 1 - x) * 10000) / 10000), h: Math.max(0.0001, Math.round(rnd() * Math.min(0.2, 1 - y) * 10000) / 10000) };
      });
      const out = outlinesClearOf(marks, p);
      const ok = validateMarkers(out, "f", "m");
      assert.ok(ok.ok, `${JSON.stringify(marks)} → ${JSON.stringify(ok)}`);
      marks.forEach((m, i) => {
        const was = edges(m, p);
        const now = edges(out[i], p);
        assert.ok(now.l <= was.l + 0.02 && now.t <= was.t + 0.02 && now.r >= was.r - 0.02 && now.b >= was.b - 0.02, `outline ${i} shrank: ${JSON.stringify(marks)}`);
        marks.slice(i + 1).forEach((o, j) => {
          const before = apart(was, edges(o, p));
          if (before < 0.05) return; // they overlapped or touched already
          if (before < 2 * OUTLINE_CLEARANCE) shared++;
          const left = apart(now, edges(out[i + 1 + j], p));
          assert.ok(left >= Math.min(before, OUTLINE_SLIT) - 0.05, `${before} apart became ${left}: ${JSON.stringify(marks)}`);
        });
      });
    }
    assert.ok(shared > 100, `only ${shared} pairs were close enough to share: the test would prove nothing`);
  });
});

/** Every picture id a compiled body draws: a step's picture and a figure's, wherever they sit. */
function drawnIn(v: unknown, out = new Set<string>()): Set<string> {
  if (Array.isArray(v)) for (const x of v) drawnIn(x, out);
  else if (v !== null && typeof v === "object") {
    const o = v as Record<string, unknown>;
    if (typeof o.shotId === "string") out.add(o.shotId);
    if (o.t === "figure" && typeof o.imageId === "string") out.add(o.imageId);
    for (const x of Object.values(o)) drawnIn(x, out);
  }
  return out;
}

describe("two marks that share an edge (HA-1382)", () => {
  const box = (x: number, y: number, w: number, h: number): HelpMarker => ({ kind: "box", x, y, w, h });
  // 0.2 + 0.1 is a hair over 0.3; the last pair overlaps by what the manifest's four places can put in.
  for (const [what, a, b] of [
    ["side by side", box(0.2, 0.3, 0.1, 0.1), box(0.3, 0.3, 0.1, 0.1)],
    ["one above the other", box(0.3, 0.2, 0.1, 0.1), box(0.3, 0.3, 0.1, 0.1)],
    ["as rounded in the manifest", box(0.2, 0.3, 0.1001, 0.1), box(0.3, 0.3, 0.1, 0.1)],
  ] as const) {
    it(`don't overlap: ${what}`, () => {
      const [p, q] = outlinesClearOf([a, b], PICTURE);
      assert.ok(apart(edges(p), edges(q)) > -0.1, `they overlap by ${-apart(edges(p), edges(q))} px`);
    });
  }

  it("control: two that do overlap each keep the clearance", () => {
    const a = box(0.2, 0.3, 0.11, 0.1);
    const now = edges(outlinesClearOf([a, box(0.3, 0.3, 0.1, 0.1)], PICTURE)[0]);
    near(now.r - edges(a).r, OUTLINE_CLEARANCE, "right");
  });
});

describe("an outline squeezed above or below has more room at its sides (HA-1770)", () => {
  const field = (y: number, x = 0.3396, w = 0.3208): HelpMarker => ({ kind: "box", x, y, w, h: 0.0644 });
  const room = (given: HelpMarker, drawn: HelpMarker | undefined) => [edges(given).l - edges(drawn).l, edges(drawn).r - edges(given).r] as const;

  it("stacked fields: a label's first letter is not under the round corner", () => {
    // The Category field of rallyroo.trusted-pros.add as measured, and where its C begins and is highest, in guide pixels.
    const fields = [field(0.2789), field(0.3611), field(0.4433)];
    const drawn = outlinesClearOf(fields, PICTURE);
    fields.forEach((f, i) => room(f, drawn[i]).forEach((r) => near(r, OUTLINE_SQUEEZED_SIDES, `field ${i}`)));
    const was = edges(fields[1]);
    const now = edges(drawn[1]);
    const letter = { x: was.l + 0.5, y: was.t + 2 };
    const corner = { x: now.l + 8, y: now.t + 8 }; // the guide's 8 px radius; the border is its outer 3 px
    assert.ok(Math.hypot(corner.x - letter.x, corner.y - letter.y) < 8 - 3, "the letter is under the corner");
  });

  it("a box with its whole room above and below keeps the plain clearance at its sides", () => {
    for (const marks of [[field(0.3)], [field(0.3), field(0.6)]]) {
      outlinesClearOf(marks, PICTURE).forEach((d, i) => room(marks[i] as HelpMarker, d).forEach((r) => near(r, OUTLINE_CLEARANCE, "side")));
    }
  });

  it("shares the wider sides too when another mark is beside it", () => {
    const beside: HelpMarker = { kind: "box", x: 0.3 + 8 / GUIDE_W, y: 0.3, w: 0.1, h: 0.05 }; // 8 px: room for two plain clearances
    const marks = [field(0.3, 0.1, 0.2), field(0.3 + 0.0644 + 4 / guideH(PICTURE), 0.1, 0.2), beside];
    const d = outlinesClearOf(marks, PICTURE).map((m) => edges(m));
    assert.ok(apart(d[0] as Edges, d[2] as Edges) >= OUTLINE_SLIT - 0.02, "the slit is gone");
  });
});

describe("every guide in both apps", () => {
  const bundles = new Map<string, HelpBundle>();
  before(() => {
    const git = readGit(ROOT);
    for (const app of listApps(ROOT)) {
      const b = buildApp(ROOT, app, { today: todayUtc(), git });
      assert.deepEqual(b.issues, []);
      assert.ok(b.bundle);
      bundles.set(app, b.bundle);
    }
  });

  it("carries the clear outline for every measured box, and the manifest keeps the measured place", () => {
    let boxes = 0;
    for (const [app, bundle] of bundles) {
      const manifest = JSON.parse(readFileSync(join(ROOT, `images/${app}/manifest.json`), "utf8")) as { shots: Record<string, { markers: HelpMarker[] }> };
      for (const image of Object.values(bundle.images)) {
        const measured = manifest.shots[image.id]?.markers;
        if (!image.desktop || !measured) continue;
        assert.deepEqual(image.markers, outlinesClearOf(measured, image.desktop), image.id);
        measured.forEach((m, i) => {
          if (m.kind !== "box" || (m.w ?? 0) > 0.98) return;
          boxes++;
          // Wider or taller: one between two that touch it (three columns of a table) has room only above and below.
          const drawn = image.markers[i];
          assert.ok((drawn?.w ?? 0) > (m.w ?? 0) || (drawn?.h ?? 0) > (m.h ?? 0), `${image.id} outline ${i} is where it was measured`);
        });
      }
    }
    assert.ok(boxes > 100, `only ${boxes} boxes looked at`);
  });

  it("puts no number on any mark: no guide's words use one", () => {
    const images = [...bundles.values()].flatMap((b) => Object.values(b.images));
    assert.ok(images.length > 100, `only ${images.length} pictures looked at`);
    assert.deepEqual(images.filter((i) => i.markers.some((m) => m.n !== undefined)).map((i) => i.id), []);
  });

  it("draws exactly the pictures its body is read to use (the check reads what the compiler draws)", () => {
    let n = 0;
    for (const [app, bundle] of bundles) {
      for (const a of bundle.articles) {
        const split = splitFrontMatter(readFileSync(join(ROOT, `articles/${app}/${a.slug}.md`), "utf8"));
        assert.ok(split);
        assert.deepEqual([...usedShotIds(split.body)].sort(), [...drawnIn(a.body satisfies HelpBlock[])].sort(), a.slug);
        n += usedShotIds(split.body).size;
      }
    }
    assert.ok(n > 100, `only ${n} pictures drawn`);
  });
});

describe("where a picture was covered (images/<app>/covers.json, prompt 401)", () => {
  const dir = mkdtempSync(join(tmpdir(), "help-content-covers-"));
  after(() => rmSync(dir, { recursive: true, force: true }));

  it("is the picture tool's own: the bundle is the same with it and without it", () => {
    for (const d of ["apps", "topics", "glossary", "synonyms", "articles", "images"]) cpSync(join(ROOT, d), join(dir, d), { recursive: true });
    symlinkSync(join(ROOT, "videos"), join(dir, "videos"));
    const file = join(dir, "images/rello/covers.json");
    const build = () => {
      const b = buildApp(dir, "rello", { today: todayUtc(), git: { ...readGit(ROOT), updatedAt: () => null } });
      assert.deepEqual(b.issues, []);
      assert.ok(b.bundleJson);
      return b.bundleJson;
    };
    rmSync(file, { force: true });
    const without = build();
    writeFileSync(file, '{\n  "rallyroo.login.email.desktop.00000000.webp": {"color":"#abcdef","boxes":[[1,2,3,4]]}\n}\n');
    assert.equal(build(), without);
  });
});

describe("a picture listed only at a guide's top", () => {
  let dir = "";
  before(() => {
    dir = mkdtempSync(join(tmpdir(), "help-content-undrawn-"));
    for (const d of ["apps", "topics", "glossary", "synonyms", "articles"]) cpSync(join(ROOT, d), join(dir, d), { recursive: true });
    for (const d of ["images", "videos"]) symlinkSync(join(ROOT, d), join(dir, d)); // read only: large, and never written here
  });
  after(() => rmSync(dir, { recursive: true, force: true }));
  const FILE = "articles/pathfinder-pro/my-lender-wont-turn-on.md";
  const withListed = (line: string) => {
    const text = readFileSync(join(ROOT, FILE), "utf8");
    assert.match(text, /\nshots:\n/);
    writeFileSync(join(dir, FILE), text.replace("\nshots:\n", `\nshots:\n${line}`));
    return loadApp(dir, "pathfinder-pro", todayUtc()).issues;
  };

  it("is refused, naming the file, its line and the picture", () => {
    const issues = withListed("  - id: pfp.cyr.style-logo\n");
    assert.equal(issues.length, 1, JSON.stringify(issues));
    assert.equal(issues[0]?.file, FILE);
    assert.equal(issues[0]?.path, "shots[0].id");
    const line = readFileSync(join(dir, FILE), "utf8").split("\n").findIndex((l) => l.includes("pfp.cyr.style-logo")) + 1;
    assert.equal(issues[0]?.line, line);
    assert.match(issues[0]?.message ?? "", /"pfp\.cyr\.style-logo".*never shown/);
  });

  it("is refused as a stand-in too, and refuses the build", () => {
    const issues = withListed("  - id: pfp.not-taken-yet\n    standIn: true\n");
    assert.deepEqual(issues.map((i) => i.path), ["shots[0].id"]);
    const b = buildApp(dir, "pathfinder-pro", { today: todayUtc(), git: { ...readGit(ROOT), updatedAt: () => null } });
    assert.equal(b.bundle, null);
    assert.deepEqual(b.issues.map((i) => i.file), [FILE]);
  });

  it("is accepted once a figure or a step shows it, in a callout too; words in a comment don't count", () => {
    assert.deepEqual([...usedShotIds('::figure{image="a.b.c"}\n\n:::callout{kind="tip"}\nHi.\n\n::figure{image="d.e.f" caption="x"}\n:::\n\n### Q\n\n::figure{image="g.h.i"}\n')].sort(), ["a.b.c", "d.e.f", "g.h.i"]);
    assert.deepEqual([...usedShotIds('<!-- ::figure{image="a.b.c"} -->\n\nThe words a.b.c and {{plan:rates}}.\n\n`::figure{image="a.b.c"}`\n')], []);
    withListed("");
    assert.deepEqual(loadApp(dir, "pathfinder-pro", todayUtc()).issues, []);
  });
});

describe("a mark carries a number only when the guide's words use it", () => {
  const SHOT = "pfp.test.numbered"; // no real guide shows it
  const FILE = "articles/pathfinder-pro/my-lender-wont-turn-on.md";
  let dir = "";
  before(() => {
    dir = mkdtempSync(join(tmpdir(), "help-content-numbers-"));
    for (const d of ["apps", "topics", "glossary", "synonyms", "articles"]) cpSync(join(ROOT, d), join(dir, d), { recursive: true });
    symlinkSync(join(ROOT, "videos"), join(dir, "videos"));
    mkdirSync(join(dir, "images/pathfinder-pro"), { recursive: true });
  });
  after(() => rmSync(dir, { recursive: true, force: true }));
  /** One guide showing one picture; its marks from the manifest or, with `own`, from the guide itself. */
  const issues = (words: string, marks: string, own = "") => {
    writeFileSync(join(dir, "images/pathfinder-pro/manifest.json"), marks);
    const text = readFileSync(join(ROOT, FILE), "utf8");
    writeFileSync(join(dir, FILE), `${text.replace("\nshots:\n", `\nshots:\n  - id: ${SHOT}\n${own}`)}\n${words}\n\n::figure{image="${SHOT}"}\n`);
    return loadApp(dir, "pathfinder-pro", todayUtc()).issues;
  };
  const manifest = (...markers: HelpMarker[]) => JSON.stringify({ shots: { [SHOT]: { markers } } });
  const box = (n?: number): HelpMarker => ({ ...(n === undefined ? {} : { n }), kind: "box", x: 0.1, y: 0.1, w: 0.2, h: 0.1 });

  it("is refused when they don't, naming the file, its line, the picture and the number", () => {
    const found = issues("Press Save.", manifest(box(1)));
    assert.equal(found.length, 1, JSON.stringify(found));
    assert.equal(found[0]?.file, FILE);
    assert.equal(found[0]?.path, "shots[0].id");
    assert.equal(found[0]?.line, readFileSync(join(dir, FILE), "utf8").split("\n").findIndex((l) => l.includes(SHOT)) + 1);
    assert.match(found[0]?.message ?? "", /"pfp\.test\.numbered".*number 1.*don't use/);
  });

  it("is refused for the one number the words leave out", () => {
    const found = issues("Press number 1.", manifest(box(1), box(2)));
    assert.equal(found.length, 1, JSON.stringify(found));
    assert.match(found[0]?.message ?? "", /number 2/);
  });

  it("is refused when the guide itself numbers the mark", () => {
    const own = "    markers:\n      - { n: 1, kind: box, x: 0.1, y: 0.1, w: 0.2, h: 0.1 }\n";
    assert.equal(issues("Press Save.", manifest(box()), own).length, 1);
    assert.deepEqual(issues("Press number 1.", manifest(box()), own), []);
  });

  it("is accepted when they do, and a mark with no number always is", () => {
    assert.deepEqual(issues("Press number 1, then number 2.", manifest(box(1), box(2))), []);
    assert.deepEqual(issues("Press Save.", manifest(box(), box())), []);
  });

  it("says so when the list of pictures can't be read, rather than passing it", () => {
    assert.match(issues("Press Save.", "{ not json")[0]?.message ?? "", /can't be read/);
  });

  it("reads a number whose digit alone is bold, linked or code (HA-1380), and joins no two blocks", () => {
    const read = (md: string) => [...numbersInWords(md)].sort();
    assert.deepEqual(read("See number **1** in the picture.\n"), [1]);
    assert.deepEqual(read("See numbers 1 and **2**.\n"), [1, 2]);
    assert.deepEqual(read(":::step{title=\"Look\"}\n- Press _number_ `3`.\n- See [number](/x) 4.\n:::\n"), [3, 4]);
    assert.deepEqual(read("| Part | Is |\n|---|---|\n| Save | number **5** |\n"), [5]);
    assert.deepEqual(read("It has a number\n\n1 of them.\n\n| number | 2 |\n|---|---|\n| number | 3 |\n"), []);
    assert.deepEqual(issues("See number **1** in the picture.", manifest(box(1))), []);
  });

  it("takes no part of a phone number for a picture's number (HA-1383)", () => {
    const read = (md: string) => [...numbersInWords(md)].sort();
    for (const phone of ["1 800 555 0100", "1 (800) 555-0100", "1.800.555.0100", "**1** 800 555 0100", "1 8005550100"]) assert.deepEqual(read(`Phone number ${phone}.\n`), [], phone);
    assert.deepEqual(read("Press number 1. 100 people did.\n\nSee number 2 (3 plans), then number 4 2 times.\n"), [1, 2, 4]);
  });

  it("reads the words a person sees: not an address, a phone number, a comment or a longer number", () => {
    assert.deepEqual([...numbersInWords('Press number 1.\n\n:::step{title="Then Number 2"}\nSee numbers 3, 4 and 5.\n:::\n\n::figure{image="a.b.c" caption="It is number 6."}\n')].sort(), [1, 2, 3, 4, 5, 6]);
    assert.deepEqual([...numbersInWords('Call phone number 1-800-555-0100. Number 123. <!-- number 1 --> There are 2 plans.\n\n::figure{image="a.number 1.c"}\n')], []);
  });
});
