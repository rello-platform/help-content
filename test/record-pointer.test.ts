/**
 * Prompt 469: how the video recorder's pointer meets a page that moves (scripts/record-pointer.ts), and what a failed step leaves
 * behind. Real Chromium, against the pages of test/fixture-app/server.ts that say `POST /api/pressed/<what>` when pressed: what
 * reached the app is what was pressed, whatever the film looks like.
 */
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, afterEach, beforeEach, describe, test } from "node:test";
import { chromium, type ElementHandle, type Locator, type Page } from "playwright";
import type { HelpVideoAction, HelpVideoScene } from "../scripts/record-core.js";
import { pressOnly, stillCentre } from "../scripts/record-pointer.js";
import { maskedWords } from "../scripts/shoot-core.js";
import { startFixture, type Fixture } from "./fixture-app/server.js";
import { bundleOf, film, sceneFile, sceneOf, sha, shotList, SLUG } from "./record-kit.js";

let fixture: Fixture;
let work: string;
const roots: string[] = [];
beforeEach(async () => {
  fixture = await startFixture();
  work = mkdtempSync(join(tmpdir(), "help-pointer-"));
  roots.push(work);
});
afterEach(async () => {
  await fixture.close();
});
after(() => {
  for (const r of roots) rmSync(r, { recursive: true, force: true });
});

const press = (path: string, actions: HelpVideoAction[], over: Partial<HelpVideoScene> = {}) => film(work, shotList(fixture.port), [sceneOf(path, actions, over)]);
/** What was pressed, by the app's own word. */
const pressed = (): string[] => fixture.writes.map((w) => w.replace("POST /api/pressed/", ""));

