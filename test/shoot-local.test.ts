/**
 * The LOCAL kind of shoot in a real browser (prompt 345), against two small servers on this Mac: an app that has no probe
 * and no sign-in route, and the demo process that answers for it on another port. Needs Chromium (`npm run test:shoot`).
 *
 * Every refusal is asked for with the app counting what reached it: a refused run must have asked the app for nothing.
 */
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, afterEach, beforeEach, describe, test } from "node:test";
import { runShoot, type ShootOptions, type ShootRun } from "../scripts/shoot-core.js";
import { SIGNED_OUT, type LocalShot, type LocalShotList } from "../scripts/shoot-local.js";
import type { HelpShotList } from "../src/types.js";
import { staysOpen } from "./fixture-app/server.js";

const SHOT = "fixture.page";
const NOW = new Date("2026-12-22T12:00:00Z");
const PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Local</title><style>
body{margin:0;font:16px sans-serif}button{min-height:44px}#wide{display:none}@media(min-width:450px){#wide{display:block}}#foot{margin-top:900px}#bar{position:sticky;top:0;height:60px;background:#fff}body.long,body[class^=through]{padding-bottom:900px}
[class^=through] #bar{pointer-events:none}.through-clear #bar,.through-before #bar{background:none}.through-faded #bar{opacity:0}.through-before #bar::before{content:"";position:absolute;inset:0;background:#fff}
.through-border #bar,.through-shadow #bar,.through-gradient #bar,.through-ring #bar{background:none;box-sizing:border-box}.through-border #bar{border:30px solid #fff}.through-shadow #bar{box-shadow:inset 0 0 0 30px #fff}.through-ring #bar{border:2px solid #000;box-shadow:inset 0 0 0 3px #000}.through-gradient #bar{background-image:linear-gradient(transparent,rgba(255,255,255,0))}
</style></head><body><div id="bar"></div><p id="who">{{WHO}}</p><button type="button" aria-label="Add window">Add</button><button class="twin" type="button">Copy</button><button class="twin" type="button">Copy</button>
<button id="check" type="button">Check connection</button><p id="said"></p><button id="save" type="button">Save</button><p id="saved"></p>
<button id="pick" type="button">Choose a photo</button><input id="file" type="file" hidden><p id="picked"></p><p id="wide">Computers only</p>
<a id="away" href="http://127.0.0.1:{{ANSWERS}}/elsewhere">Elsewhere</a><p id="foot">The foot</p>
<script>
var el=function(i){return document.getElementById(i)};
el("check").onclick=function(){fetch("/api/check",{method:"POST"}).then(function(r){return r.json()}).then(function(b){el("said").textContent=b.word}).catch(function(){el("said").textContent="refused"})};
el("save").onclick=function(){fetch("/api/save",{method:"POST"}).then(function(){el("saved").textContent="saved"}).catch(function(){el("saved").textContent="refused"})};
if(location.hash==="#long"||location.hash.startsWith("#through"))document.body.className=location.hash.slice(1);
if(location.search)fetch("/api/unread"+location.search);
el("pick").onclick=function(){el("file").click()};
el("file").onchange=function(){el("picked").textContent=el("file").files[0].name};
</script></body></html>`;

let app: { port: number; seen: string[] };
let demo: { port: number; answer: { status: number; body: unknown; headers?: Record<string, string> }; seen: string[] };
let root: string;
let sessions: string;
let servers: Server[] = [];
const folders: string[] = [];
const folder = (name: string) => {
  const d = mkdtempSync(join(tmpdir(), name));
  folders.push(d);
  return d;
};

async function listen(server: Server): Promise<number> {
  servers.push(server);
  staysOpen(server);
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve());
  });
  return (server.address() as AddressInfo).port;
}

const signIn = (persona: string, cookie: Record<string, unknown> = {}) =>
  writeFileSync(
    join(sessions, `session-${persona}.json`),
    JSON.stringify({ cookies: [{ name: "who", value: persona, domain: "localhost", path: "/", expires: Math.floor(Date.now() / 1000) + 3600, httpOnly: true, secure: false, sameSite: "Lax", ...cookie }], origins: [] }),
  );

beforeEach(async () => {
  servers = [];
  root = folder("help-local-");
  sessions = folder("help-local-sessions-");
  const seen: string[] = [];
  const demoSeen: string[] = [];
  const holder = { answer: { status: 200, body: null as unknown } } as typeof demo;
  const answers = await listen(
    createServer((req, res) => {
      demoSeen.push(`${req.method} ${req.url}`);
      res.writeHead(holder.answer.status, { "Content-Type": "application/json", ...holder.answer.headers });
      res.end(JSON.stringify(holder.answer.body));
    }),
  );
  const port = await listen(
    createServer((req, res) => {
      seen.push(`${req.method} ${req.url}`);
      const unread = /^\/api\/unread\?(\d{3})$/.exec(req.url ?? "")?.[1];
      if (unread) {
        // The page never reads it, and Chromium never calls an unread `no-store` answer finished (measured, prompt 345).
        res.writeHead(Number(unread), { "Content-Type": "application/json", "Cache-Control": "no-store" });
        res.end('{"error":"not on this plan"}');
        return;
      }
      if (req.url?.startsWith("/api/")) {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end('{"word":"the app answered"}');
        return;
      }
      const who = /who=([A-Za-z-]+)/.exec(req.headers.cookie ?? "")?.[1] ?? "nobody";
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(PAGE.replace("{{WHO}}", who).replace("{{ANSWERS}}", String(answers)));
    }),
  );
  app = { port, seen };
  demo = Object.assign(holder, { port: answers, seen: demoSeen });
  demo.answer.body = { helpShoot: { kind: "local", database: "fixture_help_demo", nodeEnv: "development", appPort: port } };
  signIn("A");
});
afterEach(async () => {
  await Promise.all(servers.map((s) => (s.closeAllConnections(), new Promise<void>((resolve) => s.close(() => resolve())))));
});
after(() => {
  for (const f of folders) rmSync(f, { recursive: true, force: true });
});

const shot = (over: Partial<LocalShot> = {}): LocalShot => ({ id: SHOT, persona: "owner", path: "/", steps: [], alt: "The page.", markers: [{ n: 1, kind: "box", target: "#who" }], mask: [], widths: ["desktop", "phone"], ...over });
const list = (over: Partial<LocalShotList> = {}, shots = [shot()]): HelpShotList =>
  ({
    app: "fixture", baseUrl: "http://localhost", port: app.port, localRun: { answerPort: demo.port }, modeProbePath: "/help-shoot-mode", signInPath: null,
    widths: { desktop: { width: 480, height: 420 }, phone: { width: 390, height: 420 } }, personas: { owner: "A", nobody: SIGNED_OUT }, shots, ...over,
  }) as unknown as HelpShotList;
async function shoot(l = list(), over: Partial<ShootOptions> = {}): Promise<ShootRun & { lines: string[] }> {
  const lines: string[] = [];
  const run = await runShoot({ root, list: l, sessions, now: () => new Date(), log: (line) => lines.push(line), ...over });
  return { ...run, lines };
}
const waitText = (id: string, words: string) => ({ waitFor: `#${id}:text-is("${words}")` });

