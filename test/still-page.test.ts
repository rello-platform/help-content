/**
 * Prompt 401 (R-142): a picture or a video frame is kept only when nothing in the page, or in any frame, came, went or changed
 * its words between the covers and the look after the picture. The runners are the real ones; what the page does at the moment
 * of the picture is put in round Playwright's own screenshot. Needs Chromium (npm run test:shoot).
 */
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, afterEach, before, beforeEach, describe, test } from "node:test";
import { chromium, type Browser, type Page } from "playwright";
import { runRecord, type HelpVideoScene } from "../scripts/record-core.js";
import { Codec, runShoot } from "../scripts/shoot-core.js";
import type { HelpArticle, HelpBundle, HelpShotList } from "../src/types.js";
import { FIXTURE_PERSONA, startFixture, type Fixture } from "./fixture-app/server.js";

const SHOT = "fixture.still.page";
const SLUG = "look-at-the-page";
let fixture: Fixture;
let root: string;
const roots: string[] = [];
beforeEach(async () => {
  fixture = await startFixture();
  root = mkdtempSync(join(tmpdir(), "help-still-"));
  roots.push(root);
});
afterEach(async () => {
  await fixture.close();
});
after(() => {
  for (const r of roots) rmSync(r, { recursive: true, force: true });
});

/** What the page does just before the picture and just after it; `times`: only round the first so many pictures. */
interface Moment {
  before: string;
  after: string;
  times?: number;
}
/** Chromium, with every page's screenshot counted and the moment put round it. */
function launch(m: Moment | null) {
  const taken = { count: 0 };
  const start = async (): Promise<Browser> => {
    const browser = await chromium.launch();
    const open = browser.newContext.bind(browser);
    browser.newContext = async (...a) => {
      const context = await open(...a);
      context.on("page", (page: Page) => {
        const shoot = page.screenshot.bind(page);
        page.screenshot = async (...o) => {
          taken.count += 1;
          const now = m !== null && taken.count <= (m.times ?? Infinity);
          if (now) await page.evaluate(m.before);
          const png = await shoot(...o);
          if (now) await page.evaluate(m.after);
          return png;
        };
      });
      return context;
    };
    return browser;
  };
  return { start, taken };
}

const list = (path: string, mask: string[]): HelpShotList => ({
  app: "fixture", baseUrl: "http://127.0.0.1", port: fixture.port, modeProbePath: "/api/dev/help-shoot-mode", signInPath: null,
  widths: { desktop: { width: 480, height: 300 }, phone: { width: 390, height: 300 } }, personas: { officer: FIXTURE_PERSONA },
  shots: [{ id: SHOT, persona: "officer", path, steps: [], alt: "The page.", markers: path === "/still" ? [{ kind: "box", target: "#own" }] : [], mask, widths: ["desktop"] }],
});
async function still(path: string, m: Moment | null = null, mask: string[] = []) {
  const { start, taken } = launch(m);
  const lines: string[] = [];
  const run = await runShoot({ root, list: list(path, mask), launch: start, log: (l) => lines.push(l), now: () => new Date("2026-12-22T06:00:00Z") });
  return { code: run.code, why: run.failed[0]?.reason ?? "", taken: taken.count, said: lines.join("\n"), aborted: run.aborted };
}
const article = { slug: SLUG, type: "how-to", body: [{ t: "steps", items: [{ title: "Look", body: [{ t: "p", c: [{ t: "text", v: "Look at the page." }] }] }] }] } as unknown as HelpArticle;
async function video(path: string, m: Moment | null = null, over: Partial<HelpVideoScene> = {}) {
  const { start, taken } = launch(m);
  const lines: string[] = [];
  const scene: HelpVideoScene = { step: 1, persona: "officer", path, mask: [], actions: [{ hold: 0.2, say: true, poster: true }], ...over };
  const run = await runRecord({ root: join(root, "repo"), work: root, list: { ...list(path, []), shots: [] }, videos: { app: "fixture", videos: [{ article: SLUG, scenes: [scene] }] }, article: SLUG, bundle: { articles: [article] } as unknown as HelpBundle, launch: start, log: (l) => lines.push(l) });
  const dir = join(root, SLUG, "scene-1");
  return { code: run.code, why: run.failed[0]?.reason ?? "", taken: taken.count, frames: existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".png")).map((f) => readFileSync(join(dir, f))) : null, said: lines.join("\n"), aborted: run.aborted };
}
/** Every file of the picture folder, by name. */
const kept = (): Record<string, string> => {
  const dir = join(root, "images/fixture");
  return existsSync(dir) ? Object.fromEntries(readdirSync(dir).filter((f) => /webp$|^manifest/.test(f)).map((f) => [f, readFileSync(join(dir, f)).toString("base64")])) : {};
};

