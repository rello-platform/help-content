/**
 * The runner's guards from audit HA-10 (R-36), against two small local apps: the demo app the probe checks, and a
 * second app on another 127.0.0.1 port that has no probe and records every request it receives. Needs Chromium
 * (`npm run test:shoot`).
 *
 * - HA-161: nothing leaves the probed origin (a redirect, a click, a picture); a page that ends up elsewhere fails.
 * - HA-230: the same through every hop of a redirect chain; a loop or more than 10 redirects is refused.
 * - HA-162: no WebSocket reaches the app.
 * - HA-163: a masked canvas cannot change the picture.
 * - HA-164: a marker target that is not visible fails the shot.
 * - R-89 (a5-191 DISCOVERED 261211 item 2): the shot list's `allowPost` paths are the only non-GET requests that reach
 *   the app; any other POST, the same path with a query (an empty "?" too, HA-861) or another method, and anything off
 *   the origin stay aborted. The page receives the listed POST's answer (HA-865).
 * - DISCOVERED 261211 item 5: the shot list's `hide` selectors are not in the picture (a dev tool's own badge).
 * - Prompt 199 i: a `select` step picks an option, and the page sees the change.
 * - R-97: a shot's `allowRequest` lets out one named PATCH, during that shot only; the page receives its answer.
 * - R-99: the same for one named POST (PathfinderPro's people POST); PUT, DELETE and other POSTs stay aborted.
 * - R-93: the `price` mask kind is a known one.
 *
 * Servers and temp folders are made in before()/beforeEach(), never in a describe callback (a throw there drops tests).
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo, Socket } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, afterEach, beforeEach, describe, test } from "node:test";
import { chromium } from "playwright";
import { runShoot, type ShootRun } from "../scripts/shoot-core.js";
import type { HelpShot, HelpShotList } from "../src/types.js";
import { staysOpen } from "./fixture-app/server.js";

const BRANCH = "br-guard-demo-123456";
const PERSONA = "guard-officer";
const SHOT = "guard.page";

type Kind = "plain" | "link" | "picture" | "chain-picture" | "ws" | "canvas" | "posts" | "badge" | "select" | "patch" | "price" | "post-named";
interface State {
  kind: Kind;
  /** The canvas's fill colour. */
  fill: string;
  /** Extra CSS for the marker target (#target). */
  targetCss: string;
  /** Extra CSS for the target's parent (#holder). */
  holderCss: string;
}

interface Apps {
  state: State;
  demo: { port: number; origin: string; nonGet: string[] };
  other: { port: number; origin: string; visits: string[] };
  ws: { upgrades: number; messages: string[] };
}

let apps: Apps;
let root: string;
const servers: Server[] = [];
const sockets = new Set<Socket>();
const roots: string[] = [];

