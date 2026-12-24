/**
 * Prompt 469: the video recorder on an app's own local demo (a list that names `localRun`), as test/shoot-local.test.ts for the
 * pictures. The fixture app counts what reaches it: a refused run must have asked it for nothing and started no browser.
 */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, afterEach, beforeEach, describe, test } from "node:test";
import type { HelpVideoAction, RecordOptions } from "../scripts/record-core.js";
import { SIGNED_OUT } from "../scripts/shoot-local.js";
import type { HelpShotList } from "../src/types.js";
import { startFixture, type Fixture } from "./fixture-app/server.js";
import { film, sceneOf, shotList, SLUG } from "./record-kit.js";

let app: Fixture;
let demo: { server: Server; port: number; answer: { status: number; body: unknown; headers?: Record<string, string> } };
let work: string;
let sessions: string;
const folders: string[] = [];
const folder = (name: string): string => {
  const d = mkdtempSync(join(tmpdir(), name));
  folders.push(d);
  return d;
};
const signIn = (persona: string, cookie: Record<string, unknown> = {}): void =>
  writeFileSync(join(sessions, `session-${persona}.json`), JSON.stringify({ cookies: [{ name: "fixture_persona", value: persona, domain: "localhost", path: "/", expires: Math.floor(Date.now() / 1000) + 3600, httpOnly: true, secure: false, sameSite: "Lax", ...cookie }], origins: [] }));

/**
 * The app and the demo's answering process, new for each test. Asked for by the suites that use them and not for the whole file:
 * hooks of the file also run for a suite whose tests run side by side, which then share `app` and `demo` and leave all but the last pair open.
 */
