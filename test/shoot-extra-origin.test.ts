/**
 * R-95 A-2 (R-101): the runner's one extra origin and its frame-scoped steps, against three small local apps. Needs
 * Chromium (`npm run test:shoot`) and openssl (a throwaway certificate made in before(), trusted nowhere: the browser
 * gets ignoreHTTPSErrors, the probe a test fetch that is handed the certificate).
 *
 * - The demo app (probed, https://127.0.0.1:<p>, and the same app on http for the skip test) frames the second app.
 * - The framed app ("Home Scout": https://localhost:<q>, the list's extraOrigins) records every request it receives.
 *   Its page shows a loading line, then "Website rates" and an Edit button; Edit shows "Step 1 of 6" and sends the
 *   autosave PUT, a POST, a PATCH, a DELETE and a HEAD to itself, a picture from the third app, and a GET that redirects
 *   to the third app.
 * - The third app (http://127.0.0.1:<r>) records every request; anything it receives left both named origins.
 *
 * Servers and temp folders are made in before()/beforeEach(), never in a describe callback (a throw there drops tests).
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer as createHttpServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { createServer as createHttpsServer, request as httpsRequest } from "node:https";
import type { AddressInfo, Socket } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, afterEach, before, beforeEach, describe, test } from "node:test";
import { chromium } from "playwright";
import { LOCAL_COPIES, localCopyUrl, openFencedPage, probeMode, runShoot, type FenceContext, type ShootRun } from "../scripts/shoot-core.js";
import type { HelpShot, HelpShotList } from "../src/types.js";
import { staysOpen } from "./fixture-app/server.js";

const BRANCH = "br-extra-origin-123456";
/** A 1x1 PNG: the local Home Scout's copy of an uploaded logo (R-112 local copies). */
const PIXEL_PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
const PERSONA = "frame-officer";
const SHOT = "frame.designer";
const OTHER_SHOT = "frame.not-named";
const TITLE = "Rate widget designer";

interface FramedState {
  /** How long the framed page shows its loading line before the list; -1: forever. */
  loadingMs: number;
  /** The text in the framed page's masked span (data-help-mask="date"). */
  dateText: string;
  /** The text in a span with no mask: the control that a frame's text does reach the picture. */
  plainText: string;
  /** Draw a Next-style dev badge (<nextjs-portal>) in the framed page. */
  badge: boolean;
  /** Draw a second element whose whole text is "Website rates" (a target matching two). */
  twice: boolean;
  /** Draw look-alikes that only an inexact match would also find: "Website rates · 3 loans" and an "Edit colors" button. */
  lookalikes: boolean;
}

interface Apps {
  framed: FramedState;
  demo: { https: string; http: string };
  hs: { origin: string; requests: string[] };
  third: { origin: string; visits: string[] };
}

let tls: { key: string; cert: string; dir: string };
let apps: Apps;
let root: string;
/** The connection each mode probe came on. */
const probedOn: Socket[] = [];
const servers: Server[] = [];
const sockets = new Set<Socket>();
const roots: string[] = [];

function track(server: Server): void {
  server.on("connection", (s: Socket) => {
    sockets.add(s);
    s.on("close", () => sockets.delete(s));
  });
  servers.push(server);
  staysOpen(server);
}

async function listen(server: Server): Promise<number> {
  track(server);
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve());
  });
  return (server.address() as AddressInfo).port;
}

/** The demo app: the mode probe, and a page that frames the second app by title. */
function demoHandler(hsOrigin: string) {
  return (req: IncomingMessage, res: ServerResponse): void => {
    const path = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
    if (path === "/mode") {
      probedOn.push(req.socket);
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ helpShoot: { dbBranch: BRANCH, nodeEnv: "development", persona: PERSONA } }));
      return;
    }
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
    res.end(
      `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Demo</title>` +
        `<style>body{margin:0;background:#fff;font:16px sans-serif}#target{width:50px;height:30px;background:#16a34a}iframe{border:0;width:460px;height:240px;display:block}</style></head>` +
        `<body><div id="target"></div><iframe title="${TITLE}" src="${hsOrigin}/frame"></iframe></body></html>`,
    );
  };
}

