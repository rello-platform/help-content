/**
 * The LOCAL kind of shoot (prompt 345): a list that names a local run instead of a Neon branch. The rules, with no
 * browser; the runs are in test/shoot-local.test.ts. PathfinderPro's kind has its own tests, which this change leaves
 * as they were.
 */
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, test } from "node:test";
import pfp from "../shots/pathfinder-pro.shots.js";
import { parseShootArgs, validateShotList } from "./shoot-core.js";
import { checkLocalProbe, localDatabase, localProbeUrl, localRunErrors, madeUpAnswer, readSession, SIGNED_OUT } from "./shoot-local.js";

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
type Loose = Record<string, any>;

const LIST: Loose = {
  app: "rello",
  baseUrl: "http://localhost",
  port: 4390,
  localRun: { answerPort: 4391 },
  modeProbePath: "/help-shoot-mode",
  signInPath: null,
  widths: { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } },
  personas: { owner: "A", firstDay: "A-new", nobody: SIGNED_OUT },
  shots: [{ id: "rallyroo.today.x", persona: "owner", path: "/today", steps: [], alt: "x", markers: [], mask: [], widths: ["desktop", "phone"] }],
};
const errorsFor = (change: (l: Loose) => void): string => {
  const l = clone(LIST);
  change(l);
  const r = validateShotList(l, "rello");
  return r.ok ? "" : r.errors.join("\n");
};

describe("validateShotList: a list that names a local run", () => {
  test("accepts it, with the demo's own role names as personas", () => assert.equal(errorsFor(() => undefined), ""));

  test("refuses another base, a sign-in address, a second origin, a let-out write, a bad answer port", () => {
    const cases: [string, (l: Loose) => void, RegExp][] = [
      ["127.0.0.1 (the session is localhost's)", (l) => (l.baseUrl = "http://127.0.0.1"), /localRun: baseUrl must be exactly http:\/\/localhost/],
      ["https", (l) => (l.baseUrl = "https://localhost"), /localRun: baseUrl/],
      ["another host", (l) => (l.baseUrl = "http://hellorello.app"), /localRun: baseUrl/],
      ["a sign-in address", (l) => (l.signInPath = "/api/dev/sign-in"), /localRun: signInPath must be null/],
      ["an extra origin", (l) => (l.extraOrigins = ["https://localhost:3004"]), /localRun: extraOrigins/],
      ["allowPost", (l) => (l.allowPost = ["/api/dev/x"]), /localRun: allowPost/],
      ["a shot's allowRequest", (l) => (l.shots[0].allowRequest = { method: "POST", path: "/api/x" }), /shots\[0\]\.allowRequest: a local run lets no write out/],
      ["no answer port", (l) => (l.localRun = {}), /localRun\.answerPort/],
      ["the app's own port", (l) => (l.localRun = { answerPort: 4390 }), /localRun\.answerPort/],
      ["a port that is not one", (l) => (l.localRun = { answerPort: 70_000 }), /localRun\.answerPort/],
      ["a host of its own", (l) => (l.localRun = { answerPort: 4391, host: "example.com" }), /localRun: unknown key "host"/],
      ["a database of its own", (l) => (l.localRun = { answerPort: 4391, database: "rello_production" }), /localRun: unknown key "database"/],
      ["not an object", (l) => (l.localRun = true), /localRun: must be/],
      ["a persona that could be a path", (l) => (l.personas.owner = "../A"), /personas\.owner/],
    ];
    for (const [name, change, message] of cases) assert.match(errorsFor(change), message, name);
  });

  test("a step may pick a file from shots/, and only in a local list", () => {
    const step = { upload: "[data-guide='section:profile-photo'] button", file: "shots/fixtures/demo-photo.png" };
    assert.equal(errorsFor((l) => (l.shots[0].steps = [step])), "");
    for (const file of ["/etc/passwd", "shots/../.env.png", "images/rello/x.png", "shots/fixtures/list.csv"]) {
      assert.match(errorsFor((l) => (l.shots[0].steps = [{ ...step, file }])), /steps\[0\]/, file);
    }
    const other = clone(pfp) as Loose;
    other.shots[0].steps = [step];
    assert.equal(validateShotList(other, "pathfinder-pro").ok, false);
  });

  test("a role name is a persona only in a local list", () => {
    const other = clone(pfp) as Loose;
    other.personas.owner = "A";
    assert.equal(validateShotList(other, "pathfinder-pro").ok, false);
  });
});