function page(s: State, otherOrigin: string): string {
  const content =
    s.kind === "canvas"
      ? `<canvas id="masked" data-help-mask="rate" width="250" height="100"></canvas><script>var g=document.getElementById("masked").getContext("2d");g.fillStyle=${JSON.stringify(s.fill)};g.fillRect(0,0,250,100);</script>`
      : s.kind === "link"
        ? `<a id="away" href="${otherOrigin}/away">Somewhere else</a>`
        : s.kind === "picture"
          ? `<img id="pic" alt="" width="20" height="20" src="${otherOrigin}/pixel.png">`
          : s.kind === "chain-picture"
            ? `<img id="pic" alt="" width="20" height="20" src="/img-out">`
            : s.kind === "select"
              ? `<select id="pick" onchange="document.getElementById('ready').style.display=this.value==='Sole proprietorship'?'block':'none'"><option value="">Choose…</option><option>Corporation</option><option>Sole proprietorship</option></select>`
              : s.kind === "badge"
              ? `<div id="badge" style="position:fixed;left:0;bottom:0;width:90px;height:30px;background:#dc2626;color:#fff">3 Issues</div>`
              : s.kind === "price"
                ? `<span data-help-mask="price">$99 a month</span>`
                : "";
  // R-89: one click sends every kind of non-GET the runner must sort, then shows #ready once all have settled.
  const posts =
    s.kind === "posts"
      ? `Promise.allSettled([fetch("/api/dev/stand-in",{method:"POST",body:"a"}),fetch("/api/save",{method:"POST",body:"b"}),fetch("/api/dev/stand-in?x=1",{method:"POST",body:"c"}),fetch("/api/dev/stand-in",{method:"PUT",body:"d"}),fetch("/api/dev/stand-in-302",{method:"POST",body:"e"}),fetch("${otherOrigin}/api/dev/stand-in",{method:"POST",body:"f",mode:"no-cors"}),fetch("/api/dev/stand-in?",{method:"POST",body:"g"})]).then(function(r){document.getElementById("ready").setAttribute("data-ok",String(r[0].status==="fulfilled"&&r[0].value.ok));document.getElementById("ready").style.display="block";});return;`
      : "";
  // R-97: one click sends the PATCH a shot may name, then everything that must not get through. #ready's data-seen is
  // what the PAGE got for the first PATCH ("409:nmls_required", or "blocked"), so a test sees the answer arrive (HA-865).
  const patches =
    s.kind === "patch"
      ? `var u="/api/check-your-rate",send=function(url,m,more){return fetch(url,Object.assign({method:m,body:"{}"},more||{}));},ready=document.getElementById("ready");send(u,"PATCH").then(function(r){return r.json().then(function(b){ready.setAttribute("data-seen",r.status+":"+b.error);});}).catch(function(){ready.setAttribute("data-seen","blocked");}).then(function(){return Promise.allSettled([send(u,"POST"),send(u,"PUT"),send(u,"DELETE"),send(u+"?x=1","PATCH"),send(u+"?","PATCH"),send(u+"/","PATCH"),send("/api/other","PATCH"),send("${otherOrigin}"+u,"PATCH",{mode:"cors"}),send("/api/patch-redirect","PATCH")]);}).then(function(){ready.style.display="block";});return;`
      : "";
  // R-99: the same shape for a POST a shot may name (PathfinderPro's people POST, which answers 409 with charge terms in a
  // local help shoot). data-seen is what the PAGE got for the first POST.
  const namedPosts =
    s.kind === "post-named"
      ? `var u="/api/settings/extras/people",send=function(url,m,more){return fetch(url,Object.assign({method:m,body:"{}"},more||{}));},ready=document.getElementById("ready");send(u,"POST").then(function(r){return r.json().then(function(b){ready.setAttribute("data-seen",r.status+":"+b.error);});}).catch(function(){ready.setAttribute("data-seen","blocked");}).then(function(){return Promise.allSettled([send(u,"PUT"),send(u,"DELETE"),send(u,"PATCH"),send(u+"?","POST"),send(u+"?x=1","POST"),send(u+"/","POST"),send("/api/other","POST"),send("${otherOrigin}"+u,"POST",{mode:"cors"})]);}).then(function(){ready.style.display="block";});return;`
      : "";
  const ws =
    s.kind === "ws"
      ? `var w=new WebSocket("ws://"+location.host+"/socket");w.onopen=function(){w.send("audit-save");};w.onerror=function(){};`
      : "";
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Guard fixture</title><style>
body{margin:0;background:#fff;font:16px sans-serif}#holder{${s.holderCss}}#target{width:50px;height:40px;background:#16a34a;${s.targetCss}}#ready{display:none}
</style></head><body>${content}<div id="holder"><div id="target"></div></div><button id="go" type="button">go</button><div id="ready">ready</div><div id="at-final" style="display:none">final</div>
<script>if(location.pathname==="/final")document.getElementById("at-final").style.display="block";document.getElementById("go").onclick=function(){${posts}${patches}${namedPosts}${ws}setTimeout(function(){document.getElementById("ready").style.display="block";},500);};</script></body></html>`;
}

/** A WebSocket handshake and the first text frames, by hand: enough to count what a page delivers. */
function acceptWebSocket(req: IncomingMessage, socket: Socket, record: Apps["ws"]): void {
  record.upgrades += 1;
  const key = String(req.headers["sec-websocket-key"] ?? "");
  const accept = createHash("sha1").update(`${key}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest("base64");
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
  socket.on("data", (buf: Buffer) => {
    const opcode = (buf[0] ?? 0) & 0x0f;
    const len = (buf[1] ?? 0) & 0x7f;
    if (opcode !== 1 || len > 125) return;
    const mask = buf.subarray(2, 6);
    const payload = Buffer.from(buf.subarray(6, 6 + len).map((b, i) => b ^ (mask[i % 4] ?? 0)));
    record.messages.push(payload.toString("utf8"));
  });
  socket.on("error", (err) => console.error(`[guard fixture] socket: ${err.message}`));
}

async function listen(handler: (req: IncomingMessage, res: ServerResponse) => void): Promise<{ server: Server; port: number }> {
  const server = createServer(handler);
  staysOpen(server);
  server.on("connection", (s) => {
    sockets.add(s);
    s.on("close", () => sockets.delete(s));
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve());
  });
  servers.push(server);
  return { server, port: (server.address() as AddressInfo).port };
}