/**
 * R-104: the framed page reports where it is scrolled, by a GET the runner lets out: its scrollY, its view height and
 * the far block's top and bottom in the document. The last report is where the picture was taken.
 */
const SCROLL_REPORT =
  `var reports=0;addEventListener("scroll",function(){var r=document.getElementById("far").getBoundingClientRect();reports+=1;` +
  `fetch("/scrolled?y="+Math.round(scrollY)+"&vh="+innerHeight+"&top="+Math.round(r.top+scrollY)+"&bottom="+Math.round(r.bottom+scrollY)+"&n="+reports,{cache:"no-store"}).then(function(x){return x.text();}).catch(function(){});});`;

/** The framed app's page: loading line, then the list; Edit opens step 1 and sends every request the runner must sort. */
function framedPage(s: FramedState, thirdOrigin: string): string {
  const sends =
    `var send=function(m,u){return fetch(u,{method:m,body:m==="HEAD"?undefined:"{}"}).catch(function(){});};` +
    `Promise.allSettled([send("PUT","/api/admin/widgets/w1"),send("POST","/api/admin/widgets"),send("PATCH","/api/admin/widgets/w1"),send("DELETE","/api/admin/widgets/w1"),send("HEAD","/api/admin/widgets"),fetch("/bounce").catch(function(){})]).then(function(){document.getElementById("step").style.display="block";});`;
  const badge = s.badge ? `<nextjs-portal style="position:fixed;left:0;bottom:0;width:80px;height:28px;background:#dc2626;display:block"></nextjs-portal>` : "";
  const twice = s.twice ? `<div>Website rates</div>` : "";
  const lookalikes = s.lookalikes ? `<div>Website rates · 3 loans</div><button type="button">Edit colors</button>` : "";
  const reveal = s.loadingMs < 0 ? "" : `setTimeout(function(){document.getElementById("loading").remove();document.getElementById("list").style.display="block";},${s.loadingMs});`;
  return (
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Designer</title><style>body{margin:0;background:#f8fafc;font:15px sans-serif}#list,#step{display:none}</style></head><body>` +
    `<p id="loading">Loading your rate widgets…</p>` +
    `<div id="list"><div>Website rates</div>${twice}${lookalikes}<button type="button" id="edit">Edit</button>` +
    `<span data-help-mask="date">${s.dateText}</span> <span id="plain">${s.plainText}</span>` +
    `<img alt="" width="10" height="10" src="${thirdOrigin}/pixel.png"></div>` +
    `<div id="step">Step 1 of 6</div>${badge}<div style="height:1200px"></div><div id="far" style="height:200px;background:#2563eb;color:#fff">Far down</div><div style="height:100px"></div>` +
    `<script>${reveal}${SCROLL_REPORT}document.getElementById("edit").onclick=function(){${sends}};</script></body></html>`
  );
}

async function startApps(): Promise<Apps> {
  const framed: FramedState = { loadingMs: 200, dateText: "Saved Dec 1", plainText: "Plain", badge: false, twice: false, lookalikes: false };
  const thirdVisits: string[] = [];
  const thirdPort = await listen(
    createHttpServer((req, res) => {
      thirdVisits.push(`${req.method ?? "?"} ${req.url ?? ""}`);
      res.writeHead(200, { "Content-Type": "text/plain" });
      res.end("not a named origin");
    }),
  );
  const thirdOrigin = `http://127.0.0.1:${thirdPort}`;
  const hsRequests: string[] = [];
  const hsPort = await listen(
    createHttpsServer({ key: tls.key, cert: tls.cert }, (req, res) => {
      hsRequests.push(`${req.method ?? "?"} ${req.url ?? ""}`);
      const path = new URL(req.url ?? "/", "https://localhost").pathname;
      if (path === "/bounce") {
        res.writeHead(302, { Location: `${thirdOrigin}/after-bounce` });
        res.end();
        return;
      }
      if (path === "/scrolled") {
        res.writeHead(204, { "Cache-Control": "no-store" });
        res.end();
        return;
      }
      if (path === "/identity-logo/abc123.png") {
        res.writeHead(200, { "Content-Type": "image/png", "Cache-Control": "no-store" });
        res.end(PIXEL_PNG);
        return;
      }
      if (path.startsWith("/api/")) {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end('{"ok":true}');
        return;
      }
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
      res.end(framedPage(framed, thirdOrigin));
    }) as unknown as Server,
  );
  const hsOrigin = `https://localhost:${hsPort}`;
  const httpsPort = await listen(createHttpsServer({ key: tls.key, cert: tls.cert }, demoHandler(hsOrigin)) as unknown as Server);
  const httpPort = await listen(createHttpServer(demoHandler(hsOrigin)));
  return {
    framed,
    demo: { https: `https://127.0.0.1:${httpsPort}`, http: `http://127.0.0.1:${httpPort}` },
    hs: { origin: hsOrigin, requests: hsRequests },
    third: { origin: thirdOrigin, visits: thirdVisits },
  };
}

/** The probe's fetch: Node is handed the throwaway certificate for this one call (no process-wide trust). It sends what the probe says. */
const probeFetch: typeof fetch = async (input, init) => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  if (url.startsWith("http:")) return fetch(url, init);
  return new Promise<Response>((resolve, reject) => {
    const req = httpsRequest(url, { method: "GET", ca: tls.cert, headers: Object.fromEntries(new Headers(init?.headers)) }, (res) => {
      const chunks: Buffer[] = [];
      res.on("data", (c: Buffer) => chunks.push(c));
      res.on("end", () => resolve(new Response(Buffer.concat(chunks), { status: res.statusCode ?? 0 })));
      res.on("error", reject);
    });
    req.on("error", reject);
    req.end();
  });
};