describe("the page moved while the pointer was on its way", { concurrency: false }, () => {
  test("a menu that narrows when the pointer leaves it: the tab aimed at is pressed, not the one beside it, and the pointer is moved there", async () => {
    const run = await press("/side-menu", [{ click: "#settings" }, { click: "#tab-b" }]);
    assert.equal(run.code, 0, run.why);
    const [tab, trail] = (pressed()[0] ?? "").split("/");
    assert.equal(tab, "tab-b");
    const xs = (trail ?? "").split("-").map(Number);
    assert.ok(Math.max(...xs) >= 300 && Math.abs((xs.at(-1) ?? 0) - 190) <= 1, `it went to where the tab was, then to where it is: ${xs.join(" ")}`);
    const jumps = xs.slice(1).map((x, i) => Math.abs(x - (xs[i] ?? 0)));
    assert.ok(Math.max(...jumps) < 60, `the pointer jumped ${Math.max(...jumps)} px: ${xs.join(" ")}`);
    // The first picture, then for each press the way there, the extra way (the menu widens under the pointer, then narrows) and the look after it.
    assert.equal(sceneFile(work).frames.length, 1 + (9 + 9 + 1) + (9 + 9 + 1));
  });
  test("a pointer that only rests on something goes on to where it is, too", async () => {
    const rested = await press("/side-menu", [{ click: "#settings" }, { point: "#tab-b" }]);
    assert.equal(rested.code, 0, rested.why);
    assert.equal(sceneFile(work).frames.length, 1 + (9 + 9 + 1) + (9 + 9 + 1));
    assert.deepEqual(fixture.writes, []);
  });
  test("control: on a page that stands still there is no extra way", async () => {
    const run = await press("/side-menu", [{ click: "#tab-b" }]);
    assert.equal(run.code, 0, run.why);
    assert.match(pressed()[0] ?? "", /^tab-b\//);
    assert.equal(sceneFile(work).frames.length, 1 + 9 + 1);
  });
  test("a page that moves while the caption is up, after the pointer came to rest: the pointer goes on before the press", async () => {
    const run = await film(work, shotList(fixture.port), [sceneOf("/shifts", [{ hold: 0.2, say: true }, { click: "#it", say: true }])], { bundle: bundleOf(1, "Press Save.") });
    assert.equal(run.code, 0, run.why);
    assert.deepEqual(pressed(), ["it"]);
  });
  test("a page that narrows late: a place counts only once the target has stood there a quarter of a second", async (t) => {
    // By a clock of its own, so a busy machine changes nothing: the target moves 112 px left after 120 ms.
    t.mock.timers.enable({ apis: ["Date"] });
    const page = { waitForTimeout: async (ms: number) => t.mock.timers.tick(ms) } as unknown as Page;
    const button = { waitFor: async () => {}, scrollIntoViewIfNeeded: async () => {}, boundingBox: async () => ({ x: Date.now() < 120 ? 112 : 0, y: 50, width: 100, height: 40 }), evaluate: async () => ({ x: 0.5, y: 0.5 }) } as unknown as Locator;
    assert.deepEqual(await stillCentre(page, button), { x: 50, y: 70 });
    assert.ok(Date.now() >= 120 + 250, `it was taken for still after ${Date.now()} ms`);
  });
  test("a target the page draws anew while the pointer is on its way: the new one is pressed", async () => {
    const run = await press("/redrawn", [{ click: ".it" }]);
    assert.equal(run.code, 0, run.why);
    assert.deepEqual(pressed(), ["new"]);
  });
  test("control: a page that scrolls smoothly: the target is measured once the page has stopped", async () => {
    const run = await press("/smooth", [{ click: "#it" }]);
    assert.equal(run.code, 0, run.why);
    assert.deepEqual(pressed(), ["it"]);
  });
  for (const [what, path, why] of [
    ["one that is somewhere else each time the pointer gets there", "/runs-away", /the target never held still: it was somewhere else each of the 5 times the pointer got to it/],
    ["one that never stops moving", "/drifts", /the target never held still in 4 s/],
  ] as const) {
    for (const action of [{ click: "#it" }, { point: "#it" }] as HelpVideoAction[]) {
      test(`${what} fails the step (${Object.keys(action)[0]})`, async () => {
        const run = await press(path, [action]);
        assert.equal(run.code, 1);
        assert.match(run.why, why);
        assert.deepEqual(fixture.writes, []);
      });
    }
  }
});

describe("just before a press, what lies under the pointer is the target", { concurrency: false }, () => {
  for (const [what, action] of [
    ["click", { click: "#it" }],
    ["type", { type: "UT", into: "#it" }],
    ["upload", { upload: "shots/fixtures/demo-company-logo.png", into: "#it" }],
  ] as [string, HelpVideoAction][]) {
    test(`${what}: a target under a bar is not pressed, and the bar is named by its mark, never by its words`, async () => {
      const run = await film(work, shotList(fixture.port), [sceneOf("/covered", [action])], { root: process.cwd() });
      assert.equal(run.code, 1);
      assert.match(run.why, /nothing was pressed: <div data-help="top-bar"> lies under the pointer at 90, 30, not the target/);
      assert.doesNotMatch(run.lines.join("\n"), /7\.875/);
      assert.deepEqual(fixture.writes, []);
    });
  }
  test("control: a bar that lets presses through is in nobody's way", async () => {
    const run = await press("/covered?through", [{ click: "#it" }]);
    assert.equal(run.code, 0, run.why);
    assert.deepEqual(pressed(), ["it"]);
  });
  test("in an iframe with a border and padding: the button aimed at, 12 px high, is pressed", async () => {
    const run = await press("/boxed", [{ frame: "Box", click: { role: "button", name: "Two" } }]);
    assert.equal(run.code, 0, run.why);
    assert.deepEqual(pressed(), ["2"]);
  });
  test("an iframe drawn larger than it is: still the button aimed at", async () => {
    const run = await press("/boxed?scaled", [{ frame: "Box", click: { role: "button", name: "Three" } }]);
    assert.equal(run.code, 0, run.why);
    assert.deepEqual(pressed(), ["3"]);
  });
  test("in a shadow root: the button is pressed, and not when something in that root covers it", async () => {
    const run = await press("/shadow", [{ click: "#it" }]);
    assert.equal(run.code, 0, run.why);
    assert.deepEqual(pressed(), ["it"]);
    const covered = await press("/shadow?covered", [{ click: "#it" }]);
    assert.match(covered.why, /nothing was pressed: <div id="bar"> lies under the pointer/);
    assert.deepEqual(pressed(), ["it"]);
  });
  test("an iframe under a bar is not pressed into", async () => {
    const run = await press("/boxed?covered", [{ frame: "Box", click: { role: "button", name: "Two" } }]);
    assert.equal(run.code, 1);
    assert.match(run.why, /nothing was pressed: <div data-help="top-bar"> lies under the pointer/);
    assert.deepEqual(fixture.writes, []);
  });
  test("a tick box under its own label is ticked; under a link in that label it isn't pressed", async () => {
    const ticked = await press("/labelled", [{ click: "#it" }]);
    assert.equal(ticked.code, 0, ticked.why);
    assert.deepEqual(pressed(), ["it"]);
    const linked = await press("/labelled?link", [{ click: "#it" }]);
    assert.match(linked.why, /nothing was pressed: <a id="terms"> lies under the pointer/);
    assert.deepEqual(pressed(), ["it"]);
  });
  test("a label that is itself the target ticks its box; a link in it still isn't the label (HA-1941)", async () => {
    for (const path of ["/labelled", "/labelled?inside"]) {
      const ticked = await press(path, [{ click: "#words" }]);
      assert.equal(ticked.code, 0, ticked.why);
    }
    assert.deepEqual(pressed(), ["it", "it"]);
    const linked = await press("/labelled?link", [{ click: "#words" }]);
    assert.match(linked.why, /nothing was pressed: <a id="terms"> lies under the pointer/);
    assert.deepEqual(pressed(), ["it", "it"]);
  });
  test("a card that is one link, with a button in its middle: neither the card nor a box is the button (HA-1941)", async () => {
    for (const named of ["#card", "#wrap"]) {
      const run = await press("/card", [{ click: named }]);
      assert.match(run.why, /nothing was pressed: <button id="star"> lies under the pointer/, named);
    }
    assert.deepEqual(fixture.writes, []);
    const star = await press("/card", [{ click: "#star" }]);
    assert.equal(star.code, 0, star.why);
    assert.deepEqual(pressed(), ["star"]);
  });
});

describe("a target partly out of view is pressed where it can be seen (HA-1946)", { concurrency: false }, () => {
  /** A button that stays where it is put (it can't be scrolled into view), 120 by 40. The view is 480 by 300. */
  const fixed = (at: string, more = ""): string => `<button id="it" style="position:fixed;width:120px;height:40px;margin:0;${at}" onclick="tell(event.clientX + '-' + event.clientY)">Save</button>${more}`;
  const own = (html: string): string => {
    fixture.pages["/given"] = html;
    return "/given";
  };
  for (const [what, html, at] of [
    ["off the left edge", fixed("left:-70px;top:50px"), "25-70"],
    ["off the right edge", fixed("left:440px;top:50px"), "460-70"],
    ["off the top", fixed("left:50px;top:-30px"), "110-5"],
    ["off the foot", fixed("left:50px;top:280px"), "110-290"],
    ["cut by the box it is in", `<div style="position:fixed;left:100px;top:100px;width:50px;height:60px;overflow:clip">${fixed("position:absolute;left:0;top:0")}</div>`, "125-120"],
    ["control: wholly in view, its middle", fixed("left:50px;top:50px"), "110-70"],
    ["control: a box round it that cuts nothing of it", `<div style="position:fixed;left:10px;top:10px;width:300px;height:200px;overflow:clip">${fixed("position:absolute;left:20px;top:20px")}</div>`, "90-50"],
  ] as const) {
    test(`${what}`, async () => {
      const run = await press(own(html), [{ click: "#it" }]);
      assert.equal(run.code, 0, run.why);
      assert.deepEqual(pressed(), [at]);
    });
  }
  for (const [what, frame, button] of [
    ["cut by the iframe it is in", "left:50px;top:50px;width:100px;height:100px", "left:60px;top:20px"],
    ["in an iframe that is itself partly out of view", "left:-100px;top:50px;width:200px;height:100px", "left:20px;top:20px"],
  ] as const) {
    test(`${what}`, async () => {
      const inner = `<body style='margin:0'><script>function tell(w) { fetch('/api/pressed/' + w, { method: 'POST' }); }</script><button style='position:fixed;width:120px;height:40px;margin:0;${button}' onclick='tell(1)'>Save</button>`;
      const run = await press(own(`<iframe title="Box" style="position:fixed;border:0;${frame}" srcdoc="${inner}"></iframe>`), [{ frame: "Box", click: { role: "button", name: "Save" } }]);
      assert.equal(run.code, 0, run.why);
      assert.deepEqual(pressed(), ["1"]);
    });
  }
  test("control: one that can't be seen at all isn't pressed", async () => {
    const run = await press(own(fixed("left:-200px;top:50px")), [{ click: "#it" }]);
    assert.match(run.why, /nothing was pressed: nothing \(the pointer is outside the view\) lies under the pointer/);
    assert.deepEqual(pressed(), []);
  });
});

describe("the press itself goes to the target, or the page never hears of it (HA-1940)", { concurrency: false }, () => {
  test("the pointer isn't moved once more: a button that goes at such a move is pressed, not the one under it", async () => {
    const run = await press("/swaps?move", [{ click: "#it" }]);
    assert.equal(run.code, 0, run.why);
    assert.deepEqual(pressed(), ["it"]);
  });
  for (const [what, path] of [
    ["the target goes between the last look and the press", "/swaps?look"],
    ["the same, on a page that wrote itself anew", "/swaps?rewritten"],
  ] as const) {
    test(`${what}: the button under it hears nothing`, async () => {
      const run = await press(path, [{ click: "#it" }]);
      assert.equal(run.code, 1);
      assert.match(run.why, /nothing was pressed: <button id="other"> got the press, not the target \(at 150, 122\)/);
      assert.deepEqual(fixture.writes, []);
    });
  }
  test("an iframe that is covered between the last look and the press is not pressed into, nor the cover", async () => {
    const run = await press("/boxed?late", [{ frame: "Box", click: { role: "button", name: "Two" } }]);
    assert.equal(run.code, 1);
    assert.match(run.why, /nothing was pressed: <div data-help="top-bar"> got the press/);
    assert.deepEqual(fixture.writes, []);
  });
  test("the target goes as the press starts: what comes out from under it isn't worked", async () => {
    const swapped = await press("/swaps?down", [{ click: "#it" }]);
    assert.match(swapped.why, /the press was stopped halfway: it would have gone to <body>/);
    const card = await press("/card?goes", [{ click: "#star" }]);
    assert.match(card.why, /the press was stopped halfway: its release would have gone to <a id="card">/);
    assert.deepEqual(fixture.writes, []);
  });
  test("control: a list that opens over the button as the press starts is an ordinary press", async () => {
    const run = await press("/swaps?list", [{ click: "#it" }]);
    assert.equal(run.code, 0, run.why);
    assert.deepEqual(pressed(), ["opened"]);
  });
  test("a press that no document has heard of is not taken for a press of the target", async () => {
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage();
      await page.setContent("<button>Save</button>");
      const button = await page.locator("button").elementHandle();
      assert.ok(button);
      const unheard = { frames: () => page.frames(), mouse: { down: async () => {}, up: async () => {} } } as unknown as Page;
      assert.equal(await pressOnly(unheard, button as ElementHandle<Element>), "the press never got to the target");
      const box = await button.boundingBox();
      await page.mouse.move((box?.x ?? 0) + 5, (box?.y ?? 0) + 5);
      assert.equal(await pressOnly(page, button as ElementHandle<Element>), null);
    } finally {
      await browser.close();
    }
  });
});

