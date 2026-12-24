/**
 * Prompt 479: one video filmed from more than one of our own demos. Two fixture apps stand for Rallyroo and Home Scout, each with the
 * process that answers for it; a third stands for an app shown inside the first at /apps/<name>, with the socket its demo's run listens on.
 */
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { createServer as createSocket, type AddressInfo, type Server as SocketServer } from "node:net";
import { join } from "node:path";
import { after, afterEach, beforeEach, describe, test } from "node:test";
import type { Page } from "playwright";
import { validateVideoList, type HelpVideoAction, type HelpVideoScene, type RecordOptions } from "../scripts/record-core.js";
import type { DemoTable } from "../scripts/record-demos.js";
import type { HelpShotList } from "../src/types.js";
import { startFixture, type Fixture } from "./fixture-app/server.js";
import { film, sceneFile, sceneOf, shotList, SLUG, underPicture } from "./record-kit.js";

interface Stand {
  app: Fixture;
  mode: Server;
  says: Record<string, unknown>;
  modePort: number;
  sessions: string;
}
let main: Stand;
let scout: Stand;
let inside: { http: Server; port: number; app: string; run: SocketServer; word: string; asked: string[]; folder: string };
let work: string;
const folders: string[] = [];
const folder = (): string => {
  const d = mkdtempSync("/tmp/hd-"); // short: a socket's path may be 103 letters
  folders.push(d);
  return d;
};
const portOf = async (s: Server): Promise<number> => {
  await new Promise<void>((resolve) => s.listen(0, "127.0.0.1", resolve));
  return (s.address() as AddressInfo).port;
};
async function stand(database: string): Promise<Stand> {
  const app = await startFixture({ persona: null });
  const it: Stand = { app, says: { kind: "local", database, nodeEnv: "development", appPort: app.port }, modePort: 0, sessions: folder(), mode: createServer((_q, res) => res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify({ helpShoot: it.says }))) };
  it.modePort = await portOf(it.mode);
  return it;
}
const signIn = (s: Stand, persona: string): void => writeFileSync(join(s.sessions, `session-${persona}.json`), JSON.stringify({ cookies: [{ name: "fixture_persona", value: persona, domain: "localhost", path: "/", expires: Math.floor(Date.now() / 1000) + 3600, httpOnly: true, secure: false, sameSite: "Lax" }], origins: [] }));

beforeEach(async () => {
  work = folder();
  main = await stand("fixture_help_demo");
  scout = await stand("scout_help_demo");
  signIn(main, "owner");
  signIn(scout, "neighbor");
  const run = createSocket((s) => {
    s.on("error", () => undefined);
    s.once("data", (w) => (inside.asked.push(String(w).trim()), s.end(`${inside.word}\n`)));
  });
  inside = { http: createServer((_q, res) => res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify({ status: "healthy", app: inside.app }))), port: 0, app: "harvest", run, word: "ready", asked: [], folder: folder() };
  inside.port = await portOf(inside.http);
  await new Promise<void>((resolve) => run.listen(join(inside.folder, "run.sock"), resolve));
  main.app.pages["/apps/harvest/people"] = `<button type="button" id="save" onclick="tell('harvest')">Save</button>`;
  main.app.pages["/apps/harvester"] = "<p>Another page</p>";
  main.app.pages["/framed-harvest"] = `<iframe title="Box" src="/apps/harvest/people"></iframe>`;
  main.app.pages["/to-harvest"] = `<a id="go" href="/apps/harvest/people">Upload borrowers</a>`;
});
afterEach(async () => {
  for (const s of [main.mode, scout.mode, inside.http]) s.closeAllConnections();
  await Promise.all([main.app.close(), scout.app.close(), ...[main.mode, scout.mode, inside.http, inside.run].map((s) => new Promise((resolve) => (s.listening ? s.close(resolve) : resolve(null))))]);
});
after(() => {
  for (const f of folders) rmSync(f, { recursive: true, force: true });
});

const list = (over: Record<string, unknown> = {}): HelpShotList => shotList(main.app.port, { baseUrl: "http://localhost", modeProbePath: "/help-shoot-mode", localRun: { answerPort: main.modePort }, personas: { officer: "owner" }, ...over });
const scoutList = (over: Record<string, unknown> = {}): HelpShotList => shotList(scout.app.port, { baseUrl: "http://localhost", modeProbePath: "/help-shoot-mode", localRun: { answerPort: scout.modePort, servedBy: "scout" }, personas: { homeowner: "neighbor" }, ...over });
const table = (): DemoTable => ({ scout: { ownList: true }, harvest: { insideOnPort: inside.port } });
const run = (scenes: HelpVideoScene[], over: Partial<RecordOptions> = {}, demos: RecordOptions["demos"] = {}) =>
  film(work, list(), scenes, { sessions: main.sessions, ...over, demos: { table: table(), lists: { scout: scoutList() }, folders: { scout: scout.sessions, harvest: inside.folder }, ...demos } });