const frameSteps = (): HelpShot["steps"] => [
  { frame: TITLE, waitFor: { text: "Website rates" } },
  { frame: TITLE, click: { role: "button", name: "Edit" } },
  { frame: TITLE, waitFor: { text: "Step 1 of 6" } },
];

function shot(over: Partial<HelpShot> = {}): HelpShot {
  return {
    id: SHOT,
    persona: "officer",
    path: "/",
    steps: frameSteps(),
    alt: "The demo page framing the designer.",
    markers: [{ n: 1, kind: "box", target: "#target" }],
    mask: [],
    widths: ["desktop"],
    extraOrigin: apps.hs.origin,
    ...over,
  };
}

function list(shots: HelpShot[], extra: Pick<HelpShotList, "hide"> = {}): HelpShotList {
  const port = Number(new URL(apps.demo.https).port);
  return {
    ...extra,
    app: "fixture",
    baseUrl: "http://127.0.0.1",
    port,
    modeProbePath: "/mode",
    signInPath: null,
    widths: { desktop: { width: 480, height: 300 }, phone: { width: 390, height: 300 } },
    personas: { officer: PERSONA },
    shots,
    extraOrigins: [apps.hs.origin],
  };
}

/** As in shoot-guards: with Chromium's local-network check off, only the runner can stop a request reaching an app. */
const launch = () => chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks"] });

async function shoot(shots: HelpShot[] = [shot()], opts: { https?: boolean; hide?: string[]; settleTimeoutMs?: number; port?: number } = {}): Promise<ShootRun & { lines: string[] }> {
  const lines: string[] = [];
  const l = list(shots, opts.hide ? { hide: opts.hide } : {});
  if (opts.port !== undefined) l.port = opts.port;
  const run = await runShoot({
    root,
    list: l,
    https: opts.https ?? true,
    fetch: probeFetch,
    launch,
    now: () => new Date("2026-12-11T12:00:00Z"),
    log: (line) => lines.push(line),
    ...(opts.settleTimeoutMs !== undefined ? { settleTimeoutMs: opts.settleTimeoutMs } : {}),
  });
  return { ...run, lines };
}