describe("press: Enter", { concurrency: false }, () => {
  test("it goes to the field that has the focus, and the film shows the page before and after", async () => {
    const run = await film(work, shotList(fixture.port), [sceneOf("/states", [{ hold: 0.2, say: true }, { type: "UT", into: "#state" }, { press: "Enter", say: true }])], { bundle: bundleOf(1, "Press Enter.") });
    assert.equal(run.code, 0, run.why);
    assert.deepEqual(pressed(), ["added-UT"]);
    const { frames, cues } = sceneFile(work);
    const file = (i: number) => sha(join(work, SLUG, "scene-1", frames.at(i)?.file ?? ""));
    assert.notEqual(file(-1), file(-2), "the field is empty again in the last picture");
    // "Press Enter." is up on the picture before the key, not after it.
    const beforeKey = frames.slice(0, -1).reduce((t, f) => t + f.ms, 0);
    assert.equal(cues[1]?.text, "Press Enter.");
    assert.ok((cues[1]?.startMs ?? Infinity) < beforeKey, `${cues[1]?.startMs} < ${beforeKey}`);
  });
  test("it goes to a field inside an iframe", async () => {
    const run = await press("/states", [{ frame: "Box", type: "ID", into: { role: "textbox", name: "State" } }, { press: "Enter" }]);
    assert.equal(run.code, 0, run.why);
    assert.deepEqual(pressed(), ["inner-ID"]);
  });
  test("with the focus nowhere, or on something nobody types in, the step fails and says so", async () => {
    const nowhere = await press("/states", [{ press: "Enter" }]);
    assert.match(nowhere.why, /Enter was not pressed: nothing has the focus/);
    const button = await press("/states", [{ click: "#other" }, { press: "Enter" }]);
    assert.match(button.why, /Enter was not pressed: <button id="other"> has the focus, not a field/);
    assert.deepEqual(fixture.writes, []);
  });
  test("a field that is read-only isn't one a person types in; control: editable text is (HA-1945)", async () => {
    for (const id of ["it", "locked"]) {
      const run = await press("/typed", [{ click: `#${id}` }, { press: "Enter" }]);
      assert.match(run.why, new RegExp(`Enter was not pressed: <(?:input|textarea) id="${id}"> has the focus, not a field`));
    }
    assert.deepEqual(fixture.writes, []);
    const text = await press("/typed", [{ click: "#edit" }, { press: "Enter" }]);
    assert.equal(text.code, 0, text.why);
    assert.deepEqual(pressed(), ["enter"]);
  });
});