const withDemo = (): void => {
  beforeEach(async () => {
    app = await startFixture({ persona: null });
    work = folder("help-record-local-");
    sessions = folder("help-record-sessions-");
    const server = createServer((_req, res) => {
      res.writeHead(demo.answer.status, { "Content-Type": "application/json", ...demo.answer.headers });
      res.end(JSON.stringify(demo.answer.body));
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    demo = { server, port: (server.address() as AddressInfo).port, answer: { status: 200, body: { helpShoot: good() } } };
    signIn("owner");
    signIn("newcomer");
  });
  afterEach(async () => {
    demo.server.closeAllConnections();
    await Promise.all([app.close(), new Promise((resolve) => demo.server.close(resolve))]);
  });
};
after(() => {
  for (const f of folders) rmSync(f, { recursive: true, force: true });
});

const good = () => ({ kind: "local", database: "fixture_help_demo", nodeEnv: "development", appPort: app.port });
const local = (over: Record<string, unknown> = {}): HelpShotList => shotList(app.port, { baseUrl: "http://localhost", modeProbePath: "/help-shoot-mode", localRun: { answerPort: demo.port }, personas: { officer: "owner", newcomer: "newcomer", nobody: SIGNED_OUT }, ...over });
const signedInAs = (who: string): HelpVideoAction[] => [{ waitFor: who ? `#status:text-is("${who}")` : "body:has(#status:empty)" }, { hold: 0.2 }];
const run = (list = local(), over: Partial<RecordOptions> = {}, scenes = [sceneOf("/", signedInAs("owner"))]) => film(work, list, scenes, { sessions, ...over });

describe("a video is filmed from the local demo", { concurrency: false }, () => {
  withDemo();
  test("everyone the plan names is signed in, in one run, and the demo's own process is the one asked", async () => {
    const r = await run(local(), {}, [sceneOf("/", signedInAs("owner")), sceneOf("/", signedInAs("newcomer"), { step: 2, persona: "newcomer" }), sceneOf("/", signedInAs(""), { step: 3, persona: "nobody" })]);
    assert.equal(r.code, 0, r.lines.join("\n"));
    assert.deepEqual([r.recorded, r.skipped], [[1, 2, 3], []]);
    assert.equal(r.modeLine, `RECORD app=fixture article=${SLUG} base=http://localhost:${app.port} db=fixture_help_demo branch-expires=not-given mode=local-demo`);
    assert.equal(app.probes, 0);
  });
  test("a save reaches the demo, and a write to anywhere else is still stopped", async () => {
    const r = await run(local(), {}, [sceneOf("/", [{ click: "#save" }, { click: "#off" }])]);
    assert.equal(r.code, 0, r.lines.join("\n"));
    assert.deepEqual(app.writes, ["POST /api/save"]);
    assert.deepEqual(r.allowed, [`POST http://localhost:${app.port}/api/save`]);
    assert.ok(r.aborted.includes("POST http://192.0.2.1/api/save"), JSON.stringify(r.aborted));
  });
  test("with --step, only that step's person needs a sign-in file", async () => {
    rmSync(join(sessions, "session-newcomer.json"));
    const scenes = [sceneOf("/", signedInAs("owner")), sceneOf("/", signedInAs("newcomer"), { step: 2, persona: "newcomer" })];
    assert.deepEqual((await run(local(), { step: 1 }, scenes)).recorded, [1]);
    assert.match((await run(local(), {}, scenes)).refused ?? "", /session-newcomer\.json: there is no sign-in file/);
  });
});

describe("refused before the app is asked for anything or a browser opens", { concurrency: false }, () => {
  withDemo();
  const answer = (over: Record<string, unknown>) => void (demo.answer.body = { helpShoot: { ...good(), ...over } });
  const cases: [string, () => { list?: HelpShotList; over?: Partial<RecordOptions> } | void, RegExp][] = [
    ["another database", () => answer({ database: "rello" }), /does not name the database fixture_help_demo/],
    ["production mode", () => answer({ nodeEnv: "production" }), /is not in development mode/],
    ["a demo for another port", () => answer({ appPort: 1 }), /is not for the app on port/],
    ["a demo that names a Neon branch", () => answer({ dbBranch: "br-cool-sun-123" }), /names a Neon branch as well/],
    ["a 404", () => void (demo.answer = { status: 404, body: {} }), /answered 404/],
    ["a redirect to a good answer", () => void (demo.answer = { status: 302, body: {}, headers: { Location: "/help-shoot-mode" } }), /a redirect/],
    ["no answer at all", () => ({ list: local({ localRun: { answerPort: 9 } }) }), /got no answer/],
    ["another host", () => ({ list: local({ baseUrl: "http://192.0.2.1" }) }), /not localhost or 127\.0\.0\.1/],
    ["127.0.0.1, where the sign-in is no good", () => ({ list: local({ baseUrl: "http://127.0.0.1" }) }), /baseUrl must be exactly http:\/\/localhost/],
    ["a second origin", () => ({ list: local({ extraOrigins: ["https://localhost:3004"] }) }), /extraOrigins must be left out/],
    ["no --sessions", () => ({ over: { sessions: undefined } }), /--sessions <folder> must say where/],
    ["no sign-in file", () => void rmSync(join(sessions, "session-owner.json")), /session-owner\.json: there is no sign-in file/],
    ["a sign-in that has run out", () => signIn("owner", { expires: 1 }), /the sign-in has run out/],
    ["a sign-in for another site", () => signIn("owner", { domain: "hellorello.app" }), /not for localhost/],
    ["--db-branch", () => ({ over: { dbBranch: "br-cool-sun-123" } }), /this list names a local run/],
    ["--branch-expires", () => ({ over: { branchExpires: "2026-12-30T00:00:00Z" } }), /this list names a local run/],
    ["--https", () => ({ over: { https: true } }), /this list names a local run/],
    ["--sessions for an app on a demo branch", () => ({ list: shotList(app.port) }), /--sessions is for a list that names a local run/],
  ];
  for (const [name, arrange, why] of cases) {
    test(name, async () => {
      const { list, over } = arrange() ?? {};
      const r = await run(list, { launch: () => Promise.reject(new Error("no browser may start")), ...over });
      assert.equal(r.code, 1);
      assert.match(r.refused ?? "", why);
      assert.equal(app.asked, 0, "the app was asked for something");
      assert.equal(existsSync(join(work, SLUG)), false);
    });
  }
});

describe("the record command", { concurrency: true }, () => {
  const cli = (...args: string[]): Promise<{ code: number | null; said: string }> =>
    new Promise((resolve, reject) => {
      const p = spawn(process.execPath, ["--import", "tsx", "scripts/record.ts", "--article", "get-started-with-signature", ...args], { stdio: ["ignore", "pipe", "pipe"] });
      let said = "";
      for (const s of [p.stdout, p.stderr]) s.on("data", (c: Buffer) => void (said += c.toString()));
      p.on("error", reject);
      p.on("close", (code) => resolve({ code, said }));
    });
  test("--sessions without a folder is a bad argument", async () => {
    for (const args of [["--sessions"], ["--sessions", "--step", "1"]]) {
      const r = await cli("--app", "pathfinder-pro", "--work", tmpdir(), ...args);
      assert.equal(r.code, 2, r.said);
      assert.match(r.said, /--sessions needs the folder[^]*usage: .*\[--sessions <folder>\]/);
    }
  });
  test("--sessions reaches the run: PathfinderPro, on a demo branch, refuses it", async () => {
    const r = await cli("--app", "pathfinder-pro", "--work", tmpdir(), "--sessions", tmpdir());
    assert.equal(r.code, 1, r.said);
    assert.match(r.said, /RECORD REFUSED app=pathfinder-pro reason=--sessions is for a list that names a local run/);
  });
  test("a work folder in the repository is refused, so no picture lands there", async () => {
    const r = await cli("--app", "pathfinder-pro", "--work", "shots");
    assert.equal(r.code, 2, r.said);
    assert.match(r.said, /--work must be outside the repo/);
  });
});
