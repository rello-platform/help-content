/**
 * The screenshot runner against the fixture app (P-9, platform spec §4.6 and §6 row P-9). Needs Chromium:
 * `npm run test:shoot` installs Playwright's headless shell first (a no-op when it is there). Not part of `npm test`,
 * which runs where no browser is installed (publish.yml).
 *
 * Every fixture server and temp folder is made in before()/beforeEach(), never in a describe callback: a describe that
 * throws drops its tests and the run still exits 0 on Node 22 (DISCOVERED-HELP-CONTENT-DESCRIBE-THROW-DROPS-TESTS-EXIT-0).
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, afterEach, beforeEach, describe, test } from "node:test";
import { runShoot, validateShotList, type ShootOptions, type ShootRun } from "../scripts/shoot-core.js";
import { GUIDE_PICTURE_WIDTH, OUTLINE_CLEARANCE, outlinesClearOf } from "../src/build/outlines.js";
import type { HelpMarker, HelpShot, HelpShotList } from "../src/types.js";
import { FIXTURE_BRANCH, FIXTURE_PERSONA, startFixture, type Fixture } from "./fixture-app/server.js";

const APP = "fixture";
const SHOT = "fixture.menu.open";
const USES = { [SHOT]: ["read-the-rates", "open-the-menu"] };

let fixture: Fixture;
let root: string;
const roots: string[] = [];

function shot(over: Partial<HelpShot> = {}): HelpShot {
  return {
    id: SHOT,
    persona: "officer",
    path: "/",
    steps: [{ click: "[data-help='account-menu-button']" }, { waitFor: "[role='menu']" }],
    alt: "The fixture page with its account menu open.",
    markers: [
      { n: 1, kind: "circle", target: "[data-help='account-menu-button']" },
      { n: 2, kind: "box", target: "[data-help='moving-button']" },
    ],
    // Only the rate is named: the date and time are masked because the runner covers every [data-help-mask] (R-27).
    mask: ["[data-help-mask='rate']"],
    widths: ["desktop", "phone"],
    ...over,
  };
}

function list(over: Partial<HelpShotList> = {}, shots: HelpShot[] = [shot()]): HelpShotList {
  return {
    app: APP,
    baseUrl: "http://127.0.0.1",
    port: fixture.port,
    modeProbePath: "/api/dev/help-shoot-mode",
    signInPath: null,
    // Small screens keep the run fast and make the 96 px rate a large share of the picture.
    widths: { desktop: { width: 480, height: 300 }, phone: { width: 390, height: 300 } },
    personas: { officer: FIXTURE_PERSONA },
    shots,
    ...over,
  };
}

async function shoot(over: Partial<ShootOptions> = {}): Promise<ShootRun & { lines: string[] }> {
  const lines: string[] = [];
  const run = await runShoot({ root, list: list(), articleUses: USES, now: () => new Date("2026-12-10T06:00:00Z"), log: (l) => lines.push(l), ...over });
  return { ...run, lines };
}

const dir = () => join(root, "images", APP);
const manifestText = () => readFileSync(join(dir(), "manifest.json"), "utf8");
const manifest = () => JSON.parse(manifestText()) as { shots: Record<string, { alt: string; shotAt: string; markers: { n?: number; kind: string; x: number; y: number; w?: number; h?: number }[]; desktop: { file: string; w: number; h: number }; phone?: { file: string; w: number; h: number } }> };
const pictures = () => readdirSync(dir()).filter((f) => f.endsWith(".webp")).sort();

beforeEach(async () => {
  fixture = await startFixture();
  root = mkdtempSync(join(tmpdir(), "help-shoot-"));
  roots.push(root);
  mkdirSync(dir(), { recursive: true });
  writeFileSync(join(dir(), "README.md"), "# images/\n");
});
afterEach(async () => {
  await fixture.close();
});
after(() => {
  for (const r of roots) rmSync(r, { recursive: true, force: true });
});

describe("the mode line and its refusals", () => {
  test("a base that is not localhost or 127.0.0.1 is refused before any request", async () => {
    for (const baseUrl of ["http://example.com", "http://10.0.0.5", "http://localhost.example.com", "http://user@localhost", "http://localhost:3006", "http://localhost/app", "ftp://localhost"]) {
      let calls = 0;
      const counting: typeof fetch = async (...a) => {
        calls += 1;
        return fetch(...a);
      };
      const run = await shoot({ list: list({ baseUrl }), fetch: counting });
      assert.equal(run.code, 1, baseUrl);
      assert.match(run.refused ?? "", /base/i, baseUrl);
      assert.equal(calls, 0, `${baseUrl}: no request before the base is checked`);
      assert.match(run.lines[0] ?? "", /^SHOOT REFUSED app=fixture /, baseUrl);
      assert.equal(run.modeLine, null);
    }
    assert.equal(fixture.probes, 0);
    assert.equal(existsSync(join(dir(), "manifest.json")), false);
  });

  test("a mode probe that answers 404 is refused", async () => {
    fixture.state.probe = "404";
    const run = await shoot();
    assert.equal(run.code, 1);
    assert.match(run.refused ?? "", /404/);
    assert.match(run.lines[0] ?? "", /^SHOOT REFUSED /);
    assert.equal(fixture.probes, 1);
    assert.deepEqual(pictures(), []);
  });

  test("a mode probe that is missing (nothing listening) is refused", async () => {
    const port = fixture.port;
    await fixture.close();
    fixture = await startFixture();
    const run = await shoot({ list: list({ port: port === fixture.port ? port + 1 : port }) });
    assert.equal(run.code, 1);
    assert.match(run.refused ?? "", /mode probe/i);
    assert.deepEqual(pictures(), []);
  });

  test("a 200 that does not report the demo branch, or a redirect, is refused", async () => {
    for (const probe of ["not-demo", "redirect"] as const) {
      fixture.state.probe = probe;
      const run = await shoot();
      assert.equal(run.code, 1, probe);
      assert.match(run.refused ?? "", /demo branch|redirect|3\d\d/i, probe);
    }
    assert.deepEqual(pictures(), []);
  });

  test("an app that reports the demo branch but runs with nodeEnv production is refused (the auditor's own guard check)", async () => {
    fixture.state.probe = "production";
    const run = await shoot({ dbBranch: FIXTURE_BRANCH });
    assert.equal(run.code, 1, run.lines.join("\n"));
    assert.match(run.refused ?? "", /nodeEnv development/);
    assert.equal(run.lines.length, 1);
    assert.match(run.lines[0] ?? "", /^SHOOT REFUSED /);
    assert.equal(run.modeLine, null);
    assert.equal(fixture.probes, 1);
    assert.deepEqual(pictures(), []);
  });

  test("--db-branch that is not the branch the app runs on is refused", async () => {
    const run = await shoot({ dbBranch: "br-some-other-branch" });
    assert.equal(run.code, 1);
    assert.match(run.refused ?? "", /br-some-other-branch/);
    assert.deepEqual(pictures(), []);
  });

  test("the mode line is the first line of a run", async () => {
    const run = await shoot({ dbBranch: FIXTURE_BRANCH, branchExpires: "2026-12-17T06:00:00Z" });
    assert.equal(run.code, 0, run.lines.join("\n"));
    const line = `SHOOT app=fixture base=http://127.0.0.1:${fixture.port} db=${FIXTURE_BRANCH} branch-expires=2026-12-17T06:00:00Z mode=demo-branch`;
    assert.equal(run.lines[0], line);
    assert.equal(run.modeLine, line);
  });
});

describe("pictures, markers and the manifest", () => {
  test("a first run writes both widths as WebP at 2× and 3×, named <shotId>.<width>.<sha8>.webp, and lists them as new", async () => {
    const run = await shoot();
    assert.equal(run.code, 0, run.lines.join("\n"));
    const m = manifest().shots[SHOT];
    assert.ok(m);
    assert.equal(m.alt, shot().alt);
    assert.equal(m.shotAt, "2026-12-10T06:00:00.000Z");
    assert.deepEqual([m.desktop.w, m.desktop.h], [960, 600]);
    assert.deepEqual([m.phone?.w, m.phone?.h], [1170, 900]);
    for (const [width, v] of [["desktop", m.desktop], ["phone", m.phone]] as const) {
      assert.ok(v);
      const bytes = readFileSync(join(dir(), v.file));
      assert.equal(bytes.subarray(0, 4).toString("latin1") + bytes.subarray(8, 12).toString("latin1"), "RIFFWEBP");
      const sha8 = createHash("sha256").update(bytes).digest("hex").slice(0, 8);
      assert.equal(v.file, `${SHOT}.${width}.${sha8}.webp`);
    }
    assert.deepEqual(pictures(), [m.desktop.file, m.phone?.file].sort());
    // Markers are fractions of the desktop picture, from each target's box; nothing is drawn into the pixels.
    assert.equal(m.markers.length, 2);
    for (const k of m.markers) for (const v of [k.x, k.y, k.w ?? 0, k.h ?? 0]) assert.ok(v >= 0 && v <= 1, JSON.stringify(k));
    assert.equal(m.markers[0]?.kind, "circle");
    assert.equal(m.markers[1]?.kind, "box");
    const look = JSON.parse(readFileSync(join(dir(), "needs-a-look.json"), "utf8"));
    assert.deepEqual(look, {
      app: APP,
      shots: [
        { id: SHOT, width: "desktop", changed: null, file: m.desktop.file, articles: ["open-the-menu", "read-the-rates"] },
        { id: SHOT, width: "phone", changed: null, file: m.phone?.file, articles: ["open-the-menu", "read-the-rates"] },
      ],
    });
  });

  test("a marker selector that matches 2 elements fails that shot and keeps the old file", async () => {
    assert.equal((await shoot()).code, 0);
    const before = manifestText();
    const files = pictures();
    fixture.state.left = 260; // a real change, so keeping the old file is the runner's choice, not a 0 % diff
    const bad = shot({ markers: [{ n: 1, kind: "circle", target: ".dup" }] });
    const run = await shoot({ list: list({}, [bad]) });
    assert.equal(run.code, 1);
    assert.equal(run.failed.length, 1);
    assert.equal(run.failed[0]?.id, SHOT);
    assert.match(run.failed[0]?.reason ?? "", /\.dup/);
    assert.match(run.failed[0]?.reason ?? "", /matches 2 elements \(it must match exactly 1\)/);
    assert.equal(manifestText(), before);
    assert.deepEqual(pictures(), files);
  });

  // Prompt 365: "Day of week" and "Time zone" were half hidden by the outline round the box under them.
  const field = (target: string, over: object = {}) => shot({ path: "/fields", steps: [], markers: [{ kind: "box", target, ...over }], mask: [] });

  test("a box whose outline would run over the field's own label fails that shot, and names the label", async () => {
    // The field itself, and a wrapper that holds the field without its label.
    for (const target of ["#near", "#near-box"]) {
      const run = await shoot({ list: list({}, [field(target)]) });
      assert.equal(run.code, 1, target);
      assert.match(run.failed[0]?.reason ?? "", /#near.*runs over the field's own label "Time zone"/, target);
      assert.deepEqual(pictures(), []);
    }
  });

  test("control: the field marked with its label, a label well clear of the box, and a label nobody sees all pass", async () => {
    for (const target of ["#near-field", "#far", "#quiet"]) {
      const run = await shoot({ list: list({}, [field(target)]) });
      assert.deepEqual(run.failed, [], target);
      assert.equal(run.code, 0, target);
    }
  });

  test("a box marked `inside` is drawn on the thing's own edge, not on what lies behind it", async () => {
    const drawn = async (over: object): Promise<HelpMarker> => {
      const run = await shoot({ list: list({}, [field("#dialog", over)]) });
      assert.deepEqual(run.failed, []);
      return outlinesClearOf(manifest().shots[SHOT]?.markers as HelpMarker[], { w: 480, h: 300 })[0]!;
    };
    const near = (m: HelpMarker, left: number, top: number, right: number, bottom: number) => {
      const got = [m.x * 480, m.y * 300, (m.x + m.w!) * 480, (m.y + m.h!) * 300];
      [left, top, right, bottom].forEach((v, i) => assert.ok(Math.abs(v - got[i]!) < 0.2, `${String(i)}: ${String(got[i])}, not ${String(v)}`));
    };
    near(await drawn({ inside: true }), 340, 40, 460, 140);
    const out = (OUTLINE_CLEARANCE * 480) / GUIDE_PICTURE_WIDTH;
    near(await drawn({}), 340 - out, 40 - out, 460 + out, 140 + out); // control: without it, outside
  });

  test("`inside` is true or left out, and only a box takes it", () => {
    const checked = (over: object) => validateShotList(list({}, [field("#dialog", over)]), APP);
    for (const bad of [{ inside: false }, { inside: "yes" }, { kind: "circle", inside: true }]) {
      const r = checked(bad);
      assert.equal(r.ok, false, JSON.stringify(bad));
      assert.match(r.ok ? "" : r.errors.join("; "), /inside: must be true, on a box/, JSON.stringify(bad));
    }
    const good = checked({ inside: true });
    assert.doesNotMatch(good.ok ? "" : good.errors.join("; "), /markers/);
  });

  test("a marker selector that matches nothing fails that shot and keeps the old file", async () => {
    assert.equal((await shoot()).code, 0);
    const before = manifestText();
    const run = await shoot({ list: list({}, [shot({ markers: [{ n: 1, kind: "circle", target: "[data-help='not-on-this-page']" }] })]) });
    assert.equal(run.code, 1);
    assert.match(run.failed[0]?.reason ?? "", /not-on-this-page.* matches 0 elements \(it must match exactly 1\)/);
    assert.equal(manifestText(), before);
  });

  test("a masked rate change → 0 % diff, and the old files stay", async () => {
    assert.equal((await shoot()).code, 0);
    const before = manifestText();
    fixture.state.rate = "7.875%";
    // A later clock: a rewritten picture would carry the new shotAt, so an unchanged manifest proves the old file stayed.
    const run = await shoot({ now: () => new Date("2026-12-11T06:00:00Z") });
    assert.equal(run.code, 0, run.lines.join("\n"));
    assert.equal(run.diffs[`${SHOT}.desktop`], 0);
    assert.equal(run.diffs[`${SHOT}.phone`], 0);
    assert.deepEqual(run.needsALook, []);
    assert.equal(manifestText(), before);
    assert.ok(!run.lines.some((l) => l.includes(": written")), run.lines.join("\n"));
  });

  test("a masked time change → 0 % diff (time is masked though the shot names only the rate)", async () => {
    assert.equal((await shoot()).code, 0);
    const before = manifestText();
    fixture.state.time = "10:02 AM";
    fixture.state.date = "Dec 11";
    const run = await shoot({ now: () => new Date("2026-12-11T06:00:00Z") });
    assert.equal(run.code, 0, run.lines.join("\n"));
    assert.equal(run.diffs[`${SHOT}.desktop`], 0);
    assert.equal(run.diffs[`${SHOT}.phone`], 0);
    assert.equal(manifestText(), before);
  });

  test("a menu that opens over a masked value stays in the picture: the mask is painted in the page, under the menu", async () => {
    assert.equal((await shoot()).code, 0);
    fixture.state.count = "13 quotes";
    const masked = await shoot();
    assert.equal(masked.diffs[`${SHOT}.desktop`], 0, "the count under the menu is masked");
    fixture.state.menuLabel = "Our Rates";
    const run = await shoot();
    assert.ok((run.diffs[`${SHOT}.desktop`] ?? 0) > 0, "a menu item over a masked value must show: changing its words changes the picture");
  });

  test("a moved button → its marker fractions change; over 2 % writes the new file, lists it, deletes the old", async () => {
    assert.equal((await shoot()).code, 0);
    const old = manifest().shots[SHOT];
    assert.ok(old);
    fixture.state.left = 260;
    const run = await shoot();
    assert.equal(run.code, 0, run.lines.join("\n"));
    const now = manifest().shots[SHOT];
    assert.ok(now);
    const dx = (now.markers[1]?.x ?? 0) - (old.markers[1]?.x ?? 0);
    assert.ok(Math.abs(dx - 248 / 480) < 0.01, `box marker moved by ${dx}, expected ${248 / 480}`);
    assert.equal(now.markers[0]?.x, old.markers[0]?.x, "the menu button did not move");
    assert.ok((run.diffs[`${SHOT}.desktop`] ?? 0) > 0.02);
    assert.notEqual(now.desktop.file, old.desktop.file);
    assert.ok(pictures().includes(now.desktop.file));
    assert.ok(!pictures().includes(old.desktop.file), "the old desktop picture is deleted");
    assert.ok(run.deleted.includes(old.desktop.file));
    const look = run.needsALook.find((e) => e.width === "desktop");
    assert.ok(look);
    assert.equal(look.file, now.desktop.file);
    assert.ok((look.changed ?? 0) > 0.02);
    assert.deepEqual(look.articles, ["open-the-menu", "read-the-rates"]);
  });

  test("a small move (≤ 2 %) that moves a marker writes the new file, so picture and markers agree; not listed", async () => {
    assert.equal((await shoot()).code, 0);
    const old = manifest().shots[SHOT];
    assert.ok(old);
    fixture.state.left = 16;
    const run = await shoot();
    assert.equal(run.code, 0, run.lines.join("\n"));
    const d = run.diffs[`${SHOT}.desktop`] ?? 1;
    assert.ok(d > 0 && d <= 0.02, `diff ${d}`);
    const now = manifest().shots[SHOT];
    assert.ok(now);
    assert.notEqual(now.markers[1]?.x, old.markers[1]?.x);
    assert.notEqual(now.desktop.file, old.desktop.file);
    assert.equal(run.needsALook.filter((e) => e.width === "desktop").length, 0);
  });

  describe("prompt 365: a cover that changed is always written, however small the change", () => {
    const later = () => new Date("2026-12-11T06:00:00Z");
    // The headline stands for a figure: a few characters, well under 2 % of the picture.
    const covered = (yes: boolean) => list({}, [shot(yes ? { mask: ["[data-help-mask='rate']", "h1"] } : {})]);
    const said = (run: { lines: string[] }, width: string) => run.lines.filter((l) => l.startsWith(`PICTURE ${SHOT} ${width}: `));

    for (const [what, before, after] of [["put over a figure", false, true], ["taken off", true, false]] as const) {
      test(`a cover ${what}: both widths are written, and the run says so`, async () => {
        fixture.state.headline = "6.1%";
        assert.equal((await shoot({ list: covered(before) })).code, 0);
        const old = manifest().shots[SHOT];
        const run = await shoot({ list: covered(after), now: later });
        assert.equal(run.code, 0, run.lines.join("\n"));
        const now = manifest().shots[SHOT];
        assert.ok(old?.phone && now?.phone);
        for (const [width, a, b] of [["desktop", old.desktop, now.desktop], ["phone", old.phone, now.phone]] as const) {
          const d = run.diffs[`${SHOT}.${width}`] ?? 1;
          assert.ok(d > 0 && d <= 0.02, `${width}: ${d} is not a small change`);
          assert.notEqual(b.file, a.file, `${width}: the old file was kept`);
          assert.ok(!pictures().includes(a.file), `${width}: the old file is still there`);
          assert.equal(said(run, width).length, 1, run.lines.join("\n"));
          assert.match(said(run, width)[0] ?? "", /: written \([\d.]+ % changed, a cover changed\)/);
        }
        assert.equal(now.shotAt, "2026-12-11T06:00:00.000Z");
        assert.match(run.lines.at(-1) ?? "", /pictures written 2, kept 0/);
      });
    }

    test("control: the same picture again is kept, covers and all", async () => {
      fixture.state.headline = "6.1%";
      assert.equal((await shoot({ list: covered(true) })).code, 0);
      const before = manifestText();
      fixture.state.headline = "7.4%"; // under the cover
      const run = await shoot({ list: covered(true), now: later });
      assert.equal(run.code, 0, run.lines.join("\n"));
      assert.equal(manifestText(), before);
      for (const width of ["desktop", "phone"]) assert.deepEqual(said(run, width), [`PICTURE ${SHOT} ${width}: kept, 0 % changed`]);
      assert.match(run.lines.at(-1) ?? "", /pictures written 0, kept 2/);
    });

    test("control: a small change with no cover in it is kept, and the run gives its share", async () => {
      fixture.state.headline = "6.1%";
      assert.equal((await shoot({ list: covered(false) })).code, 0);
      const before = manifestText();
      fixture.state.headline = "7.4%";
      const run = await shoot({ list: covered(false), now: later });
      assert.equal(run.code, 0, run.lines.join("\n"));
      assert.ok((run.diffs[`${SHOT}.desktop`] ?? 0) > 0, "the change does show");
      assert.equal(manifestText(), before);
      assert.match(said(run, "desktop")[0] ?? "", /: kept, 0\.\d+ % changed$/);
    });
  });

  describe("prompt 401 (HA-1471, HA-1472): the covers of each picture are remembered, not guessed from its colours", () => {
    const at = (path: string, mask: string[] = []) => shoot({ list: list({}, [shot({ path, steps: [], markers: [], mask })]) });
    const said = (run: { lines: string[] }) => run.lines.filter((l) => l.startsWith("PICTURE ")).map((l) => l.replace(/^PICTURE \S+ /, "").replace(/: images\/.*/, ""));
    const files = () => [manifest().shots[SHOT]?.desktop.file, manifest().shots[SHOT]?.phone?.file];
    const covers = () => join(dir(), "covers.json");

    for (const [what, path, before, after] of [
      ["put over a pale figure", "/pale", [], ["#value"]],
      ["moved to the other half of a pale figure", "/pale", ["#left"], ["#right"]],
      ["taken off a figure under a dialog's backdrop", "/dimmed", ["#figure"], []],
    ] as const) {
      test(`a cover ${what} is written, though the pictures hardly differ`, async () => {
        assert.equal((await at(path, [...after])).code, 0);
        const wanted = files(); // what a first picture with these covers is
        rmSync(join(dir(), "manifest.json"));
        for (const f of pictures()) rmSync(join(dir(), f));
        assert.equal((await at(path, [...before])).code, 0);
        assert.notDeepEqual(files(), wanted);
        const run = await at(path, [...after]);
        assert.equal(run.code, 0, run.lines.join("\n"));
        for (const l of said(run)) assert.match(l, /: written \((under )?[\d.]+ % changed, a cover changed\)$/);
        assert.deepEqual(files(), wanted, "the picture kept isn't the covered one");
      });
    }

    test("words on a flat patch of the cover's own colour are no cover: a small change is kept", async () => {
      assert.equal((await at("/grey")).code, 0);
      const before = files();
      const run = await at("/grey?words");
      for (const l of said(run)) assert.match(l, /: kept, 0\.\d+ % changed$/);
      assert.deepEqual(files(), before);
    });

    for (const [what, lose] of [["with nothing remembered", () => rmSync(covers(), { force: true })], ["whose memory can't be read", () => writeFileSync(covers(), "{ not json")]] as const) {
      test(`a picture ${what} is written once, then kept`, async () => {
        assert.equal((await at("/pale", ["#value"])).code, 0);
        lose();
        assert.deepEqual(said(await at("/pale", ["#value"])), ["desktop: written (0 % changed, its covers weren't known)", "phone: written (0 % changed, its covers weren't known)"]);
        assert.deepEqual(said(await at("/pale", ["#value"])), ["desktop: kept, 0 % changed", "phone: kept, 0 % changed"]);
      });
    }
  });

  describe("prompt 401 (HA-1470): what comes after the look is in no picture", () => {
    const at = (path: string, mask: string[] = []) => shoot({ list: list({}, [shot({ path, steps: [], markers: [], mask })]) });
    for (const [what, path, mask, why] of [
      ["a frame that comes with a figure", "/frame-comes", [], /iframe "Late" holds 1 data-help-mask element/],
      ["a figure that comes in a frame that was there", "/frame-fills", [], /iframe "Late" holds 1 data-help-mask element/],
    ] as const) {
      test(`${what}: no picture is written and the shot fails`, async () => {
        const run = await at(path, [...mask]);
        assert.match(run.failed[0]?.reason ?? "", why, run.lines.join("\n"));
        assert.equal(run.code, 1);
        assert.deepEqual(pictures(), []);
      });
    }

    test("a frame that comes with nothing to mask, and a masked thing the page draws again: the next picture is right", async () => {
      assert.equal((await at("/frame-plain")).code, 0);
      assert.equal((await at("/mask-remade", ["#figure"])).code, 0);
      const covered = pictures();
      assert.equal((await at("/mask-remade?other", ["#figure"])).code, 0);
      assert.deepEqual(pictures(), covered, "two rates make two pictures, so the rate shows");
    });

    test("HA-1520: a late frame over a rate that used to be covered: the covered picture stays and the run fails", async () => {
      assert.equal((await at("/frame-before")).code, 0);
      const before = manifestText();
      const covered = pictures();
      const run = await at("/frame-comes");
      assert.equal(manifestText(), before, run.lines.join("\n"));
      assert.deepEqual(pictures(), covered);
      assert.equal(run.code, 1);
      assert.match(run.failed[0]?.reason ?? "", /iframe "Late" holds 1 data-help-mask element/);
    });
  });

  test("a POST during a shoot is aborted: it never reaches the app", async () => {
    const saving = shot({ steps: [{ click: "#save" }, { waitFor: "#status:has-text('not saved')" }], markers: [{ n: 1, kind: "circle", target: "#save" }] });
    const run = await shoot({ list: list({}, [saving]) });
    assert.equal(run.code, 0, run.lines.join("\n"));
    assert.deepEqual(fixture.writes, []);
    assert.ok(run.aborted.some((a) => a === `POST ${fixture.origin}/api/save`), JSON.stringify(run.aborted));
  });

  test("a file the manifest no longer names is deleted; other files stay", async () => {
    writeFileSync(join(dir(), "fixture.gone.desktop.deadbeef.webp"), "old");
    const run = await shoot();
    assert.equal(run.code, 0, run.lines.join("\n"));
    assert.ok(run.deleted.includes("fixture.gone.desktop.deadbeef.webp"));
    assert.ok(!existsSync(join(dir(), "fixture.gone.desktop.deadbeef.webp")));
    assert.ok(existsSync(join(dir(), "README.md")));
  });

  test("a shot for a persona this run is not signed in as is skipped and named", async () => {
    fixture.state.persona = "someone-else";
    const run = await shoot();
    assert.equal(run.code, 1);
    assert.equal(run.skipped[0]?.id, SHOT);
    assert.match(run.skipped[0]?.reason ?? "", /someone-else/);
    assert.deepEqual(pictures(), []);
  });

  test("with a signInPath, each persona signs in by a GET before its shots", async () => {
    const run = await shoot({ list: list({ signInPath: "/api/dev/fixture-session" }) });
    assert.equal(run.code, 0, run.lines.join("\n"));
    assert.ok(fixture.signIns.length >= 2 && fixture.signIns.every((p) => p === FIXTURE_PERSONA), JSON.stringify(fixture.signIns));
  });
});
