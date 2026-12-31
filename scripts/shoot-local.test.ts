/**
 * The LOCAL kind of shoot (prompt 345): a list that names a local run instead of a Neon branch. The rules, with no
 * browser; the runs are in test/shoot-local.test.ts. PathfinderPro's kind has its own tests, which this change leaves
 * as they were.
 */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, test } from "node:test";
import pfp from "../shots/pathfinder-pro.shots.js";
import { parseShootArgs, validateShotList } from "./shoot-core.js";
import { loadShotLists } from "./shoot.js";
import { checkLocalProbe, localDatabase, localProbeUrl, localRunErrors, madeUpAnswer, placeInView, readSession, shotForWidth, SIGNED_OUT, type PlacedShotList } from "./shoot-local.js";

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
      ["served by itself", (l) => (l.localRun.servedBy = "rello"), /localRun\.servedBy: must be another app's slug/],
      ["served by a path", (l) => (l.localRun.servedBy = "../home-scout"), /localRun\.servedBy/],
      ["not an object", (l) => (l.localRun = true), /localRun: must be/],
      ["a persona that could be a path", (l) => (l.personas.owner = "../A"), /personas\.owner/],
    ];
    for (const [name, change, message] of cases) assert.match(errorsFor(change), message, name);
  });

  test("a step may pick a file from shots/, and only in a local list", () => {
    const step = { upload: "[data-guide='section:profile-photo'] button", file: "shots/fixtures/demo-officer.jpg" };
    assert.equal(errorsFor((l) => (l.shots[0].steps = [step])), "");
    for (const file of ["/etc/passwd", "shots/../.env.png", "images/rello/x.png", "shots/fixtures/list.csv"]) {
      assert.match(errorsFor((l) => (l.shots[0].steps = [{ ...step, file }])), /steps\[0\]/, file);
    }
    const other = clone(pfp) as Loose;
    other.shots[0].steps = [step];
    assert.equal(validateShotList(other, "pathfinder-pro").ok, false);
  });

  test("a step may say where something goes in the view at both widths, and only in a local list", () => {
    const step = { place: "#link", top: { desktop: 560, phone: 480 } };
    assert.equal(errorsFor((l) => (l.shots[0].steps = [step])), "");
    for (const bad of [{ ...step, top: { desktop: 560 } }, { ...step, top: { desktop: 560, phone: -1 } }, { ...step, top: 560 }, { ...step, place: "" }, { ...step, click: "#x" }]) {
      assert.match(errorsFor((l) => (l.shots[0].steps = [bad])), /steps\[0\]: must be \{ place/, JSON.stringify(bad));
    }
    const other = clone(pfp) as Loose;
    other.shots[0].steps = [step];
    assert.equal(validateShotList(other, "pathfinder-pro").ok, false);
  });

  test("in a list that isn't local, a desktop on a place step neither compiles nor validates", () => {
    type Step = PlacedShotList["shots"][number]["steps"][number];
    const phone: Step = { place: "#link", top: { phone: 120 } };
    // @ts-expect-error `npm run typecheck` fails here if the type ever takes a desktop again
    const both: Step = { place: "#link", top: { phone: 120, desktop: 560 } };
    const allowed = [phone, both].map((step) => {
      const other = clone(pfp) as unknown as Loose;
      other.shots[0].steps = [step];
      return validateShotList(other, "pathfinder-pro").ok;
    });
    assert.deepEqual(allowed, [true, false]);
  });

  test("placing for the phone picture alone is allowed in any list", () => {
    const step = { place: "#link", top: { phone: 120 } };
    assert.equal(errorsFor((l) => (l.shots[0].steps = [step])), "");
    const other = clone(pfp) as Loose;
    other.shots[0].steps = [step];
    assert.equal(validateShotList(other, "pathfinder-pro").ok, true);
    for (const bad of [{ ...step, top: { phone: -1 } }, { ...step, top: { phone: 4001 } }, { ...step, top: { phone: 1.5 } }, { ...step, top: {} }, { ...step, top: { "desktop,phone": 5 } }, { ...step, place: " " }]) {
      other.shots[0].steps = [bad];
      assert.equal(validateShotList(other, "pathfinder-pro").ok, false, JSON.stringify(bad));
    }
  });

  test("a step may scroll the phone picture alone: the desktop picture's page is not touched", async () => {
    const step = { place: "#link", top: { phone: 16 } };
    assert.equal(errorsFor((l) => (l.shots[0].steps = [step])), "");
    assert.match(errorsFor((l) => (l.shots[0].steps = [{ ...step, top: {} }])), /steps\[0\]: must be \{ place/);
    const untouched = { locator: () => assert.fail("the desktop picture was scrolled") } as unknown as Parameters<typeof placeInView>[0];
    await placeInView(untouched, step, "desktop");
  });

  test("a step's `top` is read key by key: `phone` itself, `desktop` if wanted, nothing else", () => {
    const refused = /steps\[0\]: must be \{ place/;
    const inherited = (own: object): object => Object.assign(Object.create({ phone: 16 }) as object, own);
    for (const [what, top] of [
      ["both names in one key", { "desktop,phone": 16 }],
      ["that key beside phone", { phone: 16, "desktop,phone": 16 }],
      ["an inherited phone", inherited({})],
      ["an inherited phone beside desktop", inherited({ desktop: 16 })],
      ["a hidden phone, undefined", Object.defineProperty({}, "phone", { value: undefined, enumerable: false })],
      ["a hidden phone, -1", Object.defineProperty({}, "phone", { value: -1, enumerable: false })],
      ["a hidden desktop, -1", Object.defineProperty({ phone: 16 }, "desktop", { value: -1, enumerable: false })],
      ["a hidden desktop, 5", Object.defineProperty({ phone: 16 }, "desktop", { value: 5, enumerable: false })],
      ["an inherited desktop", Object.assign(Object.create({ desktop: 1.5 }) as object, { phone: 16 })],
      ["a getter for phone", { get phone() { return 16; } }],
      ["a symbol key", { phone: 16, [Symbol("desktop")]: 5 }],
    ] as const) {
      assert.match(errorsFor((l) => (l.shots[0].steps = [{ place: "#link", top }])), refused, what);
    }
    const plain = [{ phone: 16 }, { desktop: 560, phone: 480 }];
    for (const top of [...plain, ...(JSON.parse(JSON.stringify(plain)) as object[])]) {
      assert.equal(errorsFor((l) => (l.shots[0].steps = [{ place: "#link", top }])), "", JSON.stringify(top));
    }
  });

  test("a shot may keep its markers to the desktop picture, and only in a local list", () => {
    assert.equal(errorsFor((l) => (l.shots[0].phoneMarks = false)), "");
    assert.match(errorsFor((l) => (l.shots[0].phoneMarks = true)), /phoneMarks: must be false, or left out/);
    assert.match(errorsFor((l) => ((l.shots[0].phoneMarks = false), delete l.localRun)), /phoneMarks/);
    const shot = { ...clone(LIST.shots[0]), markers: [{ kind: "box", target: "th" }], phoneMarks: false };
    assert.equal(shotForWidth(LIST, shot, "phone").markers.length, 0);
    assert.equal(shotForWidth(LIST, shot, "desktop").markers.length, 1);
    assert.equal(shotForWidth(LIST, { ...shot, phoneMarks: undefined }, "phone").markers.length, 1);
    assert.equal(shotForWidth({ ...LIST, localRun: undefined }, shot, "phone").markers.length, 1);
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
    assert.equal(given("POST", `${origin}/apps/harvest-home/api/check`), null, "the same path under another app is another address");
  });

  test("is never given for a list that isn't local", () => {
    const { localRun: _gone, ...other } = LIST;
    assert.equal(given("POST", `${origin}/api/check`, other), null);
    assert.equal(given("POST", `${origin}/api/check`, pfp), null);
  });

  test("must be one plain path and one object", () => {
    const errors = (answer: unknown) => localRunErrors({ ...LIST, shots: [{ answer }] });
    assert.deepEqual(errors(shot.answer), []);
    assert.deepEqual(errors({ ...shot.answer, path: "/apps/harvest-home/api/check" }), [], "another app's screen, shown at /apps/<app>");
    for (const bad of [null, "Working", {}, { path: "/api/check" }, { body: {} }, { ...shot.answer, status: 500 }, { path: "/api/check", body: "Working" }, { path: "/api/check?a=1", body: {} }, { path: "https://example.com/api/check", body: {} }, { path: "/login", body: {} }, { path: "/apps/harvest-home/login", body: {} }, { path: "/apps/api/check", body: {} }, { path: "/apps/../api/check", body: {} }, { path: "/apps/a/b/api/check", body: {} }, { path: "/other/harvest-home/api/check", body: {} }]) {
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

describe("an app's second list, drawn by another app (prompt 354)", () => {
  let root: string;
  before(() => (root = mkdtempSync(join(tmpdir(), "help-lists-"))));
  after(() => rmSync(root, { recursive: true, force: true }));
  let n = 0;
  /** Each case in a folder of its own: a module is read once per path. */
  const lists = async (files: Record<string, (l: Loose) => void>, from?: string) => {
    const dir = join(root, String((n += 1)));
    mkdirSync(join(dir, "shots"), { recursive: true });
    for (const [f, change] of Object.entries(files)) {
      const l = clone(LIST);
      change(l);
      writeFileSync(join(dir, "shots", f), `export default ${JSON.stringify(l)};\n`);
    }
    const r = await loadShotLists(dir, "rello", from);
    return r.ok ? { shots: r.value.list.shots.map((s) => s.id), others: r.value.otherShots } : r.errors.join("\n");
  };
  const second = (l: Loose) => {
    l.localRun.servedBy = "home-scout";
    l.shots[0].id = "rallyroo.homeowner-page.x";
  };
  const both = { "rello.shots.ts": () => undefined, "rello.home-scout.shots.ts": second };

  test("each run gets its own list, and the ids of the other one to leave alone", async () => {
    assert.deepEqual(await lists(both), { shots: ["rallyroo.today.x"], others: ["rallyroo.homeowner-page.x"] });
    assert.deepEqual(await lists(both, "home-scout"), { shots: ["rallyroo.homeowner-page.x"], others: ["rallyroo.today.x"] });
  });
  test("refuses a list that isn't there, one that names another app than its file, and an id in both", async () => {
    assert.equal(await lists(both, "the-oven"), "there is no shot list at shots/rello.the-oven.shots.ts");
    assert.match(String(await lists({ ...both, "rello.home-scout.shots.ts": (l) => (second(l), (l.localRun.servedBy = "the-oven")) })), /servedBy must be "home-scout"/);
    assert.match(String(await lists({ ...both, "rello.shots.ts": (l) => (l.localRun.servedBy = "home-scout") })), /shots\/rello\.shots\.ts: localRun\.servedBy must be left out/);
    assert.match(String(await lists({ ...both, "rello.home-scout.shots.ts": (l) => (second(l), (l.shots[0].id = "rallyroo.today.x")) })), /rallyroo\.today\.x is in shots\/rello\.home-scout\.shots\.ts too/);
  });
  test("a broken second list stops the first one's run too", async () => {
    assert.match(String(await lists({ ...both, "rello.home-scout.shots.ts": (l) => (second(l), (l.baseUrl = "https://localhost")) })), /shots\/rello\.home-scout\.shots\.ts: localRun: baseUrl/);
  });
  test("--from names it, and only with an app's slug", () => {
    const parse = (from: string) => parseShootArgs(["--app", "rello", "--from", from, "--sessions", "/x"]);
    assert.deepEqual(parse("home-scout"), { ok: true, value: { app: "rello", sessions: "/x", from: "home-scout" } });
    assert.equal(parse("../x").ok, false);
  });
});

describe("HA-1243: every picture's description, in every list this repo has", () => {
  const root = join(import.meta.dirname, "..");
  const files = readdirSync(join(root, "shots")).filter((f) => f.endsWith(".shots.ts"));
  test("is the same in the manifest, which is what a reader's screen reader says", async () => {
    let compared = 0;
    for (const f of files) {
      const { default: list } = (await import(join(root, "shots", f))) as { default: { app: string; shots: { id: string; alt: string }[] } };
      const { shots } = JSON.parse(readFileSync(join(root, "images", list.app, "manifest.json"), "utf8")) as { shots: Record<string, { alt: string }> };
      for (const s of list.shots) {
        const entry = shots[s.id];
        if (!entry) continue; // not taken yet: the build says so
        assert.equal(entry.alt, s.alt, `${f}: ${s.id}`);
        compared += 1;
      }
    }
    assert.ok(compared > 100, `compared ${compared}`);
  });
});
