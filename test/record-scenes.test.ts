/**
 * Prompt 479: what a scene of a video can do beside pressing and typing: give its page made-up answers, pick a .csv, move a slider, and
 * (for a whole video) show what the pictures hide. Real Chromium against the fixture app, filmed from "its own local demo". The app
 * counts every write that reaches it.
 */
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, afterEach, beforeEach, describe, test } from "node:test";
import type { Page } from "playwright";
import { validateVideoList, type HelpVideoAction, type HelpVideoScene, type RecordOptions } from "../scripts/record-core.js";
import type { SceneAnswer } from "../scripts/record-answers.js";
import type { HelpShotList } from "../src/types.js";
import { startFixture, type Fixture } from "./fixture-app/server.js";
import { bundleOf, film, sceneFile, sceneOf, sha, shotList, SLUG, underPicture } from "./record-kit.js";

let app: Fixture;
let demo: { server: Server; port: number };
let work: string;
let sessions: string;
const folders: string[] = [];
beforeEach(async () => {
  app = await startFixture({ persona: null });
  work = mkdtempSync(join(tmpdir(), "help-scenes-"));
  sessions = mkdtempSync(join(tmpdir(), "help-scenes-in-"));
  folders.push(work, sessions);
  const server = createServer((_req, res) => {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ helpShoot: { kind: "local", database: "fixture_help_demo", nodeEnv: "development", appPort: app.port } }));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  demo = { server, port: (server.address() as AddressInfo).port };
  writeFileSync(join(sessions, "session-owner.json"), JSON.stringify({ cookies: [{ name: "fixture_persona", value: "owner", domain: "localhost", path: "/", expires: Math.floor(Date.now() / 1000) + 3600, httpOnly: true, secure: false, sameSite: "Lax" }], origins: [] }));
});
afterEach(async () => {
  demo.server.closeAllConnections();
  await Promise.all([app.close(), new Promise((resolve) => demo.server.close(resolve))]);
});
after(() => {
  for (const f of folders) rmSync(f, { recursive: true, force: true });
});

const local = (over: Record<string, unknown> = {}): HelpShotList => shotList(app.port, { baseUrl: "http://localhost", modeProbePath: "/help-shoot-mode", localRun: { answerPort: demo.port }, personas: { officer: "owner" }, ...over });
/** Films scenes of a page made of this HTML. */
const run = (html: string, scenes: HelpVideoScene[], over: Partial<RecordOptions> = {}, list = local()) => {
  app.pages["/own"] = html;
  return film(work, list, scenes, { sessions, ...over });
};
const own = (actions: HelpVideoAction[], over: Partial<HelpVideoScene> = {}): HelpVideoScene => sceneOf("/own", actions, over);
const checked = (scenes: unknown[], plan: Record<string, unknown> = {}, list = local()) => validateVideoList({ app: "fixture", videos: [{ article: SLUG, scenes, ...plan }] }, list, () => scenes.length);
const errorsOf = (r: ReturnType<typeof checked>): string => (r.ok ? "" : r.errors.join("\n"));

const ASKS = `<script>async function ask(method, path) { const r = await fetch(path, { method, ...(method === "GET" ? {} : { body: "{}" }) }).catch(() => null); const said = r === null ? "nothing" : r.status === 200 ? (await r.json()).said : r.status; document.getElementById("said").textContent += " " + method + "=" + said; }</script><p id="said"></p>`;
const button = (js: string, id = "go"): string => `<button type="button" id="${id}" style="min-height:44px" onclick="${js.replace(/"/g, "&quot;")}">Go</button>`;
const answer = (method: SceneAnswer["method"], said: string, over: Partial<SceneAnswer> = {}): SceneAnswer => ({ method, path: "/api/made-up", times: 1, body: { said }, ...over });
const GO: HelpVideoAction[] = [{ click: "#go" }];