const QUIET = 'document.querySelector("iframe").contentDocument.body';
/** A figure in an added box; afterwards only the figure is taken out again (HA-1540, HA-1541). */
const comesAndGoes = (body: string, figure: string): Moment => ({ before: `${body}.insertAdjacentHTML("beforeend", "<div><span ${figure}>6.125%</span></div>")`, after: `${body}.querySelector("div > span").remove()` });
const RATE = "data-help-mask='rate'";
const WORDS: Moment = { before: 'document.getElementById("own").firstChild.nodeValue = "6.125%"', after: 'document.getElementById("own").firstChild.nodeValue = "Your page"' };

describe("a page that changes under every picture: none is kept, and the run says what kept changing", () => {
  test("HA-1540, a still: a figure comes and goes in a frame, over a covered picture: that one stays, byte for byte", async () => {
    assert.equal((await still("/frame-before")).code, 0);
    const covered = kept();
    const run = await still("/still", comesAndGoes(QUIET, RATE));
    assert.deepEqual(kept(), covered, run.said);
    assert.equal(run.code, 1);
    assert.match(run.why, /3 pictures.*the iframe "Quiet"/);
    assert.doesNotMatch(run.said, /6\.125/);
    assert.equal(run.taken, 3);
  });

  for (const [what, m, mask, why] of [
    ["the same, in the page itself", comesAndGoes("document.body", "id='figure'"), ["#figure"], /3 pictures.*the page: /],
    ["the page's own words change and change back", WORDS, [], /3 pictures.*the page: words in <p id="own">/],
  ] as const) {
    test(`a still: ${what}`, async () => {
      const run = await still("/still", m, [...mask]);
      assert.equal(run.code, 1, run.said);
      assert.match(run.why, why);
      assert.deepEqual(kept(), {});
      assert.equal(run.taken, 3);
    });
  }

  for (const [what, m, over, why] of [
    ["HA-1540, a figure in a frame", comesAndGoes(QUIET, RATE), {}, /3 pictures.*the iframe "Quiet"/],
    ["HA-1541, a masked thing in a frame the scene names", comesAndGoes(QUIET, "id='figure'"), { mask: ["#figure"], maskFrames: ["Quiet"] }, /3 pictures.*the iframe "Quiet"/],
    ["the same, in the page itself", comesAndGoes("document.body", "id='figure'"), { mask: ["#figure"] }, /3 pictures.*the page: /],
    ["the page's own words change and change back", WORDS, {}, /3 pictures.*the page: words in <p id="own">/],
  ] as const) {
    test(`a scene one frame long: ${what}`, async () => {
      const run = await video("/still", m, over as Partial<HelpVideoScene>);
      assert.equal(run.code, 1, run.said);
      assert.match(run.why, why);
      assert.equal(run.frames, null);
      assert.equal(run.taken, 3);
    });
  }
});

describe("a page that changes under the first two pictures: the third is kept", () => {
  for (const times of [1, 2]) {
    test(`${times} time${times === 1 ? "" : "s"}: a still and a video frame are what they are on a page that stood still`, async () => {
      assert.equal((await still("/still")).code, 0);
      const calm = kept();
      rmSync(join(root, "images"), { recursive: true });
      const s = await still("/still", { ...WORDS, times });
      assert.equal(s.code, 0, s.said);
      assert.equal(s.taken, times + 1);
      assert.deepEqual(kept(), calm);
      const [v, w] = [await video("/still", { ...WORDS, times }), await video("/still")];
      assert.equal(v.code, 0, v.said);
      assert.equal(v.taken, times + 1);
      assert.ok(v.frames?.[0] && w.frames?.[0] && v.frames[0].equals(w.frames[0]));
    });
  }
});