async function startApps(): Promise<Apps> {
  const state: State = { kind: "plain", fill: "red", targetCss: "", holderCss: "" };
  const visits: string[] = [];
  const ws = { upgrades: 0, messages: [] as string[] };
  // The second app: no mode probe, not a demo branch. Anything it receives left the probed origin.
  const other = await listen((req, res) => {
    visits.push(`${req.method ?? "?"} ${req.url ?? ""}`);
    res.writeHead(200, { "Content-Type": "text/html" });
    res.end("<!doctype html><h1>Not the demo app</h1>");
  });
  const otherOrigin = `http://127.0.0.1:${other.port}`;
  const nonGet: string[] = [];
  const demo = await listen((req, res) => {
    const path = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
    if ((req.method ?? "GET") !== "GET") nonGet.push(`${req.method ?? "?"} ${req.url ?? ""}`);
    if (path === "/api/dev/stand-in-302") {
      res.writeHead(302, { Location: `${otherOrigin}/after-post` });
      res.end();
      return;
    }
    // R-97: the named PATCH answers 409, as the app's stand-in does. A 307 keeps the method, so a followed redirect would
    // reach /api/after-patch as a PATCH and be recorded.
    if (path === "/api/check-your-rate" && req.method === "PATCH") {
      res.writeHead(409, { "Content-Type": "application/json" });
      res.end('{"error":"nmls_required"}');
      return;
    }
    // R-99: the named POST answers 409 with terms, as PathfinderPro's people POST does in a local help shoot.
    if (path === "/api/settings/extras/people" && req.method === "POST") {
      res.writeHead(409, { "Content-Type": "application/json" });
      res.end('{"error":"acceptance_needed"}');
      return;
    }
    if (path === "/api/patch-redirect") {
      res.writeHead(307, { Location: "/api/after-patch" });
      res.end();
      return;
    }
    if (path.startsWith("/api/")) {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end('{"ok":true}');
      return;
    }
    if (path === "/mode") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ helpShoot: { dbBranch: BRANCH, nodeEnv: "development", persona: PERSONA } }));
      return;
    }
    if (path === "/hop") {
      res.writeHead(302, { Location: "/" });
      res.end();
      return;
    }
    if (path === "/jump") {
      res.writeHead(302, { Location: `${otherOrigin}/non-demo` });
      res.end();
      return;
    }
    // HA-230: redirect chains. Each hop is on the demo app until the last one says otherwise.
    const hop = CHAINS[path] ?? (/^\/n\/([1-9][0-9]*)$/.exec(path) ? `/n/${Number(path.slice(3)) - 1}` : undefined);
    if (hop !== undefined) {
      res.writeHead(302, { Location: hop.replace("{other}", otherOrigin) });
      res.end();
      return;
    }
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
    res.end(page(state, otherOrigin));
  });
  demo.server.on("upgrade", (req: IncomingMessage, socket: Socket) => acceptWebSocket(req, socket, ws));
  return { state, demo: { port: demo.port, origin: `http://127.0.0.1:${demo.port}`, nonGet }, other: { port: other.port, origin: otherOrigin, visits }, ws };
}

/** HA-230 chains: path → Location (`{other}` is the second app). `/n/<k>` redirects k times, to `/n/0`. */
const CHAINS: Record<string, string> = {
  "/chain-out": "/chain-mid",
  "/chain-mid": "{other}/chain-end",
  "/img-out": "/img-mid",
  "/img-mid": "{other}/pixel-chain.png",
  "/two-hop": "/two-mid",
  "/two-mid": "/final",
  "/loop-a": "/loop-b",
  "/loop-b": "/loop-a",
};

function shot(over: Partial<HelpShot> = {}): HelpShot {
  return {
    id: SHOT,
    persona: "officer",
    path: "/",
    steps: [{ click: "#go" }, { waitFor: "#ready" }],
    alt: "The guard fixture page.",
    markers: [{ n: 1, kind: "box", target: "#target" }],
    mask: [],
    widths: ["desktop"],
    ...over,
  };
}

function list(s: HelpShot = shot(), extra: Pick<HelpShotList, "allowPost" | "hide"> = {}): HelpShotList {
  return {
    ...extra,
    app: "fixture",
    baseUrl: "http://127.0.0.1",
    port: apps.demo.port,
    modeProbePath: "/mode",
    signInPath: null,
    widths: { desktop: { width: 480, height: 300 }, phone: { width: 390, height: 300 } },
    personas: { officer: PERSONA },
    shots: [s],
  };
}

/**
 * Both apps are on 127.0.0.1. Chromium's local-network-access check blocks some redirect hops between them on its own
 * (a picture's or a frame's last hop failed with ERR_FAILED / ERR_BLOCKED_BY_LOCAL_NETWORK_ACCESS_CHECKS), which a
 * public second origin would not do. With it off, only the runner can stop a request reaching the second app, so the
 * request counts below can fail.
 */
const launch = () => chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks"] });

async function shoot(s: HelpShot = shot(), day = 10, extra: Pick<HelpShotList, "allowPost" | "hide"> = {}): Promise<ShootRun & { lines: string[] }> {
  const lines: string[] = [];
  const run = await runShoot({ root, list: list(s, extra), articleUses: { [SHOT]: ["guard-article"] }, launch, now: () => new Date(`2026-12-${day}T06:00:00Z`), log: (l) => lines.push(l) });
  return { ...run, lines };
}