describe("the local run's mode probe", () => {
  const run = { app: "rello", port: 4390 };
  const url = "http://127.0.0.1:4391/help-shoot-mode";
  const good = { helpShoot: { kind: "local", database: "rello_help_demo", nodeEnv: "development", appPort: 4390 } };

  test("it is asked on 127.0.0.1 at the answer port, whatever the list says of the app", () => {
    assert.equal(localProbeUrl({ modeProbePath: "/help-shoot-mode", localRun: { answerPort: 4391 } }), url);
  });
  test("the database's name comes from the app's, never from the list or the answer", () => {
    assert.equal(localDatabase("rello"), "rello_help_demo");
    assert.equal(localDatabase("harvest-home"), "harvest_home_help_demo");
  });
  test("the demo's own answer passes and names the database", () => assert.deepEqual(checkLocalProbe(url, 200, good, run), { ok: true, branch: "rello_help_demo", persona: null }));

  test("every other answer is refused, with the reason", () => {
    const h = good.helpShoot;
    const cases: [string, number, unknown, RegExp][] = [
      ["another database", 200, { helpShoot: { ...h, database: "rello_production" } }, /rello_help_demo/],
      ["a name that only starts the same", 200, { helpShoot: { ...h, database: "rello_help_demo2" } }, /rello_help_demo/],
      ["no database", 200, { helpShoot: { ...h, database: undefined } }, /rello_help_demo/],
      ["production mode", 200, { helpShoot: { ...h, nodeEnv: "production" } }, /development/],
      ["another app's port", 200, { helpShoot: { ...h, appPort: 3000 } }, /port 4390/],
      ["a Neon branch, PathfinderPro's answer", 200, { helpShoot: { dbBranch: "br-cool-sun-123", nodeEnv: "development" } }, /local/],
      ["everything right but the kind", 200, { helpShoot: { ...h, kind: "preview" } }, /kind local/],
      ["no kind", 200, { helpShoot: { ...h, kind: undefined } }, /kind local/],
      ["both kinds at once", 200, { helpShoot: { ...h, dbBranch: "br-cool-sun-123" } }, /names a Neon branch/],
      ["nothing", 200, null, /local/],
      ["404", 404, null, /404/],
      ["a redirect", 302, null, /redirect/],
      ["500", 500, null, /500/],
    ];
    for (const [name, status, body, message] of cases) {
      const r = checkLocalProbe(url, status, body, run);
      assert.equal(r.ok, false, name);
      if (!r.ok) assert.match(r.reason, message, name);
    }
  });
});