const desktopFile = (): string =>
  (JSON.parse(readFileSync(join(root, "images", "fixture", "manifest.json"), "utf8")) as { shots: Record<string, { desktop: { file: string } }> }).shots[SHOT]?.desktop.file ?? "";

const freshRoot = (): void => {
  root = mkdtempSync(join(tmpdir(), "help-extra-"));
  roots.push(root);
};

before(() => {
  const dir = mkdtempSync(join(tmpdir(), "help-extra-tls-"));
  execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1", "-subj", "/CN=localhost", "-addext", "subjectAltName=DNS:localhost,IP:127.0.0.1", "-keyout", join(dir, "key.pem"), "-out", join(dir, "cert.pem")], { stdio: "pipe" });
  tls = { dir, key: readFileSync(join(dir, "key.pem"), "utf8"), cert: readFileSync(join(dir, "cert.pem"), "utf8") };
});
beforeEach(async () => {
  probedOn.length = 0;
  apps = await startApps();
  freshRoot();
});
afterEach(async () => {
  for (const s of sockets) s.destroy();
  await Promise.all(servers.splice(0).map((s) => new Promise<void>((resolve) => s.close(() => resolve()))));
});
after(() => {
  for (const r of roots) rmSync(r, { recursive: true, force: true });
  if (tls) rmSync(tls.dir, { recursive: true, force: true });
});

const nonGets = (): string[] => apps.hs.requests.filter((r) => !r.startsWith("GET "));

test("prompt 550: over https too, a probe leaves no connection behind for the next one", async () => {
  for (const origin of [apps.demo.https, apps.demo.http]) {
    probedOn.length = 0;
    for (let i = 0; i < 2; i++) {
      assert.equal((await probeMode(origin, "/mode", probeFetch, BRANCH)).ok, true);
      await new Promise((resolve) => setTimeout(resolve, 100)); // a kept connection is free again a moment after the answer
    }
    assert.deepEqual([probedOn.length, new Set(probedOn).size], [2, 2], origin);
  }
});