describe("a local run is shot", () => {
  test("the demo's port is asked, the mode line names its database, and the person is signed in", async () => {
    const run = await shoot(list({}, [shot({ steps: [waitText("who", "A")] })]));
    assert.equal(run.code, 0, run.lines.join("\n"));
    assert.equal(run.lines[0], `SHOOT app=fixture base=http://localhost:${app.port} db=fixture_help_demo branch-expires=not-given mode=local-demo`);
    assert.deepEqual(demo.seen, ["GET /help-shoot-mode"]);
    assert.deepEqual(run.aborted, []);
  });

  test("a refusal nobody reads doesn't keep the page waiting; a good answer nobody has read to the end does", async () => {
    const refused = await shoot(list({}, [shot({ path: "/?403" })]), { settleTimeoutMs: 4000 });
    assert.equal(refused.code, 0, refused.lines.join("\n"));
    const slow = await shoot(list({}, [shot({ path: "/?200" })]), { settleTimeoutMs: 4000 });
    assert.match(slow.lines.join("\n"), /never settled within 4 s .*GET \/api\/unread/);
  });

  test("two people are shot in one run, and a signed-out picture carries no cookie", async () => {
    signIn("C");
    const l = list({ personas: { owner: "A", agent: "C", nobody: SIGNED_OUT } }, [
      shot({ steps: [waitText("who", "A")] }),
      shot({ id: "fixture.agent", persona: "agent", steps: [waitText("who", "C")] }),
      shot({ id: "fixture.nobody", persona: "nobody", steps: [waitText("who", "nobody")] }),
    ]);
    const run = await shoot(l);
    assert.deepEqual(run.shot.sort(), ["fixture.agent", "fixture.nobody", SHOT], run.lines.join("\n"));
  });
});