describe("made-up answers", { concurrency: false }, () => {
  test("GET, POST, PUT and PATCH to one path each get their own, and the app is asked for none of them", async () => {
    const asked = app.asked;
    const r = await run(`${ASKS}${button(`ask("GET", "/api/made-up").then(() => ask("POST", "/api/made-up")).then(() => ask("PUT", "/api/made-up")).then(() => ask("PATCH", "/api/made-up"))`)}`, [
      own(GO, { answers: [answer("PATCH", "d"), answer("GET", "a"), answer("PUT", "c"), answer("POST", "b")], shown: "#said:text-is(' GET=a POST=b PUT=c PATCH=d')" }),
    ]);
    assert.equal(r.code, 0, r.lines.join("\n"));
    assert.deepEqual(app.writes, []);
    assert.equal(app.asked - asked, 1, "only the page itself was asked for");
    assert.deepEqual(r.allowed, []);
    assert.deepEqual((sceneFile(work) as unknown as { answered: string[] }).answered, ["GET /api/made-up", "POST /api/made-up", "PUT /api/made-up", "PATCH /api/made-up"]);
  });
  test("several to the same request are given in their order, each as often as the scene says", async () => {
    const r = await run(`${ASKS}${button(`ask("GET", "/api/made-up").then(() => ask("GET", "/api/made-up")).then(() => ask("GET", "/api/made-up"))`)}`, [own([...GO, { waitFor: "#said:text-is(' GET=waiting GET=waiting GET=done')" }], { answers: [answer("GET", "waiting", { times: 2 }), answer("GET", "done")], shown: "#said" })]);
    assert.equal(r.code, 0, r.lines.join("\n"));
  });
  test("a picture: the page that shows an uploaded photo gets one from this repository", async () => {
    mkdirSync(join(work, "repo", "shots", "fixtures"), { recursive: true });
    writeFileSync(join(work, "repo", "shots", "fixtures", "photo.jpg"), readFileSync("shots/fixtures/demo-megan-photo.jpg"));
    const r = await run(`${button(`document.getElementById("it").src = "/api/stored/photo.jpg"`)}<img id="it" alt="You" onload="this.classList.add('seen')" onerror="tell('broken')">`, [own([...GO, { waitFor: "#it.seen" }], { answers: [{ method: "GET", path: "/api/stored/photo.jpg", times: 1, file: "shots/fixtures/photo.jpg" }], shown: "#it.seen" })]);
    assert.equal(r.code, 0, r.lines.join("\n"));
  });
  for (const [what, js, answers, why, writes] of [
    ["an answer the page never asks for", `void 0`, [answer("POST", "a")], /never asked for the made-up answer to POST \/api\/made-up/, []],
    ["one asked for less often than the scene says", `ask("POST", "/api/made-up")`, [answer("POST", "a", { times: 2 })], /asked for the made-up answer to POST \/api\/made-up 1 of 2 times/, []],
    ["one asked for more often: the app isn't asked in its place", `ask("POST", "/api/made-up").then(() => ask("POST", "/api/made-up"))`, [answer("POST", "a")], /asked for POST \/api\/made-up more often than the scene answers it/, []],
    ["the same path by another method is not answered", `ask("PUT", "/api/save")`, [answer("POST", "a", { path: "/api/save" })], /never asked for/, ["PUT /api/save"]],
    ["a longer path is not answered", `ask("POST", "/api/save/more")`, [answer("POST", "a", { path: "/api/save" })], /never asked for/, ["POST /api/save/more"]],
    ["the same path with a query is not answered", `ask("POST", "/api/save?x=1")`, [answer("POST", "a", { path: "/api/save" })], /never asked for/, ["POST /api/save"]],
  ] as [string, string, SceneAnswer[], RegExp, string[]][]) {
    test(`${what}: the scene fails`, async () => {
      const r = await run(`${ASKS}${button(js)}`, [own(GO, { answers, shown: "#said" })]);
      assert.equal(r.code, 1);
      assert.match(r.why, why);
      assert.deepEqual(app.writes, writes);
    });
  }
  test("another address with the same path is not answered, and is stopped as ever", async () => {
    const r = await run(`${ASKS}${button(`ask("POST", "http://192.0.2.1/api/made-up")`)}`, [own(GO, { answers: [answer("POST", "a")], shown: "#said" })]);
    assert.match(r.why, /never asked for/);
    assert.ok(r.lines.some((l) => l.startsWith("ABORTED POST http://192.0.2.1/api/made-up")), r.lines.join("\n"));
  });
  test("a page the browser goes to is never made up", async () => {
    const r = await run(button(`location.href = "/api/made-up"`), [own(GO, { answers: [answer("GET", "a")], shown: "body" })]);
    assert.equal(r.code, 1);
    assert.ok(!r.lines.some((l) => l.startsWith("ANSWERED")), r.lines.join("\n"));
  });
  test("a request the scene doesn't name reaches the demo, or is stopped, as it always was", async () => {
    const page = `${ASKS}${button(`ask("POST", "/api/made-up").then(() => ask("POST", "/api/save"))`)}`;
    const over = { answers: [answer("POST", "a")], shown: "#said:has-text('POST=a')" };
    assert.equal((await run(page, [own(GO, over)])).code, 0);
    assert.deepEqual(app.writes, ["POST /api/save"]);
    const { writes: _, ...fenced } = own(GO, over);
    assert.match((await run(page, [fenced])).why, /tried to write \(POST .*\/api\/save\), which the fence aborted/);
    assert.deepEqual(app.writes, ["POST /api/save"]);
  });
  test("what the screen contradicts is refused (R-131): it says saved, reads again, and takes it back", async () => {
    const r = await run(`<p id="said">Not saved</p>${button(`fetch("/api/made-up", { method: "POST" }).then(() => { said.textContent = "Saved"; return fetch("/api/slow?ms=300"); }).then((r) => r.text()).then(() => { said.textContent = "Not saved"; })`)}`, [own(GO, { answers: [answer("POST", "a")], shown: "#said:text-is('Saved')" })]);
    assert.match(r.why, /the page doesn't show #said:text-is\('Saved'\) at the end of the step.*contradicts/);
  });
  describe("`shown` is judged on the last picture (HA-1993)", { concurrency: false }, () => {
    /** A page that says Saved in #status once it has its answer: `after` ms later, drawn as `css` says, in `box`. */
    const saves = (css = "", after = 0, box = ["", ""]): string =>
      `<body style="margin:0">${button(`fetch("/api/made-up", { method: "POST" }).then(() => setTimeout(() => { document.querySelector("#status[hidden]").hidden = false; }, ${after}))`)}${box[0]}<div id="status" hidden style="width:200px;height:60px;background:#0f0;${css}">Saved</div>${box[1]}`;
    const OVER = { answers: [answer("POST", "a")], shown: "#status" };
    const WAITS: HelpVideoAction[] = [...GO, { waitFor: "#status" }, { hold: 0.2 }];
    for (const [what, page] of [
      ["it comes after the last picture, and the scene waits for it", saves("", 2_500)],
      ["it is see-through", saves("opacity:0")],
      ["it is all but see-through", saves("opacity:0.05")],
      ["it is in a box that is see-through", saves("", 0, [`<div style="opacity:0">`, "</div>"])],
      ["it is below the view", saves("position:absolute;top:900px")],
      ["a box round it cuts it off", saves("margin-top:80px", 0, [`<div style="height:40px;overflow:hidden">`, "</div>"])],
    ] as const) {
      test(`${what}: the scene fails, and says to point at it`, async () => {
        const r = await run(page, [own(WAITS, OVER)]);
        assert.equal(r.code, 1, r.lines.join("\n"));
        assert.match(r.why, /the last picture of the step doesn't show #status.*point at it/);
      });
    }
    test("it keeps its place and is hidden: the scene fails", async () => {
      const r = await run(saves("visibility:hidden"), [own(GO, OVER)]);
      assert.match(r.why, /the page doesn't show #status at the end of the step/);
    });
    test("an earlier picture showed it, and the last one doesn't: the scene fails", async () => {
      const r = await run(`${saves()}${button(`document.getElementById("status").style.opacity = 0`, "next")}`, [own([...GO, { point: "#status" }, { click: "#next" }], OVER)]);
      assert.match(r.why, /the last picture of the step doesn't show #status/);
    });
    const looks = (now: number, then: number) => (page: Page) =>
      page.evaluate(([a, b]) => {
        const it = document.getElementById("status")!;
        it.style.opacity = String(a);
        if (a !== b) setTimeout(() => (it.style.opacity = String(b)), 300);
      }, [now, then] as const);
    const nothing = async (): Promise<void> => {};
    for (const [what, css, launch] of [
      ["it goes just as the last picture is taken", "", underPicture(looks(0, 1), nothing)],
      ["it comes just after the last picture", "opacity:0", underPicture(nothing, looks(1, 0))],
    ] as const) {
      test(`${what}: the scene fails`, async () => {
        const r = await run(saves(css), [own(GO, OVER)], { launch });
        assert.match(r.why, /the last picture of the step doesn't show #status/);
      });
    }
    test("control: the same browser, and nothing changes under the picture", async () => {
      const r = await run(saves(), [own(GO, OVER)], { launch: underPicture(looks(1, 1), looks(1, 1)) });
      assert.equal(r.code, 0, r.lines.join("\n"));
    });
    for (const [what, page, actions] of [
      ["it is there when the press is done", saves(), GO],
      ["it comes late, and the pointer goes to it", saves("", 2_500), [...GO, { waitFor: "#status" }, { point: "#status" }]],
      ["it is partly past the edge of the view", saves("position:absolute;top:280px"), WAITS],
      ["it is below the view, and the pointer goes to it", saves("position:absolute;top:900px"), [...GO, { waitFor: "#status" }, { point: "#status" }]],
      ["a second one like it can be seen", saves("", 0, [`<div id="status" style="opacity:0">Saved</div>`, ""]), GO],
      ["the picture shows it, and it goes away after that", `${saves()}<script>new MutationObserver(() => setTimeout(() => { document.getElementById("status").hidden = true; document.body.insertAdjacentHTML("beforeend", "<p id='gone'>Go on</p>"); }, 2500)).observe(document.getElementById("status"), { attributes: true, attributeFilter: ["hidden"] })</script>`, [...GO, { waitFor: "#gone" }]],
    ] as [string, string, HelpVideoAction[]][]) {
      test(`control: ${what}`, async () => {
        const r = await run(page, [own(actions, OVER)]);
        assert.equal(r.code, 0, r.lines.join("\n"));
      });
    }
  });
  test("a scene that goes on has its own answers, not the ones of the scene before", async () => {
    const page = `${ASKS}${button(`ask("POST", "/api/made-up")`)}`;
    const first = own(GO, { answers: [answer("POST", "one")], shown: "#said:text-is(' POST=one')" });
    const good = await run(page, [first, own(GO, { step: 2, continues: true, answers: [answer("POST", "two")], shown: "#said:text-is(' POST=one POST=two')" })]);
    assert.equal(good.code, 0, good.lines.join("\n"));
    assert.deepEqual(app.writes, []);
    const none = await run(page, [first, own(GO, { step: 2, continues: true })]);
    assert.equal(none.code, 0, none.lines.join("\n"));
    assert.deepEqual(app.writes, ["POST /api/made-up"]);
  });
  test("what a plan may not say", () => {
    const say = (over: Record<string, unknown>, list?: HelpShotList) => errorsOf(checked([own([{ hold: 1, poster: true }], over as Partial<HelpVideoScene>)], {}, list));
    assert.equal(say({ answers: [answer("PATCH", "a")], shown: "#x" }), "", "control: a good one");
    assert.match(say({ answers: [answer("POST", "a")] }), /answers and shown go together/);
    assert.match(say({ shown: "#x" }), /answers and shown go together/);
    assert.match(say({ answers: [answer("POST", "a")], shown: "#x" }, shotList(app.port)), /answers is for an app filmed from its own local demo/);
    assert.match(say({ answers: [], shown: "#x" }), /answers must be a non-empty list/);
    for (const bad of [{ method: "DELETE" }, { path: "/settings" }, { path: "/api/../settings" }, { path: "/api/x?y=1" }, { path: "http://localhost/api/x" }, { times: 0 }, { times: 1.5 }, { times: 21 }, { times: undefined }, { body: "a" }, { status: 500 }, { file: "shots/a.jpg" }, { body: undefined, file: "shots/a.jpg", method: "POST" }, { body: undefined, file: "../a.jpg", method: "GET" }]) {
      const a = Object.fromEntries(Object.entries({ ...answer("POST", "a"), ...bad }).filter(([, v]) => v !== undefined));
      assert.match(say({ answers: [a], shown: "#x" }), /answers\[0\] must be \{ method/, JSON.stringify(bad));
    }
  });
});

describe("a .csv is picked as a picture is", { concurrency: false }, () => {
  test("control: the page reads its rows, and an upload carries them to the demo", async () => {
    mkdirSync(join(work, "repo", "shots", "fixtures"), { recursive: true });
    const rows = "First Name,Last Name\r\nIda,Quist\r\n";
    writeFileSync(join(work, "repo", "shots", "fixtures", "demo-borrowers.csv"), rows);
    const page = `${button("f.click()")}<input id="f" type="file" accept=".csv" hidden onchange="this.files[0].text().then(function (t) { rows.textContent = t.split(/\\r\\n/)[1]; }); var d = new FormData(); d.append('file', this.files[0]); fetch('/api/upload', { method: 'POST', body: d })"><p id="rows"></p>`;
    const r = await run(page, [own([{ upload: "shots/fixtures/demo-borrowers.csv", into: "#go" }, { waitFor: "#rows:text-is('Ida,Quist')" }])]);
    assert.equal(r.code, 0, r.lines.join("\n"));
    assert.ok(app.uploads[0]?.includes(rows), "the rows reached the demo");
  });
  test("a plan may name a .csv in shots/, and no other kind of table", () => {
    const say = (upload: string): string => errorsOf(checked([own([{ upload, into: "#go", poster: true }])]));
    assert.equal(say("shots/fixtures/demo-borrowers.csv"), "");
    for (const bad of ["shots/fixtures/a.xlsx", "fixtures/a.csv", "shots/../a.csv", "shots/a.csv.exe"]) assert.match(say(bad), /must be one of/, bad);
  });
});

describe("a slider is dragged to a value", { concurrency: false }, () => {
  const heard = (attrs = "", css = ""): string => `<input id="zoom" type="range" min="1" max="3" step="0.05" value="1" aria-label="Zoom level" style="position:absolute;left:60px;top:80px;width:220px;margin:0;${css}" ${attrs} onpointerdown="tell('down')" onchange="tell('let-go-at-' + this.value)" oninput="if (!event.isTrusted) tell('not-by-hand'); n.textContent = this.value"><p id="n"></p>`;
  const pressed = (): string[] => app.writes.map((w) => w.replace("POST /api/pressed/", ""));
  for (const [what, to, attrs] of [
    ["up", 1.5, ""],
    ["to its end", 3, ""],
    ["down again", 1.35, `value="2.4"`],
  ] as const) {
    test(`${what}: one press, every value on the way heard, and it is let go there`, async () => {
      const r = await run(heard().replace(`value="1"`, attrs || `value="1"`), [own([{ slide: "#zoom", to }, { waitFor: `#n:text-is("${to}")` }])]);
      assert.equal(r.code, 0, r.lines.join("\n"));
      assert.deepEqual(pressed(), ["down", `let-go-at-${to}`]);
    });
  }
  test("the film shows the knob on its way", async () => {
    const page = heard();
    const still = await run(page, [own([{ point: "#zoom" }])]);
    assert.equal(still.code, 0, still.why);
    const before = sceneFile(work).frames.length;
    const r = await run(page, [own([{ slide: "#zoom", to: 3 }])]);
    assert.equal(r.code, 0, r.why);
    const frames = sceneFile(work).frames;
    assert.ok(new Set(frames.map((f) => sha(join(work, SLUG, "scene-1", f.file)))).size >= 12, `${frames.length} frames, ${before} without a drag`);
  });
  test("as React keeps its value: the window that crops a photo grows with it", async () => {
    const page = `<div id="root"></div>`;
    const { buildSync } = await import("esbuild");
    const js = buildSync({ stdin: { contents: `import * as React from "react"; import { createRoot } from "react-dom/client"; function App() { const [zoom, setZoom] = React.useState(1); return <div role="dialog" aria-label="Crop image"><input type="range" min={1} max={3} step={0.05} value={zoom} aria-label="Zoom level" style={{ width: 300 }} onChange={(e) => setZoom(Math.max(1, Math.min(3, Number(e.target.value))))} /><p id="z">{zoom}</p></div>; } createRoot(document.getElementById("root")).render(<App />);`, loader: "jsx", resolveDir: process.cwd() }, bundle: true, write: false, format: "iife", minify: true, define: { "process.env.NODE_ENV": '"production"' } }).outputFiles[0]!.text;
    const r = await run(`${page}<script>${js.replace(/<\/script/g, "<\\/script")}</script>`, [own([{ slide: "[aria-label='Zoom level']", to: 1.8 }, { waitFor: `#z:text-is("1.8")` }])]);
    assert.equal(r.code, 0, r.lines.join("\n"));
  });
  for (const [what, html, to, why] of [
    ["a value it doesn't reach", heard(), 4, /the slider goes from 1 to 3/],
    ["a value between its steps", heard(), 1.52, /the slider goes by 0\.05 from 1/],
    ["one that is switched off", heard("disabled"), 2, /the slider is switched off/],
    ["one that runs the other way", heard("", "direction:rtl"), 2, /doesn't run from left to right/],
    ["something else", `<div id="zoom">Zoom</div>`, 2, /not a slider the browser draws/],
    ["one the page puts back", heard("", "").replace("onchange=\"", "onchange=\"this.value = 1; "), 2, /the slider is on 1 after it was dragged to 2/],
    ["one under a bar", `${heard()}<div data-help="bar" style="position:fixed;inset:0 0 auto 0;height:200px;background:#fff;z-index:2"></div>`, 2, /nothing was pressed: <div data-help="bar">/],
  ] as [string, string, number, RegExp][]) {
    test(`${what}: the scene fails`, async () => {
      const r = await run(html, [own([{ slide: "#zoom", to }])]);
      assert.equal(r.code, 1);
      assert.match(r.why, why);
    });
  }
  test("a plan names the slider and a number, in a scene that does the step", () => {
    const say = (a: unknown, over: Partial<HelpVideoScene> = {}): string => errorsOf(checked([own([a as HelpVideoAction, { hold: 1, poster: true }], over)]));
    assert.equal(say({ slide: "#zoom", to: 1.5 }), "");
    for (const bad of [{ slide: "#zoom" }, { slide: "", to: 1 }, { slide: "#zoom", to: "1" }, { slide: "#zoom", to: NaN }]) assert.match(say(bad), /must be one of/);
    assert.match(say({ slide: "#zoom", to: 1.5 }, { writes: undefined }), /needs writes: "local"/);
  });
});

describe("one video shows what the pictures hide", { concurrency: false }, () => {
  const GUIDE = "aside[aria-label='Setup guide']";
  const page = `<aside aria-label="Setup guide" style="width:200px;height:120px;background:#0f0">Next: your photo</aside><div class="dev" style="width:200px;height:60px;background:#f0f">Dev tools</div>`;
  const list = () => local({ hide: [".dev", GUIDE] });
  const pictureOf = async (over: Record<string, unknown> = {}, html = page): Promise<string> => {
    const videos = { app: "fixture", videos: [{ article: SLUG, scenes: [own([{ hold: 0.2 }])], ...over }] };
    const r = await run(html, videos.videos[0]!.scenes, { videos }, list());
    assert.equal(r.code, 0, r.lines.join("\n"));
    return sha(join(work, SLUG, "scene-1", "f-0001.png"));
  };
  test("the guide shows, the rest stays hidden, and the next video hides both", async () => {
    const blank = page.replace(/background:#0f0|background:#f0f|Next: your photo|Dev tools/g, "");
    const hidden = await pictureOf();
    assert.equal(hidden, await pictureOf({}, blank), "control: the list hides both");
    const shown = await pictureOf({ unhide: [GUIDE] });
    assert.notEqual(shown, hidden);
    assert.equal(shown, await pictureOf({ unhide: [GUIDE] }, page.replace(/background:#f0f|Dev tools/g, "")), "the other thing on the list is still hidden");
    assert.equal(await pictureOf(), hidden);
  });
  test("a plan may only name what the list hides", () => {
    const say = (unhide: unknown): string => errorsOf(checked([own([{ hold: 1, poster: true }])], { unhide }, list()));
    assert.equal(say([GUIDE]), "");
    for (const bad of [[], ["aside"], GUIDE, [GUIDE, ".other"]]) assert.match(say(bad), /unhide must be a non-empty list of selectors, each as the shot list's hide has it/);
  });
});

test("control: a plan without any of these is as good as before", () => {
  assert.equal(errorsOf(checked([own([{ hold: 1, poster: true }])])), "");
  assert.equal(existsSync(join(work, SLUG)), false);
  assert.equal(bundleOf().articles.length, 1);
});