describe("R-95 A-2: the extra origin, GET only, during the shot that names it", () => {
  test("a shot naming it: the frame draws and its steps run; only GETs reach it; its PUT, POST, PATCH, DELETE and HEAD are aborted", async () => {
    const run = await shoot();
    assert.equal(run.code, 0, run.lines.join("\n"));
    assert.deepEqual(run.shot, [SHOT]);
    assert.ok(apps.hs.requests.includes("GET /frame"), JSON.stringify(apps.hs.requests));
    assert.deepEqual(nonGets(), [], "a non-GET reached the framed app");
    assert.ok(run.extraGets.includes(`GET ${apps.hs.origin}/frame (${SHOT} desktop)`), JSON.stringify(run.extraGets));
    for (const r of ["PUT /api/admin/widgets/w1", "POST /api/admin/widgets", "PATCH /api/admin/widgets/w1", "DELETE /api/admin/widgets/w1", "HEAD /api/admin/widgets"]) {
      const [method, path] = r.split(" ");
      assert.ok(run.aborted.includes(`${method} ${apps.hs.origin}${path}`), `${r} not aborted: ${JSON.stringify(run.aborted)}`);
      assert.ok(run.lines.some((l) => l.startsWith(`ABORTED ${method} ${apps.hs.origin}${path} `) && l.includes("lets only GET out to the extra origin")), run.lines.join("\n"));
    }
    assert.deepEqual(run.allowed, []);
  });

  test("a third origin stays aborted: a picture from it, and a redirect from the extra origin to it", async () => {
    const run = await shoot();
    assert.equal(run.code, 0, run.lines.join("\n"));
    assert.deepEqual(apps.third.visits, [], "the third app received a request");
    assert.ok(run.aborted.includes(`GET ${apps.third.origin}/pixel.png`), JSON.stringify(run.aborted));
    assert.ok(run.aborted.includes(`GET ${apps.third.origin}/after-bounce`), JSON.stringify(run.aborted));
    assert.ok(run.lines.some((l) => l.startsWith(`ABORTED GET ${apps.third.origin}/after-bounce `) && l.includes(`another origin than ${apps.hs.origin}`)), run.lines.join("\n"));
  });

  test("a shot that does not name it gets nothing from it: every request to it is aborted and it receives none", async () => {
    const run = await shoot([shot({ id: OTHER_SHOT, steps: [], extraOrigin: undefined })]);
    assert.equal(run.code, 0, run.lines.join("\n"));
    assert.deepEqual(apps.hs.requests, [], "the framed app received a request in a shot that does not name it");
    assert.ok(run.aborted.includes(`GET ${apps.hs.origin}/frame`), JSON.stringify(run.aborted));
    assert.deepEqual(run.extraGets, []);
  });

  test("two shots in one run: only the naming shot's requests reach it", async () => {
    const run = await shoot([shot({ id: OTHER_SHOT, steps: [], extraOrigin: undefined }), shot()]);
    assert.equal(run.code, 0, run.lines.join("\n"));
    assert.ok(run.extraGets.length > 0);
    assert.ok(run.extraGets.every((g) => g.endsWith(`(${SHOT} desktop)`)), JSON.stringify(run.extraGets));
    assert.ok(run.lines.some((l) => l.startsWith(`ABORTED GET ${apps.hs.origin}/frame (${OTHER_SHOT} desktop): not the probed origin`)), run.lines.join("\n"));
    assert.deepEqual(nonGets(), []);
  });

  test("without --https a shot naming it is skipped by name, the app gets nothing, and the other shots run", async () => {
    const run = await shoot([shot(), shot({ id: OTHER_SHOT, steps: [], extraOrigin: undefined })], { https: false, port: Number(new URL(apps.demo.http).port) });
    assert.deepEqual(run.shot, [OTHER_SHOT], run.lines.join("\n"));
    assert.equal(run.skipped[0]?.id, SHOT);
    assert.match(run.skipped[0]?.reason ?? "", /--https run/);
    assert.deepEqual(apps.hs.requests, []);
  });

  test("a list whose extra origin is not https://localhost:<port> is refused before any browser starts", async () => {
    const l = list([shot()]);
    for (const bad of ["http://localhost:3004", "https://127.0.0.1:3004", `${apps.hs.origin}/`]) {
      const lines: string[] = [];
      const run = await runShoot({ root, list: { ...l, extraOrigins: [bad], shots: [shot({ extraOrigin: bad })] }, https: true, fetch: probeFetch, launch, log: (x) => lines.push(x) });
      assert.equal(run.code, 1, bad);
      assert.match(run.refused ?? "", /extraOrigins\[0\]/, bad);
    }
    assert.deepEqual(apps.hs.requests, []);
  });
});

describe("R-95 A-2: frame-scoped steps find their target by the frame's title", () => {
  test("a frame named by a title no iframe has fails the step by name, and no picture is written", async () => {
    const run = await shoot([shot({ steps: [{ frame: "Licensing and logo editor", waitFor: { text: "Website rates" } }] })], { settleTimeoutMs: 3_000 });
    assert.equal(run.code, 1);
    assert.match(run.failed[0]?.reason ?? "", /step 1 .*Licensing and logo editor/);
    assert.deepEqual(run.shot, []);
  });

  test("a target matching two elements fails the step (it must match exactly one)", async () => {
    apps.framed.twice = true;
    const run = await shoot();
    assert.equal(run.code, 1);
    assert.match(run.failed[0]?.reason ?? "", /step 1 .*strict mode violation/);
  });

  test("targets match exactly: look-alike text and a look-alike button name do not make the step ambiguous", async () => {
    apps.framed.lookalikes = true;
    const run = await shoot();
    assert.equal(run.code, 0, run.lines.join("\n"));
    assert.deepEqual(run.shot, [SHOT]);
  });

  test("the frame's own loading line is waited out; one that never ends fails the shot as never settled", async () => {
    apps.framed.loadingMs = 1_500;
    const settled = await shoot([shot({ steps: [] })]);
    assert.equal(settled.code, 0, settled.lines.join("\n"));
    freshRoot();
    apps.framed.loadingMs = -1;
    const never = await shoot([shot({ steps: [] })], { settleTimeoutMs: 2_000 });
    assert.equal(never.code, 1);
    assert.match(never.failed[0]?.reason ?? "", /never settled.*Loading your rate widgets…/);
  });
});