const manifestFile = () => join(root, "images", "fixture", "manifest.json");
const manifestText = () => readFileSync(manifestFile(), "utf8");

beforeEach(async () => {
  apps = await startApps();
  root = mkdtempSync(join(tmpdir(), "help-guard-"));
  roots.push(root);
});
afterEach(async () => {
  for (const s of sockets) s.destroy();
  await Promise.all(servers.splice(0).map((s) => new Promise<void>((resolve) => s.close(() => resolve()))));
});
after(() => {
  for (const r of roots) rmSync(r, { recursive: true, force: true });
});

/** Each of `asked` was stopped, one entry each; the list gives an address without its query (HA-1711), so `/x` and `/x?a=1` are two of `/x`. */
function abortedAll(aborted: string[], asked: string[]): void {
  const count = (of: string[], what: string): number => of.filter((a) => a === what).length;
  const plain = asked.map((r) => r.replace(/\?.*$/, ""));
  for (const r of plain) assert.equal(count(aborted, r), count(plain, r), `${r}: ${JSON.stringify(aborted)}`);
  assert.ok(aborted.every((a) => !a.includes("?")), JSON.stringify(aborted));
}

describe("HA-161: nothing leaves the probed origin", () => {
  test("a shot path that redirects to another local app fails, the other app is never reached, the old files stay", async () => {
    assert.equal((await shoot()).code, 0);
    const before = manifestText();
    const run = await shoot(shot({ path: "/jump", steps: [] }), 11);
    assert.equal(run.code, 1, run.lines.join("\n"));
    assert.equal(run.shot.length, 0);
    assert.equal(run.failed[0]?.id, SHOT);
    assert.deepEqual(apps.other.visits, [], "the non-demo app received a request");
    assert.equal(manifestText(), before);
  });

  test("control: a redirect that stays on the probed origin is followed and the shot passes", async () => {
    const run = await shoot(shot({ path: "/hop" }));
    assert.equal(run.code, 0, run.lines.join("\n"));
    assert.deepEqual(run.aborted, []);
  });

  test("a click that navigates to another local app fails the shot; the other app is never reached", async () => {
    assert.equal((await shoot()).code, 0);
    const before = manifestText();
    apps.state.kind = "link";
    // No markers: only the origin check can fail this shot (an error page has no #target to miss).
    const run = await shoot(shot({ steps: [{ click: "#away" }], markers: [] }), 11);
    assert.equal(run.code, 1, run.lines.join("\n"));
    assert.equal(run.failed[0]?.id, SHOT);
    assert.match(run.failed[0]?.reason ?? "", /left the probed origin/);
    assert.deepEqual(apps.other.visits, [], "the non-demo app received a request");
    assert.ok(run.aborted.includes(`GET ${apps.other.origin}/away`), JSON.stringify(run.aborted));
    assert.equal(manifestText(), before);
  });

  test("a picture from another origin is aborted and printed; the shot itself still runs", async () => {
    apps.state.kind = "picture";
    const run = await shoot();
    assert.equal(run.code, 0, run.lines.join("\n"));
    assert.deepEqual(apps.other.visits, []);
    assert.ok(run.aborted.includes(`GET ${apps.other.origin}/pixel.png`), JSON.stringify(run.aborted));
    assert.ok(run.lines.some((l) => l.startsWith(`ABORTED GET ${apps.other.origin}/pixel.png `)), run.lines.join("\n"));
  });
});