describe("a step that fails leaves a covered picture and the page's words", { concurrency: false }, () => {
  const kept = (ext: string) => join(work, SLUG, `failed-step-1.${ext}`);
  const failing = (path: string, mask: string[]) => press(path, [{ hold: 0.2 }, { press: "Enter" }], { mask });
  test("the figures are in neither: two runs whose figures differ leave the same picture and the same words", async () => {
    const one = await failing("/", []);
    assert.equal(one.code, 1);
    assert.ok(one.lines.some((l) => l.startsWith(`LOOK step 1: ${kept("png")}`)), one.lines.join("\n"));
    const words = readFileSync(kept("txt"), "utf8");
    assert.match(words, /Save changes/);
    assert.match(words, /\[covered\]/);
    const first = [sha(kept("png")), words];
    Object.assign(fixture.state, { rate: "7.875%", date: "Jan 03", time: "4:12 PM", count: "97 quotes" });
    await failing("/", []);
    assert.deepEqual([sha(kept("png")), readFileSync(kept("txt"), "utf8")], first);
    for (const figure of ["6.125%", "7.875%", "Dec 10", "Jan 03", "quotes"]) assert.doesNotMatch(words, new RegExp(figure));
    // Beside the scenes: no picture that could end up in the video.
    assert.deepEqual(readdirSync(join(work, SLUG)).sort(), ["failed-step-1.png", "failed-step-1.txt"]);
  });
  test("what only the scene's own mask names is covered in both; control: without that mask the words give it", async () => {
    await failing("/home-card", ["[data-home-newest] time"]);
    assert.doesNotMatch(readFileSync(kept("txt"), "utf8"), /Dec 1, 2026/);
    await failing("/home-card", []);
    assert.match(readFileSync(kept("txt"), "utf8"), /Dec 1, 2026/);
  });
  test("a page that can't be covered leaves neither, and the run says why", async () => {
    const run = await failing("/preview", []);
    assert.match(run.lines.join("\n"), /LOOK step 1: no picture of the page was kept \(the iframe "Preview" holds 1 data-help-mask element/);
    assert.equal(existsSync(kept("png")) || existsSync(kept("txt")), false);
  });
  test("what fields hold is not among the words, neither what they start with nor what was typed (HA-1943)", async () => {
    const run = await press("/typed", [{ type: "TypedWords", into: "#area" }, { click: "#it" }, { press: "Enter" }]);
    assert.match(run.why, /has the focus/);
    assert.equal(readFileSync(kept("txt"), "utf8"), "Notes\n");
    await press("/typed", [{ type: "TypedWords", into: "#edit" }, { click: "#it" }, { press: "Enter" }]);
    assert.equal(readFileSync(kept("txt"), "utf8"), "Notes\n");
  });
  for (const [what, path, mask, says] of [
    ["control: one that is seen gives its words", "/framed", [], /^Above\n\nIn the frame [^\n]*:\nFrameWords\n$/],
    ["one that is covered gives [covered]", "/framed", ["#preview"], /^Above\n\nIn the frame [^\n]*:\n\[covered\]\n$/],
    ["one in a box that is covered, too", "/framed", ["#box"], /^Above\n\nIn the frame [^\n]*:\n\[covered\]\n$/],
    ["one in a hidden box gives nothing", "/framed?hidden", [], /^Above\n$/],
    ["one in a see-through box gives nothing", "/framed?clear", [], /^Above\n$/],
  ] as const) {
    test(`a frame's words (HA-1942): ${what}`, async () => {
      const run = await press(path, [{ press: "Enter" }], { mask: [...mask], maskFrames: ["Preview"] });
      assert.match(run.why, /nothing has the focus/);
      assert.match(readFileSync(kept("txt"), "utf8"), says, run.lines.join("\n"));
    });
  }
  test("a frame in a frame that is covered or hidden gives no words either (HA-1942)", async () => {
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage();
      await page.setContent(`<div id="box"><iframe srcdoc="<p>Outer</p><iframe srcdoc='<p>InnerWords</p>'></iframe>"></iframe></div>`);
      await page.frameLocator("iframe").frameLocator("iframe").locator("p").waitFor();
      const inner = page.frames().filter((f) => f.parentFrame()?.parentFrame());
      assert.match(await maskedWords(page, inner), /InnerWords/);
      await page.locator("#box").evaluate((el) => el.setAttribute("data-help-mask", "x"));
      assert.match(await maskedWords(page, inner), /:\n\[covered\]\n$/);
      await page.locator("#box").evaluate((el) => el.setAttribute("style", "display:none"));
      assert.equal(await maskedWords(page, inner), "\n");
    } finally {
      await browser.close();
    }
  });
  test("the old picture goes before anything can end the step: a step that can't continue, a browser that doesn't start (HA-1949)", async () => {
    mkdirSync(join(work, SLUG));
    const old = () => ["png", "txt"].map((ext) => join(work, SLUG, `failed-step-2.${ext}`));
    const scenes = [sceneOf("/", [{ hold: 0.2 }]), sceneOf("/", [{ hold: 0.2 }], { step: 2, continues: true })];
    for (const [over, why] of [[{ step: 2 }, /it continues step 1, which was not recorded/], [{ launch: () => Promise.reject(new Error("not today")) }, /Chromium did not start/]] as const) {
      for (const f of old()) writeFileSync(f, "old");
      const run = await film(work, shotList(fixture.port), scenes, over);
      assert.match(run.lines.join("\n"), why);
      assert.deepEqual(old().filter(existsSync), []);
    }
  });
  test("a step that is filmed after all takes the old picture away", async () => {
    await failing("/", []);
    assert.equal(existsSync(kept("png")), true);
    assert.equal((await press("/", [{ hold: 0.2 }])).code, 0);
    assert.deepEqual(readdirSync(join(work, SLUG)), ["scene-1"]);
  });
});