describe("R-95 A-2: a frame scrollTo step brings its target to the top of the frame's own view", () => {
  test("the picture with the scroll differs from the same shot without it, and both pass", async () => {
    assert.equal((await shoot([shot({ steps: [{ frame: TITLE, waitFor: { text: "Website rates" } }], markers: [] })])).code, 0);
    const still = desktopFile();
    freshRoot();
    const run = await shoot([shot({ steps: [{ frame: TITLE, scrollTo: { text: "Far down" } }], markers: [] })]);
    assert.equal(run.code, 0, run.lines.join("\n"));
    assert.notEqual(desktopFile(), still);
  });

  test("R-104: align end puts the target's foot 24 px above the foot of the frame's view; without it, its top 80 px below the top", async () => {
    const last = (): { y: number; vh: number; top: number; bottom: number } => {
      const hit = apps.hs.requests.filter((r) => r.startsWith("GET /scrolled?")).pop();
      assert.ok(hit, "the framed page reported no scroll");
      const q = new URLSearchParams(hit.slice("GET /scrolled?".length));
      const n = (k: string): number => Number(q.get(k) ?? Number.NaN);
      return { y: n("y"), vh: n("vh"), top: n("top"), bottom: n("bottom") };
    };
    apps.hs.requests.length = 0;
    const end = await shoot([shot({ steps: [{ frame: TITLE, scrollTo: { text: "Far down" }, align: "end" }], markers: [] })]);
    assert.equal(end.code, 0, end.lines.join("\n"));
    const e = last();
    assert.equal(e.y, e.bottom + 24 - e.vh, JSON.stringify(e));
    const endPicture = desktopFile();
    freshRoot();
    apps.hs.requests.length = 0;
    const start = await shoot([shot({ steps: [{ frame: TITLE, scrollTo: { text: "Far down" } }], markers: [] })]);
    assert.equal(start.code, 0, start.lines.join("\n"));
    const s = last();
    assert.equal(s.y, s.top - 80, JSON.stringify(s));
    assert.notEqual(s.y, e.y);
    assert.notEqual(desktopFile(), endPicture);
  });

  test("control: a scrollTo target the frame does not have fails the step by name", async () => {
    const run = await shoot([shot({ steps: [{ frame: TITLE, scrollTo: { text: "Not on the page" } }], markers: [] })]);
    assert.equal(run.code, 1);
    assert.match(run.failed[0]?.reason ?? "", /step 1 .*scrollTo/);
  });
});