describe("HA-1243: a picture's description is the shot list's", () => {
  const manifest = () => JSON.parse(readFileSync(join(root, "images/fixture/manifest.json"), "utf8")) as { shots: Record<string, { alt: string; shotAt: string; desktop: unknown }> };
  test("new words reach the manifest when only another shot is taken, and nothing else of that picture changes", async () => {
    const other = shot({ id: "fixture.other" });
    assert.equal((await shoot(list({}, [shot(), other]))).code, 0);
    const before = manifest().shots[SHOT]!;
    const run = await shoot(list({}, [shot({ alt: "The page, in better words." }), other]), { only: "fixture.other" });
    assert.deepEqual(run.shot, ["fixture.other"], run.lines.join("\n"));
    assert.deepEqual(manifest().shots[SHOT], { ...before, alt: "The page, in better words." });
    assert.equal(run.lines.filter((l) => l.startsWith("WORDS")).length, 1);
    const failed = await shoot(list({}, [shot({ alt: "Words for a picture that wasn't taken.", markers: [{ n: 1, kind: "box", target: "#not-there" }] }), other]));
    assert.deepEqual([failed.failed.map((f) => f.id), manifest().shots[SHOT]!.alt], [[SHOT], "The page, in better words."]);
  });
});

describe("a local run is refused before the app is asked for anything", () => {
  const ok = () => ({ kind: "local", database: "fixture_help_demo", nodeEnv: "development", appPort: app.port });
  const cases: [string, () => { list?: HelpShotList; over?: Partial<ShootOptions> } | void, RegExp][] = [
    ["another database", () => void (demo.answer.body = { helpShoot: { ...ok(), database: "rello" } }), /does not name the database fixture_help_demo/],
    ["production mode", () => void (demo.answer.body = { helpShoot: { ...ok(), nodeEnv: "production" } }), /development/],
    ["a demo for another port", () => void (demo.answer.body = { helpShoot: { ...ok(), appPort: 1 } }), /not for the app on port/],
    ["a 404", () => void (demo.answer = { status: 404, body: {} }), /answered 404/],
    ["a redirect to a good answer", () => void (demo.answer = { status: 302, body: {}, headers: { Location: "/help-shoot-mode" } }), /a redirect/],
    ["no answer at all", () => ({ list: list({ localRun: { answerPort: 9 } }) }), /got no answer/],
    ["another host", () => ({ list: list({ baseUrl: "http://192.0.2.1" }) }), /not localhost or 127\.0\.0\.1/],
    ["127.0.0.1, where the sign-in is no good", () => ({ list: list({ baseUrl: "http://127.0.0.1" }) }), /must be exactly http:\/\/localhost/],
    ["no sign-in folder named", () => ({ over: { sessions: undefined } }), /--sessions <folder>/],
    ["no sign-in file", () => void rmSync(join(sessions, "session-A.json")), /no sign-in file/],
    ["a sign-in that has run out", () => signIn("A", { expires: NOW.getTime() / 1000 - 86_400 * 30 }), /run out/],
    ["a sign-in for another site", () => signIn("A", { domain: "hellorello.app" }), /not for localhost/],
    ["a Neon branch flag", () => ({ over: { dbBranch: "br-cool-sun-123" } }), /names a local run/],
  ];
  for (const [name, arrange, reason] of cases) {
    test(name, async () => {
      const { list: l, over } = arrange() ?? {};
      const run = await shoot(l ?? list(), over);
      assert.equal(run.code, 1);
      assert.match(run.refused ?? "", reason);
      assert.deepEqual(app.seen, [], "the app was asked for something");
      assert.equal(existsSync(join(root, "images")), false);
    });
  }

  test("--sessions on a list that names no local run", async () => {
    const l = list() as unknown as Record<string, unknown>;
    delete l.localRun;
    const run = await shoot(l as unknown as HelpShotList);
    assert.match(run.refused ?? "", /--sessions is for a list that names a local run/);
    assert.deepEqual(app.seen, []);
  });
});