let eyes: Browser;
let codec: Codec;
before(async () => {
  eyes = await chromium.launch();
  codec = await Codec.open(eyes);
});
after(async () => {
  await eyes.close();
});
/** How many pixels are a figure's magenta (`teal`: the label's beside it). A figure is solid magenta until it is covered. */
const open = ({ rgba }: { rgba: Buffer }, teal = false): number => {
  let n = 0;
  for (let i = 0; i < rgba.length; i += 4) {
    const [r, g, b] = [rgba[i] ?? 0, rgba[i + 1] ?? 0, rgba[i + 2] ?? 0];
    if (teal ? r < 60 && g > 110 && b > 100 && b < 190 : r > 200 && g < 90 && b > 200) n += 1;
  }
  return n;
};
/** The one picture the last still wrote. */
const picture = (): Buffer => {
  const all = Object.entries(kept()).filter(([f]) => f.endsWith(".webp"));
  assert.equal(all.length, 1);
  return Buffer.from(all[0]?.[1] ?? "", "base64");
};

describe("HA-1710 (R-148): a mark inside a drawing", () => {
  /** What each runner saves of the page: the picture's bytes and its pixels. */
  const saved = async (query: string, mask: string[] = []) => {
    rmSync(join(root, "images"), { recursive: true, force: true });
    const [s, v] = [await still(`/drawing?${query}`, null, mask), await video(`/drawing?${query}`, null, { mask })];
    assert.deepEqual([s.code, v.code, v.frames?.length], [0, 0, 1], s.said + v.said);
    const [webp, png] = [picture(), v.frames?.[0] as Buffer];
    return [{ what: "the still", bytes: webp, ...(await codec.decode(webp)) }, { what: "the frame", bytes: png, ...(await codec.encode(png)) }];
  };
  for (const [what, query, mask] of [
    ["a marked label", "mark=text", []],
    ["a marked label that comes after the covers", "mark=text&gap", []],
    ["a marked part of a label", "mark=part", []],
    ["a label in a marked group", "mark=group", []],
    ["a label that says it is visible, in a marked group", "mark=shown", []],
    ["a label the shot's own mask names", "mark=id", ["#rate"]],
  ] as const) {
    test(`${what}: nothing of it shows, two rates save the same file, and the label beside it stays where it was`, async () => {
      const [one, two, bare] = [await saved(query, [...mask]), await saved(`${query}&v=2`, [...mask]), await saved("mark=none")];
      assert.deepEqual(one.map((p) => [p.what, open(p)]), [["the still", 0], ["the frame", 0]], "the rate shows");
      for (const [i, p] of one.entries()) {
        assert.ok(p.bytes.equals(two[i]?.bytes as Buffer), `${p.what}: two rates make two files`);
        assert.ok(open(p, true) > 200 && Math.abs(open(p, true) - open(bare[i] as typeof p, true)) < 20, `${p.what}: the label beside it moved or went`);
      }
    });
  }
  test("control: a rate nobody marked shows, and two rates save two files", async () => {
    const [one, two] = [await saved("mark=none"), await saved("mark=none&v=2")];
    for (const [i, p] of one.entries()) {
      assert.ok(open(p) > 500, `${p.what} shows no rate`);
      assert.ok(!p.bytes.equals(two[i]?.bytes as Buffer));
    }
  });
  test("a mark that can't be hidden: both runners refuse, name it, and save nothing", async () => {
    const [s, v] = [await still("/drawing?mark=stubborn"), await video("/drawing?mark=stubborn")];
    for (const run of [s, v]) {
      assert.equal(run.code, 1, run.said);
      assert.match(run.why, /the page: a marked <text> inside a drawing \(SVG\) can't be hidden/);
      assert.doesNotMatch(run.said, /7\.875/);
      assert.equal(run.taken, 0);
    }
    assert.deepEqual([kept(), v.frames], [{}, null]);
  });
});

test("HA-1711: what the runner stops is printed and listed without its query, in both runners, and is still stopped", async (t) => {
  const errors = t.mock.method(console, "error", () => {});
  const [s, v] = [await still("/asks"), await video("/asks")];
  const failed = errors.mock.calls.map((c) => c.arguments.join(" "));
  assert.equal(failed.filter((l) => l.startsWith(`[shoot] routing GET http://127.0.0.1:${fixture.port}/bounce/drop for `)).length, 2, failed.join("\n"));
  assert.doesNotMatch(failed.join("\n"), /7\.875/);
  const at = `http://127.0.0.1:${fixture.port}/bounce`;
  for (const run of [s, v]) {
    assert.equal(run.code, 0, run.said);
    assert.doesNotMatch(run.said, /7\.875|rate=/);
    for (const line of ["ABORTED GET http://192.0.2.1/panel (", "ABORTED GET http://192.0.2.1/after (", `ABORTED GET ${at}/round (`, "ABORTED GET http://[ ("]) assert.ok(run.said.includes(line), `${line} is not in ${run.said}`);
    assert.deepEqual([...run.aborted].sort(), ["GET http://192.0.2.1/after", "GET http://192.0.2.1/panel", "GET http://[", `GET ${at}/round`].sort());
  }
  assert.match(v.said, /RECORDED step 1 .*aborted 4 \(.*GET http:\/\/192\.0\.2\.1\/panel[,)]/);
  assert.doesNotMatch(readFileSync(join(root, SLUG, "scene-1/scene.json"), "utf8"), /7\.875/);
});

describe("HA-1590: what comes after the covers are on and before the watch is never open in what is kept", () => {
  const MASK = [".rate:not([hidden])"];
  const HIDES: Moment = { before: "0", after: 'document.querySelector(".rate").hidden = true' };
  for (const [what, path, m] of [
    ["gapHide: a figure comes, and is hidden once the picture is taken", "/gap", HIDES],
    ["gapStay: a figure comes and stays", "/gap", null],
    ["gapText: words change and change back", "/gap?words", null],
  ] as const) {
    test(`a still: ${what}`, async () => {
      const run = await still(path, m, MASK);
      assert.equal(run.code, 0, run.said);
      assert.equal(open(await codec.decode(picture())), 0, "the picture shows the figure");
      assert.equal(run.taken, 1, "a picture was taken with the figure open");
    });
    test(`a scene one frame long: ${what}`, async () => {
      const run = await video(path, m, { mask: MASK });
      assert.equal(run.code, 0, run.said);
      assert.equal(run.frames?.length, 1);
      for (const png of run.frames ?? []) assert.equal(open(await codec.encode(png)), 0, "the frame shows the figure");
      assert.equal(run.taken, 1, "a frame was taken with the figure open");
    });
  }
  test("control: the figure shows when nothing masks it", async () => {
    assert.equal((await still("/gap")).code, 0);
    assert.ok(open(await codec.decode(picture())) > 500);
  });
});

test("a mark is measured again for the picture that is kept", async () => {
  const markOf = (): number => (JSON.parse(readFileSync(join(root, "images/fixture/manifest.json"), "utf8")) as { shots: Record<string, { markers: { y: number }[] }> }).shots[SHOT]?.markers[0]?.y ?? -1;
  assert.equal((await still("/still")).code, 0);
  const calm = markOf();
  const run = await still("/still", { before: 'document.querySelector("main").insertAdjacentHTML("beforebegin", "<div style=height:60px></div>")', after: "0", times: 1 });
  assert.equal(run.code, 0, run.said);
  assert.ok(Math.abs(markOf() - calm - 60 / 300) < 0.005, `the mark moved from ${calm} to ${markOf()}, not by 60 px`);
});

describe("control: what moves on a page that stands still costs no picture", () => {
  test("nothing at all", async () => {
    const [s, v] = [await still("/still"), await video("/still")];
    assert.deepEqual([s.code, s.taken, v.code, v.taken], [0, 1, 0, 1], s.said + v.said);
  });
  test("a caret in a field, a CSS animation, a spinner turned by CSS and one turned by script", async () => {
    const [s, v] = [await still("/moving"), await video("/moving")];
    assert.deepEqual([s.code, s.taken, v.code, v.taken], [0, 1, 0, 1], s.said + v.said);
  });
  test("typing in a video, with a count the page draws again at every key", async () => {
    const v = await video("/moving", null, { writes: "local", actions: [{ type: "400000", into: "#field", say: true, poster: true }] });
    assert.equal(v.code, 0, v.said);
    assert.ok((v.frames?.length ?? 0) > 6);
    assert.equal(v.taken, v.frames?.length, "a frame was taken twice");
  });
});