describe("R-95 A-2: masks and the hide list apply inside the frame", () => {
  test("a masked date in the frame: the picture is byte-identical whatever the date says", async () => {
    assert.equal((await shoot()).code, 0);
    const first = desktopFile();
    freshRoot();
    apps.framed.dateText = "Saved Dec 9";
    assert.equal((await shoot()).code, 0);
    assert.equal(desktopFile(), first);
  });

  test("control: the frame's unmasked text does change the picture", async () => {
    assert.equal((await shoot()).code, 0);
    const first = desktopFile();
    freshRoot();
    apps.framed.plainText = "Other";
    assert.equal((await shoot()).code, 0);
    assert.notEqual(desktopFile(), first);
  });

  test("Next's dev badge in the frame, listed in hide: the picture is byte-identical to the frame without it", async () => {
    assert.equal((await shoot([shot()], { hide: ["nextjs-portal"] })).code, 0);
    const plain = desktopFile();
    freshRoot();
    apps.framed.badge = true;
    assert.equal((await shoot([shot()], { hide: ["nextjs-portal"] })).code, 0);
    assert.equal(desktopFile(), plain);
  });

  test("R-103: a badge in the frame, in the shot's own hide: the picture is byte-identical to the frame without it", async () => {
    assert.equal((await shoot([shot({ hide: ["nextjs-portal"] })])).code, 0);
    const plain = desktopFile();
    freshRoot();
    apps.framed.badge = true;
    assert.equal((await shoot([shot({ hide: ["nextjs-portal"] })])).code, 0);
    assert.equal(desktopFile(), plain);
  });

  test("control: the same badge not listed changes the picture", async () => {
    assert.equal((await shoot()).code, 0);
    const plain = desktopFile();
    freshRoot();
    apps.framed.badge = true;
    assert.equal((await shoot()).code, 0);
    assert.notEqual(desktopFile(), plain);
  });
});