describe("nothing gets out of a local run", () => {
  const writes = () => app.seen.filter((s) => !s.startsWith("GET "));

  test("a click that writes is aborted, as in every shoot", async () => {
    const run = await shoot(list({}, [shot({ steps: [{ click: "#save" }, waitText("saved", "refused")] })]));
    assert.equal(run.code, 0, run.lines.join("\n"));
    assert.deepEqual(writes(), []);
    assert.deepEqual([...new Set(run.aborted)], [`POST http://localhost:${app.port}/api/save`]);
  });

  test("a click that leaves for another address on this Mac fails the picture", async () => {
    const asked = demo.seen.length;
    const run = await shoot(list({}, [shot({ steps: [{ click: "#away" }] })]));
    assert.equal(run.code, 1);
    assert.equal(run.shot.length, 0);
    assert.deepEqual(demo.seen.slice(asked), ["GET /help-shoot-mode"], "the page reached the other address");
  });

  test("a shot's made-up answer is given in the browser; the app is not asked, and another POST is still refused", async () => {
    const answer = { path: "/api/check", body: { word: "Working" } };
    const run = await shoot(list({}, [shot({ answer, steps: [{ click: "#check" }, waitText("said", "Working"), { click: "#save" }, waitText("saved", "refused")] })]));
    assert.equal(run.code, 0, run.lines.join("\n"));
    assert.deepEqual(writes(), []);
    assert.ok(run.lines.some((l) => l.startsWith("ANSWERED POST ")), "the answer is not in the log");
  });

  test("the answer is that shot's alone", async () => {
    const answer = { path: "/api/check", body: { word: "Working" } };
    const run = await shoot(list({}, [shot({ answer }), shot({ id: "fixture.other", steps: [{ click: "#check" }, waitText("said", "refused")] })]));
    assert.equal(run.code, 0, run.lines.join("\n"));
    assert.deepEqual(writes(), []);
  });
});