describe("a shot's made-up answer", () => {
  const origin = "http://localhost:4390";
  const shot = { answer: { path: "/api/check", body: { word: "Working" } } };
  const given = (method: string, url: string, list: unknown = LIST, s: unknown = shot) => madeUpAnswer(list, s, method, url, origin);

  test("is given to that one POST, and to nothing else", () => {
    assert.deepEqual(given("POST", `${origin}/api/check`), { word: "Working" });
    for (const method of ["GET", "PUT", "PATCH", "DELETE"]) assert.equal(given(method, `${origin}/api/check`), null, method);
    for (const url of [`${origin}/api/check?a=1`, `${origin}/api/check/more`, `${origin}/api/other`, "http://localhost:3000/api/check", "https://example.com/api/check"]) assert.equal(given("POST", url), null, url);
    assert.equal(given("POST", `${origin}/api/check`, LIST, {}), null, "a shot with none");
  });

  test("is never given for a list that isn't local", () => {
    const { localRun: _gone, ...other } = LIST;
    assert.equal(given("POST", `${origin}/api/check`, other), null);
    assert.equal(given("POST", `${origin}/api/check`, pfp), null);
  });

  test("must be one plain path and one object", () => {
    const errors = (answer: unknown) => localRunErrors({ ...LIST, shots: [{ answer }] });
    assert.deepEqual(errors(shot.answer), []);
    for (const bad of [null, "Working", {}, { path: "/api/check" }, { body: {} }, { ...shot.answer, status: 500 }, { path: "/api/check", body: "Working" }, { path: "/api/check?a=1", body: {} }, { path: "https://example.com/api/check", body: {} }, { path: "/login", body: {} }]) {
      assert.match(errors(bad).join("; "), /shots\[0\]\.answer: must be/, JSON.stringify(bad));
    }
  });
});

describe("readSession: the sign-in file demo.sh writes", () => {
  const NOW = new Date("2026-12-22T12:00:00Z");
  const soon = NOW.getTime() / 1000 + 3600;
  const cookie = { name: "rello_session", value: "made-up-value-7", domain: "localhost", path: "/", expires: soon, httpOnly: true, secure: false, sameSite: "Lax" };
  let dir: string;
  before(() => void (dir = mkdtempSync(join(tmpdir(), "help-session-"))));
  after(() => rmSync(dir, { recursive: true, force: true }));
  const read = (persona: string, state?: unknown) => {
    if (state !== undefined) writeFileSync(join(dir, `session-${persona}.json`), typeof state === "string" ? state : JSON.stringify(state));
    return readSession(dir, persona, NOW);
  };

  test("a fresh one is read; the signed-out persona needs none", () => {
    assert.deepEqual(read("A", { cookies: [cookie], origins: [] }), { ok: true, value: { cookies: [cookie], origins: [] } });
    assert.deepEqual(read(SIGNED_OUT), { ok: true, value: null });
  });

  test("a missing, unreadable, empty, run-out or another site's file is refused, and its value is never in the words", () => {
    const cases: [string, unknown, RegExp][] = [
      ["missing", undefined, /no sign-in file/],
      ["not JSON", "made-up-value-7", /can't be read/],
      ["no cookies", { cookies: [], origins: [] }, /no cookie/],
      ["run out", { cookies: [{ ...cookie, expires: soon - 7200 }], origins: [] }, /has run out/],
      ["a session with no end", { cookies: [{ ...cookie, expires: -1 }], origins: [] }, /has run out/],
      ["another site's", { cookies: [{ ...cookie, domain: "hellorello.app" }], origins: [] }, /not for localhost/],
      ["one good, one not", { cookies: [cookie, { ...cookie, domain: ".hellorello.app" }], origins: [] }, /not for localhost/],
      ["with stored pages", { cookies: [cookie], origins: [{ origin: "https://x.example", localStorage: [] }] }, /stored pages/],
    ];
    for (const [i, [name, state, message]] of cases.entries()) {
      const r = read(`case-${i}`, state);
      assert.equal(r.ok, false, name);
      if (r.ok) continue;
      assert.match(r.errors.join("\n"), message, name);
      assert.doesNotMatch(r.errors.join("\n"), /made-up-value-7/, name);
    }
  });
});

describe("parseShootArgs: --sessions", () => {
  test("names the folder; it needs a value, once", () => {
    assert.deepEqual(parseShootArgs(["--app", "rello", "--sessions", "/tmp/x"]), { ok: true, value: { app: "rello", sessions: "/tmp/x" } });
    assert.equal(parseShootArgs(["--app", "rello", "--sessions"]).ok, false);
    assert.equal(parseShootArgs(["--app", "rello", "--sessions", "/a", "--sessions", "/b"]).ok, false);
  });
});