describe("R-112 (KA ruling 286 item 3): a production-host read answered from the same path on the local extra origin", () => {
  /** Opens the fenced page on the demo app and loads two pictures that name the third app (standing in for the production host). */
  async function loadPictures(copies: FenceContext["localCopies"]): Promise<{ sizes: number[]; lines: string[]; aborted: string[]; extraGets: string[] }> {
    const browser = await launch();
    const lines: string[] = [];
    const aborted: string[] = [];
    const extraGets: string[] = [];
    try {
      const ctx: FenceContext = { browser, origin: apps.demo.https, list: list([shot()]), aborted, allowed: [], extraGets, log: (l) => lines.push(l), ...(copies ? { localCopies: copies } : {}) };
      const fenced = await openFencedPage(ctx, shot(), "desktop", { width: 480, height: 300 }, 1);
      try {
        await fenced.page.goto(`${apps.demo.https}/`, { waitUntil: "load" });
        // A string, not a function: tsx would wrap a function's inner names in a helper the page doesn't have.
        const o = JSON.stringify(apps.third.origin);
        const sizes = (await fenced.page.evaluate(
          `Promise.all(["/identity-logo/abc123.png", "/other/abc123.png"].map(function (p) { return new Promise(function (resolve) { var img = new Image(); img.onload = function () { resolve(img.naturalWidth); }; img.onerror = function () { resolve(-1); }; img.src = ${o} + p; }); }))`,
        )) as number[];
        return { sizes, lines, aborted, extraGets };
      } finally {
        await fenced.context.close();
      }
    } finally {
      await browser.close();
    }
  }
  const copies = (): FenceContext["localCopies"] => [{ from: apps.third.origin, path: /^\/identity-logo\/[a-z0-9]+\.png$/ }];

  test("the named path draws from the local app's same path; the host it names gets nothing; a different path on it stays refused", async () => {
    const r = await loadPictures(copies());
    assert.deepEqual(r.sizes, [1, -1], "the named logo draws (1 px, the local copy); the other path is refused");
    assert.deepEqual(apps.third.visits, [], "the production stand-in received no request at all");
    assert.ok(apps.hs.requests.includes("GET /identity-logo/abc123.png"), "the local extra origin answered the same path");
    assert.ok(r.lines.some((l) => l.startsWith(`LOCAL COPY GET ${apps.third.origin}/identity-logo/abc123.png`)), "the copy is printed");
    assert.ok(r.aborted.includes(`GET ${apps.third.origin}/other/abc123.png`), "the other path is listed as aborted");
  });

  test("control: without local copies (every picture shot) the same read is refused and still reaches nothing", async () => {
    const r = await loadPictures(undefined);
    assert.deepEqual(r.sizes, [-1, -1]);
    assert.deepEqual(apps.third.visits, []);
    assert.ok(!apps.hs.requests.includes("GET /identity-logo/abc123.png"));
  });

  test("localCopyUrl: only GET, no query, only a listed origin and path, only to a localhost extra origin the shot names", () => {
    const l = list([shot()]);
    const ctx = { list: l, localCopies: LOCAL_COPIES };
    const hs = { extraOrigin: apps.hs.origin };
    const logo = "https://thehomescout.app/api/public/identity-logo/cmabc123.png";
    assert.equal(localCopyUrl(ctx, hs, "GET", logo), `${apps.hs.origin}/api/public/identity-logo/cmabc123.png`);
    for (const ext of ["png", "jpg", "jpeg", "gif"]) {
      assert.equal(localCopyUrl(ctx, hs, "GET", `https://thehomescout.app/api/public/identity-logo/cmabc123.${ext}`), `${apps.hs.origin}/api/public/identity-logo/cmabc123.${ext}`, ext);
    }
    // HA-1063: the name must end in .png, .jpg, .jpeg or .gif.
    assert.equal(localCopyUrl(ctx, hs, "GET", "https://thehomescout.app/api/public/identity-logo/cmabc123"), null, "a name with no extension");
    assert.equal(localCopyUrl(ctx, hs, "GET", "https://thehomescout.app/api/public/identity-logo/cmabc123.svg"), null, "another extension");
    assert.equal(localCopyUrl(ctx, hs, "GET", "https://thehomescout.app/api/public/identity-logo/cmabc123.PNG"), null, "an upper-case extension");
    // H-1: any dot-segment spelling is refused, raw or percent-encoded, even one that would normalize back into the logo folder.
    for (const raw of [
      "https://thehomescout.app/api/public/identity-logo/../x.png",
      "https://thehomescout.app/api/public/identity-logo/%2e%2e/x.png",
      "https://thehomescout.app/api/public/identity-logo/%2E%2E/x.png",
      "https://thehomescout.app/api/public/identity-logo/.%2e/x.png",
      "https://thehomescout.app/api/public/identity-logo/a/../cmabc123.png",
      "https://thehomescout.app/api/public/identity-logo/a/%2e%2e/cmabc123.png",
      "https://thehomescout.app/api/public/identity-logo/./cmabc123.png",
      "https://thehomescout.app/api/public/identity-logo/%2e/cmabc123.png",
      "https://thehomescout.app/api/public/identity-logo/..%2fcmabc123.png",
      "https://thehomescout.app/api/public/identity-logo/cmabc123.png/..",
    ]) {
      assert.equal(localCopyUrl(ctx, hs, "GET", raw), null, raw);
    }
    assert.equal(localCopyUrl(ctx, hs, "GET", "https://thehomescout.app/api/admin/identity"), null, "a different production path");
    assert.equal(localCopyUrl(ctx, hs, "GET", "https://thehomescout.app/api/public/identity-logo/../admin/x.png"), null, "a path that leaves the logo folder");
    assert.equal(localCopyUrl(ctx, hs, "GET", `${logo}?v=2`), null, "a query");
    assert.equal(localCopyUrl(ctx, hs, "POST", logo), null, "not a GET");
    assert.equal(localCopyUrl(ctx, hs, "GET", "https://evil.example/api/public/identity-logo/cmabc123.png"), null, "another host");
    assert.equal(localCopyUrl(ctx, {}, "GET", logo), null, "a shot naming no extra origin");
    assert.equal(localCopyUrl({ list: l }, hs, "GET", logo), null, "a picture shot (no local copies)");
    const remote = { list: { ...l, extraOrigins: ["https://thehomescout.app"] }, localCopies: LOCAL_COPIES };
    assert.equal(localCopyUrl(remote, { extraOrigin: "https://thehomescout.app" }, "GET", logo), null, "an extra origin that is not localhost");
  });
});