describe("what a local shot may point at", () => {
  const manifest = () => JSON.parse(readFileSync(join(root, "images/fixture/manifest.json"), "utf8")) as { shots: Record<string, { markers: unknown[] }> };
  const target = (t: string) => shot({ markers: [{ kind: "box", target: t }] });

  test("a role and name, where the app ships no mark", async () => {
    const run = await shoot(list({}, [target('role=button[name="Add window"]')]));
    assert.equal(run.code, 0, run.lines.join("\n"));
    assert.equal(manifest().shots[SHOT]?.markers.length, 1);
  });
  test("a name two things have, or none, is refused with the count", async () => {
    for (const [name, count] of [["Copy", 2], ["Gone", 0]] as const) {
      const run = await shoot(list({}, [target(`role=button[name="${name}"]`)]));
      assert.match(run.failed[0]?.reason ?? "", new RegExp(`matches ${count} elements`));
    }
  });
  test("a target the phone picture doesn't show fails, though the desktop one has it", async () => {
    const run = await shoot(list({}, [target("#wide")]));
    assert.match(run.failed[0]?.reason ?? "", /not visible/);
  });
  test("a target far down the page is brought into view on both", async () => {
    const run = await shoot(list({}, [target("#foot")]));
    assert.equal(run.code, 0, run.lines.join("\n"));
  });
  test("a step puts an element clear of a sticky bar; covered, or where the page can't scroll, it fails", async () => {
    const at = (px: number, path = "/#long") => shoot(list({}, [shot({ path, markers: [{ n: 1, kind: "box", target: "#foot" }], steps: [{ place: "#foot", top: { desktop: px, phone: px } }] })]));
    assert.equal((await at(210)).code, 0);
    const m = JSON.parse(readFileSync(join(root, "images", "fixture", "manifest.json"), "utf8")) as { shots: Record<string, { markers: { y: number }[] }> };
    assert.ok(Math.abs(m.shots[SHOT]!.markers[0]!.y * 420 - 210) < 2, String(m.shots[SHOT]!.markers[0]!.y)); // the marker is where it was put
    assert.match((await at(10)).failed[0]?.reason ?? "", /#foot is covered at 10 px/);
    assert.match((await at(10, "/")).failed[0]?.reason ?? "", /can't scroll it to 10/);
  });
  test("placed for the phone alone: the phone picture moves, the desktop picture is byte for byte the same", async () => {
    const taken = async (steps: LocalShot["steps"]) => {
      rmSync(join(root, "images"), { recursive: true, force: true });
      const run = await shoot(list({}, [shot({ path: "/#long", markers: [], steps })]));
      assert.equal(run.code, 0, run.lines.join("\n"));
      const e = (JSON.parse(readFileSync(join(root, "images", "fixture", "manifest.json"), "utf8")) as { shots: Record<string, { desktop: { file: string }; phone: { file: string } }> }).shots[SHOT]!;
      return { desktop: e.desktop.file, phone: e.phone.file };
    };
    const plain = await taken([]);
    const placed = await taken([{ place: "#foot", top: { phone: 210 } }]);
    assert.equal(placed.desktop, plain.desktop); // the name carries the picture's own hash
    assert.notEqual(placed.phone, plain.phone);
  });
  test("a bar that lets clicks through still covers it (HA-1291); one that paints nothing there doesn't (HA-1384)", async () => {
    const at = (kind: string) => shoot(list({}, [shot({ path: `/#through-${kind}`, markers: [{ n: 1, kind: "box", target: "#foot" }], steps: [{ place: "#foot", top: { desktop: 10, phone: 10 } }] })]));
    for (const kind of ["solid", "before", "border", "shadow"]) assert.match((await at(kind)).failed[0]?.reason ?? "", /#foot is covered at 10 px/, kind);
    for (const kind of ["clear", "faded", "gradient", "ring"]) assert.equal((await at(kind)).code, 0, kind);
  });
  test("a made-up picture is picked from shots/, and one that isn't there fails", async () => {
    mkdirSync(join(root, "shots"), { recursive: true });
    writeFileSync(join(root, "shots/face.png"), "not really a picture");
    const pick = (file: string) => shot({ steps: [{ upload: "#pick", file }, waitText("picked", "face.png")] });
    const run = await shoot(list({}, [pick("shots/face.png")]));
    assert.equal(run.code, 0, run.lines.join("\n"));
    assert.match((await shoot(list({}, [pick("shots/gone.png")]))).failed[0]?.reason ?? "", /shots\/gone\.png is not in the repo/);
  });
});

describe("a list another app draws (prompt 354)", () => {
  const second = (over: Partial<LocalShotList> = {}) => list({ localRun: { answerPort: demo.port, servedBy: "home-scout" }, ...over });
  const says = (database: string) => void (demo.answer.body = { helpShoot: { kind: "local", database, nodeEnv: "development", appPort: app.port } });

  test("is shot only from that app's own demo", async () => {
    const refused = await shoot(second()); // the demo here says it is the list's own app's
    assert.match(refused.refused ?? "", /does not name the database home_scout_help_demo/);
    assert.deepEqual(app.seen, []);
    says("home_scout_help_demo");
    assert.equal((await shoot(second())).code, 0);
    assert.match((await shoot()).refused ?? "", /does not name the database fixture_help_demo/);
  });

  test("leaves the other list's pictures and entries alone, and a list left out of otherShots would lose them", async () => {
    assert.equal((await shoot()).code, 0);
    const dir = join(root, "images", "fixture");
    const manifest = () => JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8")) as { shots: Record<string, { desktop: { file: string } }> };
    const first = manifest().shots[SHOT]!;
    says("home_scout_help_demo");
    const other = second({ shots: [shot({ id: "fixture.other" })] });
    assert.deepEqual((await shoot(other, { otherShots: [SHOT] })).deleted, []);
    assert.deepEqual(manifest().shots[SHOT], first);
    assert.ok(existsSync(join(dir, first.desktop.file)));
    assert.deepEqual(Object.keys(manifest().shots).sort(), ["fixture.other", SHOT].sort());
    await shoot(other); // the control: nobody says the first list is there
    assert.deepEqual(Object.keys(manifest().shots), ["fixture.other"]);
  });
});