describe("HA-230: every hop of a redirect chain stays on the probed origin", () => {
  const chainLine = (run: { lines: string[] }, target: string, why: RegExp): void => {
    const line = run.lines.find((l) => l.startsWith(`ABORTED GET ${target} `));
    assert.ok(line, `no ABORTED GET ${target} line in:\n${run.lines.join("\n")}`);
    assert.match(line, /a redirect chain from /);
    assert.match(line, why);
  };

  test("navigation A → A' → B: the shot fails, the second app gets 0 requests, one named line, the old files stay", async () => {
    assert.equal((await shoot()).code, 0);
    const before = manifestText();
    const run = await shoot(shot({ path: "/chain-out", steps: [], markers: [] }), 11);
    assert.equal(run.code, 1, run.lines.join("\n"));
    assert.equal(run.failed[0]?.id, SHOT);
    assert.deepEqual(apps.other.visits, [], "the non-demo app received a request");
    chainLine(run, `${apps.other.origin}/chain-end`, /another origin/);
    assert.equal(manifestText(), before);
  });

  test("a picture A → A' → B: aborted and printed, the second app gets 0 requests, the shot itself still runs", async () => {
    apps.state.kind = "chain-picture";
    const run = await shoot();
    assert.equal(run.code, 0, run.lines.join("\n"));
    assert.deepEqual(apps.other.visits, [], "the non-demo app received a request");
    assert.ok(run.aborted.includes(`GET ${apps.other.origin}/pixel-chain.png`), JSON.stringify(run.aborted));
    chainLine(run, `${apps.other.origin}/pixel-chain.png`, /another origin/);
  });

  test("control: a same-origin two-hop navigation still shoots, and the page ends on the last hop's URL", async () => {
    // #at-final shows only when location.pathname is /final, so waiting for it proves page.url() is the last hop.
    const run = await shoot(shot({ path: "/two-hop", steps: [{ waitFor: "#at-final" }] }));
    assert.equal(run.code, 0, run.lines.join("\n"));
    assert.deepEqual(run.aborted, []);
  });

  test("a redirect loop is refused with one named line", async () => {
    const run = await shoot(shot({ path: "/loop-a", steps: [], markers: [] }));
    assert.equal(run.code, 1, run.lines.join("\n"));
    chainLine(run, `${apps.demo.origin}/loop-a`, /loops/);
    assert.deepEqual(apps.other.visits, []);
  });

  test("a chain of 11 redirects is refused with one named line", async () => {
    const run = await shoot(shot({ path: "/n/11", steps: [], markers: [] }));
    assert.equal(run.code, 1, run.lines.join("\n"));
    chainLine(run, `${apps.demo.origin}/n/0`, /more than 10 redirects/);
  });

  test("control: a chain of exactly 10 redirects is followed and the shot passes", async () => {
    const run = await shoot(shot({ path: "/n/10" }));
    assert.equal(run.code, 0, run.lines.join("\n"));
    assert.deepEqual(run.aborted, []);
  });
});

describe("HA-162: no WebSocket reaches the app", () => {
  test("a click that sends a socket message: 0 delivered, the socket is printed, the shot still passes", async () => {
    apps.state.kind = "ws";
    const run = await shoot();
    assert.equal(run.code, 0, run.lines.join("\n"));
    assert.deepEqual(apps.ws.messages, [], "a WebSocket message reached the app");
    assert.equal(apps.ws.upgrades, 0, "a WebSocket connected to the app");
    assert.ok(run.aborted.includes(`WEBSOCKET ws://127.0.0.1:${apps.demo.port}/socket`), JSON.stringify(run.aborted));
  });
});

describe("HA-163: a masked canvas cannot change the picture", () => {
  test("the canvas's painted colour changes: 0 % changed, not listed, the old files stay", async () => {
    apps.state.kind = "canvas";
    assert.equal((await shoot()).code, 0);
    const before = manifestText();
    apps.state.fill = "blue";
    const run = await shoot(shot(), 11);
    assert.equal(run.code, 0, run.lines.join("\n"));
    assert.equal(run.diffs[`${SHOT}.desktop`], 0);
    assert.deepEqual(run.needsALook, []);
    assert.equal(manifestText(), before);
  });
});