const signedInAs = (who: string): HelpVideoAction[] => [{ waitFor: `#status:text-is("${who}")` }, { hold: 0.2 }];
const ours = (over: Partial<HelpVideoScene> = {}): HelpVideoScene => sceneOf("/", signedInAs("owner"), { demo: "fixture", ...over });
const scouts = (over: Partial<HelpVideoScene> = {}): HelpVideoScene => sceneOf("/", signedInAs("neighbor"), { step: 2, demo: "scout", persona: "homeowner", ...over });
const harvests = (over: Partial<HelpVideoScene> = {}): HelpVideoScene => sceneOf("/apps/harvest/people", [{ click: "#save" }], { step: 3, demo: "harvest", ...over });

describe("one video, more than one of our own demos", { concurrency: false }, () => {
  test("each scene is drawn by the demo it names, with that demo's own person, and a save goes to that one alone", async () => {
    const r = await run([ours(), scouts({ actions: [...signedInAs("neighbor"), { click: "#save" }] }), harvests()]);
    assert.equal(r.code, 0, r.lines.join("\n"));
    assert.deepEqual(r.recorded, [1, 2, 3]);
    assert.deepEqual(scout.app.writes, ["POST /api/save"]);
    assert.deepEqual(main.app.writes, ["POST /api/pressed/harvest"]);
    assert.deepEqual(inside.asked, ["ready"]);
    assert.match(r.modeLine ?? "", /base=http:\/\/localhost:\d+ db=fixture_help_demo .* · scout base=http:\/\/localhost:\d+ db=scout_help_demo .* · harvest on 127\.0\.0\.1:\d+$/);
    for (const step of [1, 2, 3]) assert.ok(sceneFile(work, step).frames.length > 0);
  });
  test("control: a scene may go on from one demo into the one shown inside it, as a person does", async () => {
    const r = await run([ours({ path: "/to-harvest", actions: [{ point: "#go" }] }), harvests({ step: 2, path: "/to-harvest", continues: true, actions: [{ click: "#go" }, { click: "#save" }] })], {}, { folders: { harvest: inside.folder } });
    assert.equal(r.code, 0, r.lines.join("\n"));
  });
  test("control: with --step, only that step's demos are asked", async () => {
    scout.says = {};
    inside.word = "starting";
    const r = await run([ours(), scouts(), harvests()], { step: 1 });
    assert.equal(r.code, 0, r.lines.join("\n"));
    assert.deepEqual(inside.asked, []);
  });

  const cases: [string, () => { scenes?: HelpVideoScene[]; demos?: RecordOptions["demos"] } | void, RegExp][] = [
    ["the other demo is on another database", () => void (scout.says.database = "scout"), /the scout demo: .*does not name the database scout_help_demo/],
    ["the other demo has nobody signed in", () => void rmSync(join(scout.sessions, "session-neighbor.json")), /the scout demo: session-neighbor\.json: there is no sign-in file/],
    ["the other demo's folder isn't given", () => ({ demos: { folders: { harvest: inside.folder } } }), /the scout demo: --demo-scout <folder> must say where/],
    ["control: the first demo is on another database", () => void (main.says.database = "fixture"), /does not name the database fixture_help_demo/],
    ["the app inside has no run", () => void rmSync(join(inside.folder, "run.sock")), /the harvest demo: no run was started from that clone/],
    ["the app inside is not up yet", () => void (inside.word = "starting"), /the harvest demo: its run is not up yet/],
    ["something else is on its port", () => void (inside.app = "oven"), /the harvest demo: GET http:\/\/127\.0\.0\.1:\d+\/api\/health answered 200 and doesn't say it is harvest/],
    ["the app inside's folder isn't given", () => ({ demos: { folders: { scout: scout.sessions } } }), /the harvest demo: --demo-harvest <folder> must say where it writes to/],
    ["a folder is given for a demo nobody names", () => ({ scenes: [ours(), scouts()] }), /--demo-harvest is given, and no scene of this video names that demo/],
  ];
  for (const [what, arrange, why] of cases) {
    test(`${what}: refused before a browser opens`, async () => {
      const { scenes, demos } = arrange() ?? {};
      const r = await run(scenes ?? [ours(), scouts(), harvests()], { launch: () => Promise.reject(new Error("no browser may start")) }, demos);
      assert.match(r.refused ?? "", why);
      assert.deepEqual([main.app.asked, scout.app.asked, existsSync(join(work, SLUG))], [0, 0, false]);
    });
  }
  for (const [what, scene] of [
    ["a page of it", () => ours({ path: "/apps/harvest/people", actions: [{ hold: 0.2 }] })],
    ["an iframe of it", () => ours({ path: "/framed-harvest", actions: [{ hold: 0.2 }] })],
    ["a press that leads there", () => ours({ path: "/to-harvest", actions: [{ click: "#go" }] })],
  ] as [string, () => HelpVideoScene][]) {
    test(`a scene that doesn't name the app inside is not filmed there: ${what}`, async () => {
      const r = await run([scene()], {}, { folders: {} });
      assert.equal(r.code, 1);
      assert.match(r.why, /the page is harvest's \(\/apps\/harvest\), and the scene doesn't say demo: "harvest"/);
    });
  }
  describe("a page that goes there as the picture is taken (HA-1994)", { concurrency: false }, () => {
    /** Goes to `to` as the recorder first draws its pointer in `doc`: after the look at the address, and before the covers. */
    const turns = (to: string, doc = "document"): string =>
      `<h1>Rallyroo</h1><script>const watch = new MutationObserver(() => { watch.disconnect(); history.pushState({}, "", "${to}"); document.querySelector("h1").textContent = "People"; }); watch.observe(${doc}.documentElement, { childList: true });</script>`;
    for (const [what, page, framed] of [
      ["the page itself", turns("/apps/harvest/people"), null],
      ["an iframe in it", `<iframe title="Box" src="/turns-inside"></iframe>`, turns("/apps/harvest/people", "parent.document")],
    ] as const) {
      test(`${what}: the picture isn't kept, and the scene fails`, async () => {
        main.app.pages["/turns"] = page;
        if (framed !== null) main.app.pages["/turns-inside"] = framed;
        const r = await run([ours({ path: "/turns", actions: [{ hold: 0.2 }] })], {}, { folders: {} });
        assert.equal(r.code, 1, r.lines.join("\n"));
        assert.match(r.why, /the page is harvest's \(\/apps\/harvest\), and the scene doesn't say demo: "harvest"/);
        assert.equal(existsSync(join(work, SLUG, "failed-step-1.png")), false, "no picture of it is kept beside the scenes either");
      });
    }
    test("it is there under the picture, and gone from there right after it: the picture isn't kept", async () => {
      main.app.pages["/turns"] = `<h1>People</h1><script>history.replaceState({}, "", "/apps/harvest/people")</script>`;
      const back = (page: Page) => page.evaluate(() => history.replaceState({}, "", "/turns"));
      const r = await run([ours({ path: "/turns", actions: [{ hold: 0.2 }] })], { launch: underPicture(async () => {}, back) }, { folders: {} });
      assert.match(r.why, /the page is harvest's/);
    });
    test("control: it goes to another page of the demo that was asked", async () => {
      main.app.pages["/turns"] = turns("/leads");
      const r = await run([ours({ path: "/turns", actions: [{ hold: 0.2 }] })], {}, { folders: {} });
      assert.equal(r.code, 0, r.lines.join("\n"));
    });
  });
  test("control: a page whose address only begins the same way", async () => {
    const r = await run([ours({ path: "/apps/harvester", actions: [{ hold: 0.2 }] })], {}, { folders: {} });
    assert.equal(r.code, 0, r.lines.join("\n"));
  });
});

describe("what a plan may say about demos", { concurrency: false }, () => {
  const say = (scenes: HelpVideoScene[], shots = list(), lists: Record<string, HelpShotList> = { scout: scoutList() }): string => {
    const first = { ...scenes[0]!, actions: [{ hold: 1, poster: true }] as HelpVideoAction[] };
    const r = validateVideoList({ app: "fixture", videos: [{ article: SLUG, scenes: [first, ...scenes.slice(1)] }] }, shots, () => scenes.length, { table: table(), lists });
    return r.ok ? "" : r.errors.join("\n");
  };
  test("names from the fixed list, one for every scene, and that demo's own people", () => {
    assert.equal(say([ours(), scouts(), harvests()]), "");
    assert.equal(say([ours({ demo: undefined })]), "", "control: a video of one demo names none");
    assert.match(say([ours({ demo: undefined }), scouts()]), /once one scene names its demo, every scene does/);
    assert.match(say([ours(), scouts({ persona: "officer" })]), /scenes\[1\]\.persona must be a persona key/);
    for (const demo of ["http://localhost:1", "constructor", "", "oven"]) assert.match(say([ours({ demo })]), /demo must be one of fixture, scout, harvest/, demo);
    assert.match(say([ours()], shotList(main.app.port)), /demo is for an app filmed from its own local demo/);
  });
  test("a demo with a list of its own has one, says whose it is, and is drawn as large", () => {
    assert.match(say([ours(), scouts()], list(), {}), /demo needs shots\/fixture\.scout\.shots\.ts, which isn't there/);
    assert.match(say([ours(), scouts()], list(), { scout: scoutList({ localRun: { answerPort: 1 } }) }), /to say localRun\.servedBy "scout"/);
    assert.match(say([ours(), scouts()], list(), { scout: scoutList({ widths: { desktop: { width: 500, height: 300 } } }) }), /is drawn 500 by 300, and the video 480 by 300/);
  });
  test("no scene goes on at another address", () => {
    assert.match(say([ours(), scouts({ continues: true })]), /continues: the previous scene is another demo's/);
    assert.equal(say([ours(), harvests({ step: 2, continues: true })]), "");
  });
  test("the real list: Rallyroo's three, two of them inside it, each on a port of its own", async () => {
    const { DEMOS } = await import("../scripts/record-demos.js");
    assert.deepEqual(DEMOS, { "home-scout": { ownList: true }, "harvest-home": { insideOnPort: 4392 }, "the-oven": { insideOnPort: 4394 } });
  });
});