describe("HA-164: a marker target that is not visible fails the shot", () => {
  const cases: [string, Partial<State>][] = [
    ["visibility: hidden", { targetCss: "visibility:hidden;" }],
    ["opacity 0", { targetCss: "opacity:0;" }],
    ["opacity 0 on a parent", { holderCss: "opacity:0;" }],
    ["display: none", { targetCss: "display:none;" }],
    ["zero size", { targetCss: "width:0;height:0;" }],
  ];
  for (const [name, css] of cases) {
    test(`${name}: failed, named, the manifest unchanged`, async () => {
      const healthy = await shoot();
      assert.equal(healthy.code, 0, healthy.lines.join("\n"));
      const before = manifestText();
      Object.assign(apps.state, css);
      const run = await shoot(shot(), 11);
      assert.equal(run.code, 1, `${name}: ${run.lines.join("\n")}`);
      assert.match(run.failed[0]?.reason ?? "", /marker 1 target #target is not visible/, name);
      assert.equal(manifestText(), before, name);
      assert.ok(existsSync(manifestFile()));
    });
  }
});

describe("R-89: the shot list's allowPost paths are the only non-GET requests that reach the app", () => {
  const ALLOW = ["/api/dev/stand-in", "/api/dev/stand-in-302"];
  const posted = () => shot({ steps: [{ click: "#go" }, { waitFor: "#ready" }] });
  // HA-865: the fixture sets #ready's data-ok to "true" only when the listed POST's answer reached the page and was ok.
  // Waiting for it is how this test sees the answer: an aborted (or failed) answer leaves data-ok "false" and fails the step.
  const answered = () => shot({ steps: [{ click: "#go" }, { waitFor: '#ready[data-ok="true"]' }] });

  test("the listed POST reaches the app and is answered; every other non-GET is aborted and printed", async () => {
    apps.state.kind = "posts";
    const run = await shoot(answered(), 10, { allowPost: ALLOW });
    assert.deepEqual(run.failed, [], `the page never saw the listed POST's answer: ${run.lines.join("\n")}`);
    assert.equal(run.code, 0, run.lines.join("\n"));
    const d = apps.demo.origin;
    // Exactly one non-GET reached the demo app: the listed path, with no query, as a POST.
    assert.deepEqual(apps.demo.nonGet.filter((r) => r !== "POST /api/dev/stand-in-302"), ["POST /api/dev/stand-in"], JSON.stringify(apps.demo.nonGet));
    assert.deepEqual(run.allowed, [`POST ${d}/api/dev/stand-in`, `POST ${d}/api/dev/stand-in-302`], JSON.stringify(run.allowed));
    // HA-861: the same path with an empty query ("…/stand-in?") is not the listed path; it stays aborted.
    abortedAll(run.aborted, [`POST ${d}/api/save`, `POST ${d}/api/dev/stand-in?x=1`, `PUT ${d}/api/dev/stand-in`, `POST ${apps.other.origin}/api/dev/stand-in`, `POST ${d}/api/dev/stand-in?`]);
    assert.deepEqual(apps.other.visits, [], "the non-demo app received a request");
    assert.ok(run.lines.some((l) => l.startsWith(`ALLOWED POST ${d}/api/dev/stand-in `)), run.lines.join("\n"));
  });

  test("a listed POST that answers a redirect is aborted, and the redirect's target is never reached", async () => {
    apps.state.kind = "posts";
    const run = await shoot(posted(), 10, { allowPost: ALLOW });
    assert.equal(run.code, 0, run.lines.join("\n"));
    assert.ok(run.lines.some((l) => l.startsWith(`ABORTED POST ${apps.demo.origin}/api/dev/stand-in-302 `) && /redirect/.test(l)), run.lines.join("\n"));
    assert.deepEqual(apps.other.visits, [], "the redirect target was reached");
  });

  test("control: with no allowPost, no non-GET reaches the app", async () => {
    apps.state.kind = "posts";
    const run = await shoot(posted());
    assert.equal(run.code, 0, run.lines.join("\n"));
    assert.deepEqual(apps.demo.nonGet, [], JSON.stringify(apps.demo.nonGet));
    assert.deepEqual(run.allowed, []);
    assert.ok(run.aborted.includes(`POST ${apps.demo.origin}/api/dev/stand-in`), JSON.stringify(run.aborted));
  });
});

describe("DISCOVERED 261211 item 5: the shot list's hide selectors are not in the picture", () => {
  const desktopFile = (): string => (JSON.parse(manifestText()) as { shots: Record<string, { desktop: { file: string } }> }).shots[SHOT]?.desktop.file ?? "";

  test("a badge listed in hide: the picture is byte-identical to the page without the badge", async () => {
    assert.equal((await shoot()).code, 0);
    const plain = desktopFile();
    root = mkdtempSync(join(tmpdir(), "help-guard-"));
    roots.push(root);
    apps.state.kind = "badge";
    const run = await shoot(shot(), 10, { hide: ["#badge"] });
    assert.equal(run.code, 0, run.lines.join("\n"));
    assert.equal(desktopFile(), plain);
  });

  test("control: the same badge not listed changes the picture", async () => {
    assert.equal((await shoot()).code, 0);
    const plain = desktopFile();
    root = mkdtempSync(join(tmpdir(), "help-guard-"));
    roots.push(root);
    apps.state.kind = "badge";
    const run = await shoot();
    assert.equal(run.code, 0, run.lines.join("\n"));
    assert.notEqual(desktopFile(), plain);
  });
});

describe("R-103: a shot's own hide list is not in that shot's picture", () => {
  const desktopFile = (): string => (JSON.parse(manifestText()) as { shots: Record<string, { desktop: { file: string } }> }).shots[SHOT]?.desktop.file ?? "";

  test("a badge in the shot's hide: the picture is byte-identical to the page without the badge", async () => {
    assert.equal((await shoot()).code, 0);
    const plain = desktopFile();
    root = mkdtempSync(join(tmpdir(), "help-guard-"));
    roots.push(root);
    apps.state.kind = "badge";
    const run = await shoot(shot({ hide: ["#badge"] }));
    assert.equal(run.code, 0, run.lines.join("\n"));
    assert.equal(desktopFile(), plain);
  });

  test("the shot's hide adds to the list's: both selectors are hidden", async () => {
    assert.equal((await shoot()).code, 0);
    const plain = desktopFile();
    root = mkdtempSync(join(tmpdir(), "help-guard-"));
    roots.push(root);
    apps.state.kind = "badge";
    const run = await shoot(shot({ hide: ["#badge"] }), 10, { hide: ["#nothing-here"] });
    assert.equal(run.code, 0, run.lines.join("\n"));
    assert.equal(desktopFile(), plain);
  });

  test("a hide selector that can't be used fails the shot by name; no picture is written", async () => {
    const run = await shoot(shot({ hide: ["::not-a-selector("] }));
    assert.equal(run.code, 1, run.lines.join("\n"));
    assert.equal(run.failed[0]?.id, SHOT);
    assert.match(run.lines.join("\n"), /hide selector ::not-a-selector\( can't be used/);
    assert.equal(existsSync(manifestFile()), false);
  });
});

describe("prompt 199 i: a select step picks an option the way a person does", () => {
  test("the option is picked and the page's change handler runs", async () => {
    apps.state.kind = "select";
    const run = await shoot(shot({ steps: [{ select: "#pick", value: "Sole proprietorship" }, { waitFor: "#ready" }] }));
    assert.equal(run.code, 0, run.lines.join("\n"));
    assert.deepEqual(run.failed, []);
  });

  test("control: a value the select doesn't offer fails the shot by name, and no picture is written", async () => {
    apps.state.kind = "select";
    const run = await shoot(shot({ steps: [{ select: "#pick", value: "Trust" }, { waitFor: "#ready" }] }));
    assert.equal(run.code, 1, run.lines.join("\n"));
    assert.match(run.failed[0]?.reason ?? "", /step 1 .*"select":"#pick".*failed/);
    assert.ok(!existsSync(manifestFile()));
  });
});

describe("R-97: a shot's allowRequest lets out the one PATCH it names, during that shot only", () => {
  const NAMED = { method: "PATCH" as const, path: "/api/check-your-rate" };
  const OTHER = "guard.other";
  const seen = (value: string) => shot({ steps: [{ click: "#go" }, { waitFor: `#ready[data-seen="${value}"]` }] });

  async function shootShots(shots: HelpShot[]): Promise<ShootRun & { lines: string[] }> {
    const lines: string[] = [];
    const [first, ...more] = shots;
    assert.ok(first);
    const run = await runShoot({ root, list: { ...list(first), shots: [first, ...more] }, launch, now: () => new Date("2026-12-10T06:00:00Z"), log: (l) => lines.push(l) });
    return { ...run, lines };
  }

  test("the named PATCH reaches the app once and the page receives its 409; every other non-GET is aborted", async () => {
    apps.state.kind = "patch";
    const run = await shoot({ ...seen("409:nmls_required"), allowRequest: NAMED });
    assert.deepEqual(run.failed, [], `the page never saw the 409: ${run.lines.join("\n")}`);
    assert.equal(run.code, 0, run.lines.join("\n"));
    const d = apps.demo.origin;
    const url = `${d}/api/check-your-rate`;
    assert.deepEqual(apps.demo.nonGet, ["PATCH /api/check-your-rate"], JSON.stringify(apps.demo.nonGet));
    assert.deepEqual(run.allowed, [`PATCH ${url}`], JSON.stringify(run.allowed));
    assert.ok(run.lines.includes(`ALLOWED PATCH ${url} (${SHOT} desktop): the shot's allowRequest names this path`), run.lines.join("\n"));
    abortedAll(run.aborted, [`POST ${url}`, `PUT ${url}`, `DELETE ${url}`, `PATCH ${url}?x=1`, `PATCH ${url}?`, `PATCH ${url}/`, `PATCH ${d}/api/other`, `PATCH ${apps.other.origin}/api/check-your-rate`, `PATCH ${d}/api/patch-redirect`]);
    assert.deepEqual(apps.other.visits, [], "the non-demo app received a request");
  });

  test("the same PATCH during another shot of the same run stays aborted, and that page never gets an answer", async () => {
    apps.state.kind = "patch";
    const run = await shootShots([
      { ...seen("409:nmls_required"), allowRequest: NAMED },
      { ...seen("blocked"), id: OTHER },
    ]);
    assert.deepEqual(run.failed, [], run.lines.join("\n"));
    assert.deepEqual(apps.demo.nonGet, ["PATCH /api/check-your-rate"], JSON.stringify(apps.demo.nonGet));
    assert.equal(run.allowed.length, 1);
    assert.ok(run.lines.some((l) => l.startsWith(`ABORTED PATCH ${apps.demo.origin}/api/check-your-rate (${OTHER} desktop):`)), run.lines.join("\n"));
  });

  test("the naming shot may come second: the shot before it still can't send it", async () => {
    apps.state.kind = "patch";
    const run = await shootShots([
      { ...seen("blocked"), id: OTHER },
      { ...seen("409:nmls_required"), allowRequest: NAMED },
    ]);
    assert.deepEqual(run.failed, [], run.lines.join("\n"));
    assert.deepEqual(apps.demo.nonGet, ["PATCH /api/check-your-rate"], JSON.stringify(apps.demo.nonGet));
  });

  test("both widths of the naming shot get it, and each is logged with its width", async () => {
    apps.state.kind = "patch";
    const run = await shoot({ ...seen("409:nmls_required"), allowRequest: NAMED, widths: ["desktop", "phone"] });
    assert.deepEqual(run.failed, [], run.lines.join("\n"));
    assert.deepEqual(apps.demo.nonGet, ["PATCH /api/check-your-rate", "PATCH /api/check-your-rate"]);
    for (const width of ["desktop", "phone"]) assert.ok(run.lines.some((l) => l.startsWith("ALLOWED PATCH ") && l.includes(`(${SHOT} ${width})`)), width);
  });

  test("a named PATCH that answers a redirect is aborted and never followed", async () => {
    apps.state.kind = "patch";
    const run = await shoot({ ...seen("blocked"), allowRequest: { method: "PATCH", path: "/api/patch-redirect" } });
    assert.deepEqual(run.failed, [], run.lines.join("\n"));
    assert.deepEqual(apps.demo.nonGet, ["PATCH /api/patch-redirect"], "the redirect's target was requested, or the named PATCH was not sent");
    assert.ok(run.lines.some((l) => l.startsWith(`ABORTED PATCH ${apps.demo.origin}/api/patch-redirect `) && /redirect \(307\)/.test(l)), run.lines.join("\n"));
  });

  test("control: with no allowRequest, no PATCH reaches the app", async () => {
    apps.state.kind = "patch";
    const run = await shoot(seen("blocked"));
    assert.deepEqual(run.failed, [], run.lines.join("\n"));
    assert.deepEqual(apps.demo.nonGet, [], JSON.stringify(apps.demo.nonGet));
    assert.deepEqual(run.allowed, []);
  });
});

describe("R-99: a shot's allowRequest may name one POST, during that shot only", () => {
  const NAMED = { method: "POST" as const, path: "/api/settings/extras/people" };
  const OTHER = "guard.other";
  const seen = (value: string) => shot({ steps: [{ click: "#go" }, { waitFor: `#ready[data-seen="${value}"]` }] });

  test("the named POST reaches the app once and the page receives its 409; PUT, DELETE, PATCH and every other POST are aborted", async () => {
    apps.state.kind = "post-named";
    const run = await shoot({ ...seen("409:acceptance_needed"), allowRequest: NAMED });
    assert.deepEqual(run.failed, [], `the page never saw the 409: ${run.lines.join("\n")}`);
    assert.equal(run.code, 0, run.lines.join("\n"));
    const d = apps.demo.origin;
    const url = `${d}/api/settings/extras/people`;
    assert.deepEqual(apps.demo.nonGet, ["POST /api/settings/extras/people"], JSON.stringify(apps.demo.nonGet));
    assert.deepEqual(run.allowed, [`POST ${url}`], JSON.stringify(run.allowed));
    assert.ok(run.lines.includes(`ALLOWED POST ${url} (${SHOT} desktop): the shot's allowRequest names this path`), run.lines.join("\n"));
    abortedAll(run.aborted, [`PUT ${url}`, `DELETE ${url}`, `PATCH ${url}`, `POST ${url}?`, `POST ${url}?x=1`, `POST ${url}/`, `POST ${d}/api/other`, `POST ${apps.other.origin}/api/settings/extras/people`]);
    assert.deepEqual(apps.other.visits, [], "the non-demo app received a request");
  });

  test("the same POST during another shot of the same run stays aborted, and that page never gets an answer", async () => {
    apps.state.kind = "post-named";
    const lines: string[] = [];
    const first: HelpShot = { ...seen("409:acceptance_needed"), allowRequest: NAMED };
    const second: HelpShot = { ...seen("blocked"), id: OTHER };
    const run = await runShoot({ root, list: { ...list(first), shots: [first, second] }, launch, now: () => new Date("2026-12-10T06:00:00Z"), log: (l) => lines.push(l) });
    assert.deepEqual(run.failed, [], lines.join("\n"));
    assert.deepEqual(apps.demo.nonGet, ["POST /api/settings/extras/people"], JSON.stringify(apps.demo.nonGet));
    assert.equal(run.allowed.length, 1);
    assert.ok(lines.some((l) => l.startsWith(`ABORTED POST ${apps.demo.origin}/api/settings/extras/people (${OTHER} desktop):`)), lines.join("\n"));
  });

  test("control: with no allowRequest, the POST never reaches the app", async () => {
    apps.state.kind = "post-named";
    const run = await shoot(seen("blocked"));
    assert.deepEqual(run.failed, [], run.lines.join("\n"));
    assert.deepEqual(apps.demo.nonGet, [], JSON.stringify(apps.demo.nonGet));
    assert.deepEqual(run.allowed, []);
  });
});

describe("R-93: the price mask kind is a known one", () => {
  test("a data-help-mask=\"price\" element is masked with no unknown-kind note", async () => {
    apps.state.kind = "price";
    const run = await shoot();
    assert.equal(run.code, 0, run.lines.join("\n"));
    assert.deepEqual(run.lines.filter((l) => l.startsWith("NOTE ")), []);
  });
});
