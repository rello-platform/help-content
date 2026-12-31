/**
 * The screenshot runner's pure parts (no browser): arguments, the shot list's shape, the base check, and the
 * needs-a-look file the build prints. The browser tests are test/shoot.test.ts (`npm run test:shoot`).
 */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, test } from "node:test";
import pfp from "../shots/pathfinder-pro.shots.js";
import type { HelpShotList } from "../src/types.js";
import { needsALookLines, needsALookPath, writeNeedsALook } from "./needs-a-look.js";
import { allowedPost, allowedRequest, checkBase, extraOriginVerdict, parseShootArgs, runShoot, validateShotList } from "./shoot-core.js";

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

describe("parseShootArgs", () => {
  test("reads --app, --only, --db-branch and --branch-expires", () => {
    assert.deepEqual(parseShootArgs(["--app", "pathfinder-pro"]), { ok: true, value: { app: "pathfinder-pro" } });
    assert.deepEqual(parseShootArgs(["--app", "pathfinder-pro", "--only", "pfp.account-menu.open", "--db-branch", "br-cool-sun-123", "--branch-expires", "2026-12-17T00:00:00Z"]), {
      ok: true,
      value: { app: "pathfinder-pro", only: "pfp.account-menu.open", dbBranch: "br-cool-sun-123", branchExpires: "2026-12-17T00:00:00.000Z" },
    });
  });

  test("refuses a missing app, a flag with no value, an unknown flag, a bad expiry", () => {
    for (const argv of [[], ["--app"], ["--app", "--only"], ["--app", "pathfinder-pro", "--force"], ["--app", "pathfinder-pro", "--branch-expires", "soon"], ["--app", "pathfinder-pro", "--app", "x"], ["--app", "Path Finder"]]) {
      const r = parseShootArgs(argv);
      assert.equal(r.ok, false, JSON.stringify(argv));
    }
  });
});

describe("validateShotList", () => {
  test("PathfinderPro's shot list is valid", () => {
    const r = validateShotList(pfp, "pathfinder-pro");
    assert.equal(r.ok, true, r.ok ? "" : r.errors.join("\n"));
  });

  test("refuses the wrong app, a bad port, a shot without desktop, an unknown persona, a duplicate id, an empty alt, a bad step", () => {
    const cases: [string, (l: Record<string, any>) => void, RegExp][] = [
      ["other app", (l) => (l.app = "harvest-home"), /app/],
      ["port", (l) => (l.port = 0), /port/],
      ["probe path", (l) => (l.modeProbePath = "api/x"), /modeProbePath/],
      ["phone only", (l) => (l.shots[0].widths = ["phone"]), /desktop/],
      ["persona", (l) => (l.shots[0].persona = "nobody"), /persona/],
      ["duplicate", (l) => l.shots.push(clone(l.shots[0])), /duplicate/],
      ["alt", (l) => (l.shots[0].alt = " "), /alt/],
      ["step", (l) => (l.shots[0].steps = [{ hover: "x" }]), /steps\[0\]/],
      ["select without a value", (l) => (l.shots[0].steps = [{ select: "#x" }]), /steps\[0\]/],
      ["select with a number", (l) => (l.shots[0].steps = [{ select: "#x", value: 3 }]), /steps\[0\]/],
      ["select with an empty selector", (l) => (l.shots[0].steps = [{ select: " ", value: "a" }]), /steps\[0\]/],
      ["marker target", (l) => (l.shots[0].markers = [{ kind: "circle", target: "" }]), /target/],
      ["marker kind", (l) => (l.shots[0].markers = [{ kind: "arrow", target: "a" }]), /kind/],
      ["shot id", (l) => (l.shots[0].id = "Menu Open"), /id/],
      ["width size", (l) => (l.widths.phone = { width: 390.5, height: 844 }), /widths\.phone/],
    ];
    for (const [name, mutate, message] of cases) {
      const l = clone(pfp) as Record<string, any>;
      mutate(l);
      const r = validateShotList(l, "pathfinder-pro");
      assert.equal(r.ok, false, name);
      if (!r.ok) assert.match(r.errors.join("\n"), message, name);
    }
  });
});

describe("validateShotList: a shot's own viewport height (R-59)", () => {
  test("accepts a desktop height, a phone height, both, and 4000", () => {
    for (const height of [{ desktop: 1200 }, { phone: 2000 }, { desktop: 1200, phone: 1000 }, { desktop: 4000 }]) {
      const l = clone(pfp) as Record<string, any>;
      l.shots[0].height = height;
      const r = validateShotList(l, "pathfinder-pro");
      assert.equal(r.ok, true, `${JSON.stringify(height)}: ${r.ok ? "" : r.errors.join("; ")}`);
    }
  });

  test("refuses a non-number, 0 or less, more than 4000, a fraction, another width, an empty or non-object height", () => {
    const cases: [string, unknown][] = [
      ["string", { desktop: "1200" }],
      ["null", { desktop: null }],
      ["NaN", { desktop: Number.NaN }],
      ["zero", { desktop: 0 }],
      ["negative", { phone: -5 }],
      ["over 4000", { desktop: 4001 }],
      ["infinity", { desktop: Number.POSITIVE_INFINITY }],
      ["fraction", { desktop: 1200.5 }],
      ["other width", { tablet: 1000 }],
      ["empty", {}],
      ["bare number", 1200],
      ["list", [1200]],
    ];
    for (const [name, height] of cases) {
      const l = clone(pfp) as Record<string, any>;
      l.shots[0].height = height;
      const r = validateShotList(l, "pathfinder-pro");
      assert.equal(r.ok, false, name);
      if (!r.ok) assert.match(r.errors.join("\n"), /shots\[0\]\.height/, name);
    }
  });
});

describe("checkBase", () => {
  test("accepts localhost and 127.0.0.1 and joins the port", () => {
    assert.deepEqual(checkBase({ baseUrl: "http://localhost", port: 3006 }), { ok: true, value: "http://localhost:3006" });
    assert.deepEqual(checkBase({ baseUrl: "http://127.0.0.1/", port: 4000 }), { ok: true, value: "http://127.0.0.1:4000" });
  });

  test("refuses every other host, a port in the base, a path, credentials", () => {
    for (const baseUrl of ["http://example.com", "http://localhost.example.com", "http://127.0.0.2", "http://[::1]", "http://localhost:3006", "http://localhost/app", "http://a@localhost", "http://localhost?x=1", "file:///tmp", "not a url"]) {
      assert.equal(checkBase({ baseUrl, port: 3006 }).ok, false, baseUrl);
    }
  });
});

describe("needs-a-look.json", () => {
  let root = "";
  before(() => {
    root = mkdtempSync(join(tmpdir(), "help-look-"));
    mkdirSync(join(root, "images", "pathfinder-pro"), { recursive: true });
  });
  after(() => rmSync(root, { recursive: true, force: true }));

  test("the build prints one NEEDS A LOOK line per entry, with the articles", () => {
    writeNeedsALook(root, "pathfinder-pro", [
      { id: "pfp.b", width: "phone", changed: 0.0345, file: "pfp.b.phone.12345678.webp", articles: ["two"] },
      { id: "pfp.a", width: "desktop", changed: null, file: "pfp.a.desktop.abcdef12.webp", articles: ["one", "two"] },
    ]);
    assert.deepEqual(needsALookLines(root, "pathfinder-pro"), [
      "NEEDS A LOOK pathfinder-pro pfp.a desktop: new picture → images/pathfinder-pro/pfp.a.desktop.abcdef12.webp · articles: one, two",
      "NEEDS A LOOK pathfinder-pro pfp.b phone: 3.45 % changed → images/pathfinder-pro/pfp.b.phone.12345678.webp · articles: two",
    ]);
  });

  test("an empty list or no file prints nothing", () => {
    writeNeedsALook(root, "pathfinder-pro", []);
    assert.deepEqual(needsALookLines(root, "pathfinder-pro"), []);
    assert.deepEqual(needsALookLines(root, "no-such-app"), []);
  });

  test("an unreadable file is a line, never a throw", () => {
    writeFileSync(needsALookPath(root, "pathfinder-pro"), "{ not json");
    const lines = needsALookLines(root, "pathfinder-pro");
    assert.equal(lines.length, 1);
    assert.match(lines[0] ?? "", /^NEEDS A LOOK pathfinder-pro: images\/pathfinder-pro\/needs-a-look\.json can't be read/);
    writeFileSync(needsALookPath(root, "pathfinder-pro"), JSON.stringify({ app: "pathfinder-pro", shots: [{ id: 3 }] }));
    assert.match(needsALookLines(root, "pathfinder-pro")[0] ?? "", /can't be read/);
  });

  test("an entry with no articles says so", () => {
    writeNeedsALook(root, "pathfinder-pro", [{ id: "pfp.c", width: "desktop", changed: 0.5, file: "pfp.c.desktop.00000000.webp", articles: [] }]);
    assert.match(needsALookLines(root, "pathfinder-pro")[0] ?? "", /articles: none yet$/);
  });
});

describe("HA-160: the mode probe's 5 s deadline covers the whole answer, body included", () => {
  let root = "";
  before(() => {
    root = mkdtempSync(join(tmpdir(), "help-probe-"));
  });
  after(() => rmSync(root, { recursive: true, force: true }));

  test("a 200 whose JSON body never finishes is refused within the deadline, in one line, with nothing written", async () => {
    // The auditor's input: headers arrive at once, the body never settles.
    const stalled = (async () => ({ status: 200, json: () => new Promise(() => undefined), body: null })) as unknown as typeof fetch;
    const lines: string[] = [];
    const started = Date.now();
    let timer: NodeJS.Timeout | undefined;
    const outcome = await Promise.race([
      runShoot({ root, list: clone(pfp) as unknown as HelpShotList, fetch: stalled, log: (l) => lines.push(l) }),
      new Promise<"pending">((resolve) => (timer = setTimeout(() => resolve("pending"), 7_000))),
    ]).finally(() => clearTimeout(timer));
    assert.notEqual(outcome, "pending", "runShoot was still pending 7 s after the probe started");
    if (outcome === "pending") return;
    assert.ok(Date.now() - started >= 4_900, "refused at the deadline, not before");
    assert.equal(outcome.code, 1);
    assert.match(outcome.refused ?? "", /mode probe .* did not finish within 5 s/);
    assert.equal(lines.length, 1);
    assert.match(lines[0] ?? "", /^SHOOT REFUSED app=pathfinder-pro /);
  });
});

describe("validateShotList: allowPost and hide (R-89; DISCOVERED 261211 items 2 and 5)", () => {
  test("accepts a dev-route allowPost list and a hide list, and both left out", () => {
    for (const extra of [{}, { allowPost: ["/api/dev/help-shoot-signature-host/v1/install-html"] }, { hide: ["nextjs-portal"] }, { allowPost: ["/api/dev/a", "/api/dev/b"], hide: ["#x", ".y"] }]) {
      const l = { ...(clone(pfp) as Record<string, any>), ...extra };
      const r = validateShotList(l, "pathfinder-pro");
      assert.equal(r.ok, true, `${JSON.stringify(extra)}: ${r.ok ? "" : r.errors.join("; ")}`);
    }
  });

  test("refuses an allowPost path that is not a plain /api/dev/ path, more than 4, a duplicate; a bad hide list", () => {
    const cases: [string, Record<string, unknown>, RegExp][] = [
      ["not a list", { allowPost: "/api/dev/a" }, /allowPost/],
      ["empty list", { allowPost: [] }, /allowPost/],
      ["not /api/dev/", { allowPost: ["/api/save"] }, /allowPost\[0\]/],
      ["no leading slash", { allowPost: ["api/dev/a"] }, /allowPost\[0\]/],
      ["protocol-relative", { allowPost: ["//api/dev/a"] }, /allowPost\[0\]/],
      ["full URL", { allowPost: ["http://localhost:3006/api/dev/a"] }, /allowPost\[0\]/],
      ["query", { allowPost: ["/api/dev/a?x=1"] }, /allowPost\[0\]/],
      ["fragment", { allowPost: ["/api/dev/a#x"] }, /allowPost\[0\]/],
      ["dot segment", { allowPost: ["/api/dev/../save"] }, /allowPost\[0\]/],
      ["encoded", { allowPost: ["/api/dev/%2e%2e/save"] }, /allowPost\[0\]/],
      ["bare prefix", { allowPost: ["/api/dev/"] }, /allowPost\[0\]/],
      ["non-string", { allowPost: [7] }, /allowPost\[0\]/],
      ["duplicate", { allowPost: ["/api/dev/a", "/api/dev/a"] }, /allowPost/],
      ["five", { allowPost: ["/api/dev/a", "/api/dev/b", "/api/dev/c", "/api/dev/d", "/api/dev/e"] }, /allowPost/],
      ["hide not a list", { hide: "nextjs-portal" }, /hide/],
      ["hide empty list", { hide: [] }, /hide/],
      ["hide blank", { hide: [" "] }, /hide\[0\]/],
    ];
    for (const [name, extra, message] of cases) {
      const l = { ...(clone(pfp) as Record<string, any>), ...extra };
      const r = validateShotList(l, "pathfinder-pro");
      assert.equal(r.ok, false, name);
      if (!r.ok) assert.match(r.errors.join("\n"), message, name);
    }
  });
});

describe("validateShotList: a shot's own hide list (R-103: Home Scout's save line in the five rate-widget shots)", () => {
  const withShotHide = (hide: unknown): Record<string, any> => {
    const l = clone(pfp) as Record<string, any>;
    l.shots[0].hide = hide;
    return l;
  };

  test("accepts a shot's hide list of CSS selectors, and a shot without one", () => {
    for (const hide of [undefined, ["[data-builder-save-status][data-kind='error']"], ["#x", ".y ~ button"]]) {
      const r = validateShotList(hide === undefined ? clone(pfp) : withShotHide(hide), "pathfinder-pro");
      assert.equal(r.ok, true, `${JSON.stringify(hide)}: ${r.ok ? "" : r.errors.join("; ")}`);
    }
  });

  test("refuses a shot hide that is not a list, an empty list, a blank or non-string selector", () => {
    const cases: [string, unknown, RegExp][] = [
      ["not a list", "#x", /shots\[0\]\.hide/],
      ["empty list", [], /shots\[0\]\.hide/],
      ["blank", [" "], /shots\[0\]\.hide\[0\]/],
      ["non-string", [7], /shots\[0\]\.hide\[0\]/],
      ["second blank", ["#x", ""], /shots\[0\]\.hide\[1\]/],
    ];
    for (const [name, hide, msg] of cases) {
      const r = validateShotList(withShotHide(hide), "pathfinder-pro");
      assert.equal(r.ok, false, name);
      if (!r.ok) assert.match(r.errors.join("\n"), msg, name);
    }
  });
});

describe("allowedPost: the exact listed path on the probed origin, and nothing in the raw URL after it (R-89, HA-861)", () => {
  const ORIGIN = "http://localhost:3006";
  const list = { allowPost: ["/api/dev/stand-in", "/api/dev/help-shoot-signature-host/v1/install-html"] };

  test("admits each listed path, exactly, on the probed origin", () => {
    for (const url of [`${ORIGIN}/api/dev/stand-in`, `${ORIGIN}/api/dev/help-shoot-signature-host/v1/install-html`]) {
      assert.equal(allowedPost(list, url, ORIGIN), true, url);
    }
    assert.equal(allowedPost({ allowPost: ["/api/dev/stand-in"] }, "http://127.0.0.1:4500/api/dev/stand-in", "http://127.0.0.1:4500"), true);
  });

  test("HA-861: refuses a raw URL holding ? or #, even when the parsed search and hash are empty", () => {
    // The auditor's inputs: new URL() drops an empty ? or #, so URL.search and URL.hash alone cannot see them.
    for (const url of [`${ORIGIN}/api/dev/stand-in?`, `${ORIGIN}/api/dev/stand-in#`, `${ORIGIN}/api/dev/stand-in?#`]) {
      assert.equal(new URL(url).search + new URL(url).hash, "", `${url}: the control must have an empty parsed search and hash`);
      assert.equal(allowedPost(list, url, ORIGIN), false, url);
    }
  });

  test("refuses a query, a fragment, another path, a longer path, another origin, a bad URL, and no list", () => {
    const cases: [string, Pick<HelpShotList, "allowPost">, string][] = [
      ["query", list, `${ORIGIN}/api/dev/stand-in?x=1`],
      ["fragment", list, `${ORIGIN}/api/dev/stand-in#x`],
      ["fragment holding ?", list, `${ORIGIN}/api/dev/stand-in#?`],
      ["another path", list, `${ORIGIN}/api/save`],
      ["longer path", list, `${ORIGIN}/api/dev/stand-in/more`],
      ["prefix only", list, `${ORIGIN}/api/dev/stand`],
      ["trailing slash", list, `${ORIGIN}/api/dev/stand-in/`],
      ["another port", list, "http://localhost:3007/api/dev/stand-in"],
      ["another host", list, "http://127.0.0.1:3006/api/dev/stand-in"],
      ["not a URL", list, "/api/dev/stand-in"],
      ["no allowPost", {}, `${ORIGIN}/api/dev/stand-in`],
      ["empty allowPost", { allowPost: [] }, `${ORIGIN}/api/dev/stand-in`],
    ];
    for (const [name, l, url] of cases) assert.equal(allowedPost(l, url, ORIGIN), false, name);
  });
});

describe("validateShotList: a shot's allowRequest (R-97)", () => {
  const withShot = (allowRequest: unknown): Record<string, any> => {
    const l = clone(pfp) as Record<string, any>;
    l.shots[0].allowRequest = allowRequest;
    return l;
  };

  test("accepts one PATCH to a plain /api/ path", () => {
    for (const path of ["/api/check-your-rate", "/api/dev/stand-in", "/api/a/b-c_d.e/1"]) {
      const r = validateShotList(withShot({ method: "PATCH", path }), "pathfinder-pro");
      assert.equal(r.ok, true, `${path}: ${r.ok ? "" : r.errors.join("; ")}`);
    }
  });

  test("R-99: accepts one POST to a plain /api/ path, as PATCH", () => {
    for (const path of ["/api/settings/extras/people", "/api/check-your-rate", "/api/dev/stand-in"]) {
      const r = validateShotList(withShot({ method: "POST", path }), "pathfinder-pro");
      assert.equal(r.ok, true, `${path}: ${r.ok ? "" : r.errors.join("; ")}`);
    }
  });

  test("R-99: a POST's path follows the same rule as a PATCH's", () => {
    for (const path of ["/dashboard/settings", "/api/save?", "/api/save?x=1", "/api/save#x", "/api/save/", "/api/../save", "/api/%2e%2e/save"]) {
      const r = validateShotList(withShot({ method: "POST", path }), "pathfinder-pro");
      assert.equal(r.ok, false, path);
      if (!r.ok) assert.match(r.errors.join("\n"), /allowRequest\.path/, path);
    }
  });

  test("refuses another method, a path that is not a plain /api/ path, an extra or missing key, and more than one", () => {
    const patch = (path: unknown) => ({ method: "PATCH", path });
    const cases: [string, unknown, RegExp][] = [
      ["PUT", { method: "PUT", path: "/api/check-your-rate" }, /allowRequest\.method/],
      ["DELETE", { method: "DELETE", path: "/api/check-your-rate" }, /allowRequest\.method/],
      ["lowercase", { method: "patch", path: "/api/check-your-rate" }, /allowRequest\.method/],
      ["lowercase post", { method: "post", path: "/api/check-your-rate" }, /allowRequest\.method/],
      ["GET", { method: "GET", path: "/api/check-your-rate" }, /allowRequest\.method/],
      ["no method", { path: "/api/check-your-rate" }, /allowRequest\.method/],
      ["no path", { method: "PATCH" }, /allowRequest\.path/],
      ["not /api/", patch("/dashboard/settings"), /allowRequest\.path/],
      ["a lookalike prefix", patch("/apix/save"), /allowRequest\.path/],
      ["no leading slash", patch("api/save"), /allowRequest\.path/],
      ["protocol-relative", patch("//api/save"), /allowRequest\.path/],
      ["full URL", patch("http://localhost:3006/api/save"), /allowRequest\.path/],
      ["query", patch("/api/save?x=1"), /allowRequest\.path/],
      ["empty query", patch("/api/save?"), /allowRequest\.path/],
      ["fragment", patch("/api/save#x"), /allowRequest\.path/],
      ["trailing slash", patch("/api/save/"), /allowRequest\.path/],
      ["bare prefix", patch("/api/"), /allowRequest\.path/],
      ["dot segment", patch("/api/../save"), /allowRequest\.path/],
      ["single dot segment", patch("/api/./save"), /allowRequest\.path/],
      ["encoded", patch("/api/%2e%2e/save"), /allowRequest\.path/],
      ["non-string path", patch(7), /allowRequest\.path/],
      ["extra key", { method: "PATCH", path: "/api/save", body: "x" }, /allowRequest: unknown key "body"/],
      ["two in a list", [patch("/api/a"), patch("/api/b")], /allowRequest: must be/],
      ["a string", "PATCH /api/save", /allowRequest: must be/],
      ["null", null, /allowRequest: must be/],
    ];
    for (const [name, value, message] of cases) {
      const r = validateShotList(withShot(value), "pathfinder-pro");
      assert.equal(r.ok, false, name);
      if (!r.ok) assert.match(r.errors.join("\n"), message, name);
    }
  });

  test("the list-level allowPost rule is unchanged: /api/dev/ only", () => {
    const r = validateShotList({ ...(clone(pfp) as Record<string, any>), allowPost: ["/api/check-your-rate"] }, "pathfinder-pro");
    assert.equal(r.ok, false);
    if (!r.ok) assert.match(r.errors.join("\n"), /allowPost\[0\]/);
  });
});

describe("allowedRequest: a named POST (R-99)", () => {
  const ORIGIN = "http://localhost:3006";
  const named = { allowRequest: { method: "POST" as const, path: "/api/settings/extras/people" } };
  const url = `${ORIGIN}/api/settings/extras/people`;

  test("admits exactly the named POST", () => {
    assert.equal(allowedRequest(named, "POST", url, ORIGIN), true);
  });

  test("refuses PATCH, PUT, DELETE, GET and lowercase for it, and a query, fragment, slash or other origin", () => {
    for (const method of ["PATCH", "PUT", "DELETE", "GET", "post"]) assert.equal(allowedRequest(named, method, url, ORIGIN), false, method);
    for (const other of [`${url}?`, `${url}#`, `${url}?x=1`, `${url}/`, "http://localhost:3007/api/settings/extras/people"]) {
      assert.equal(allowedRequest(named, "POST", other, ORIGIN), false, other);
    }
  });
});

describe("allowedRequest: the shot's one method and exact path on the probed origin (R-97, HA-861)", () => {
  const ORIGIN = "http://localhost:3006";
  const named = { allowRequest: { method: "PATCH" as const, path: "/api/check-your-rate" } };

  test("admits exactly the named method and path", () => {
    assert.equal(allowedRequest(named, "PATCH", `${ORIGIN}/api/check-your-rate`, ORIGIN), true);
  });

  test("refuses another method, a query or fragment (empty ones too), a trailing slash, another path or origin, no allowance", () => {
    const url = `${ORIGIN}/api/check-your-rate`;
    for (const method of ["POST", "PUT", "DELETE", "GET", "patch"]) assert.equal(allowedRequest(named, method, url, ORIGIN), false, method);
    for (const other of [`${url}?`, `${url}#`, `${url}?x=1`, `${url}#x`, `${url}/`, `${url}/more`, `${ORIGIN}/api/check-your`, "http://localhost:3007/api/check-your-rate", "http://127.0.0.1:3006/api/check-your-rate", "/api/check-your-rate"]) {
      assert.equal(allowedRequest(named, "PATCH", other, ORIGIN), false, other);
    }
    assert.equal(allowedRequest({}, "PATCH", url, ORIGIN), false);
  });
});

// ─── R-95 A-2 (R-101): one extra local origin, GET only, during the shots that name it; frame-scoped targets ─────────

const HS = "https://localhost:3004";

describe("parseShootArgs: --https (R-95 A-2)", () => {
  test("--https takes no value and sets https; left out, it is not set", () => {
    const on = parseShootArgs(["--app", "pathfinder-pro", "--https", "--only", "pfp.rate-widget.list"]);
    assert.equal(on.ok, true, on.ok ? "" : on.errors.join("; "));
    if (on.ok) assert.deepEqual(on.value, { app: "pathfinder-pro", only: "pfp.rate-widget.list", https: true });
    const off = parseShootArgs(["--app", "pathfinder-pro"]);
    assert.equal(off.ok && off.value.https, undefined);
  });

  test("--https given twice is refused", () => {
    const r = parseShootArgs(["--app", "pathfinder-pro", "--https", "--https"]);
    assert.equal(r.ok, false);
    if (!r.ok) assert.match(r.errors.join("\n"), /--https is given twice/);
  });
});

describe("checkBase: --https (R-95 A-2)", () => {
  test("turns the list's base into https on the same host and port; nothing else changes", () => {
    assert.deepEqual(checkBase({ baseUrl: "http://localhost", port: 3006 }, { https: true }), { ok: true, value: "https://localhost:3006" });
    assert.deepEqual(checkBase({ baseUrl: "http://localhost", port: 3006 }), { ok: true, value: "http://localhost:3006" });
    assert.equal(checkBase({ baseUrl: "http://example.com", port: 3006 }, { https: true }).ok, false);
  });
});

describe("validateShotList: the extra origin (R-95 A-2)", () => {
  const withOrigins = (extraOrigins: unknown, shotOrigin?: unknown): Record<string, any> => {
    const l = clone(pfp) as Record<string, any>;
    l.extraOrigins = extraOrigins;
    for (const s of l.shots) delete s.extraOrigin;
    if (shotOrigin !== undefined) l.shots[0].extraOrigin = shotOrigin;
    return l;
  };

  test("accepts exactly one https://localhost:<port> on another port, and a shot naming it", () => {
    for (const o of ["https://localhost:3004", "https://localhost:1", "https://localhost:65535"]) {
      const r = validateShotList(withOrigins([o], o), "pathfinder-pro");
      assert.equal(r.ok, true, `${o}: ${r.ok ? "" : r.errors.join("; ")}`);
    }
  });

  test("refuses http, another host, a path, a query, a fragment, no port, a bad port, the app's own port, credentials, a second entry", () => {
    const cases: [string, unknown][] = [
      ["http", ["http://localhost:3004"]],
      ["127.0.0.1", ["https://127.0.0.1:3004"]],
      ["::1", ["https://[::1]:3004"]],
      ["another host", ["https://example.com:3004"]],
      ["a lookalike host", ["https://localhost.example.com:3004"]],
      ["a trailing slash", ["https://localhost:3004/"]],
      ["a path", ["https://localhost:3004/pfp-embed"]],
      ["a query", ["https://localhost:3004?x=1"]],
      ["an empty query", ["https://localhost:3004?"]],
      ["a fragment", ["https://localhost:3004#x"]],
      ["no port", ["https://localhost"]],
      ["port 0", ["https://localhost:0"]],
      ["port too high", ["https://localhost:65536"]],
      ["a leading zero", ["https://localhost:03004"]],
      ["the app's own port", ["https://localhost:3006"]],
      ["credentials", ["https://user@localhost:3004"]],
      ["uppercase", ["HTTPS://LOCALHOST:3004"]],
      ["a space", [" https://localhost:3004"]],
      ["a second entry", ["https://localhost:3004", "https://localhost:3005"]],
      ["the same twice", ["https://localhost:3004", "https://localhost:3004"]],
      ["empty list", []],
      ["a string, not a list", "https://localhost:3004"],
      ["a number", [3004]],
      ["null", null],
    ];
    for (const [name, origins] of cases) {
      const r = validateShotList(withOrigins(origins), "pathfinder-pro");
      assert.equal(r.ok, false, name);
      if (!r.ok) assert.match(r.errors.join("\n"), /extraOrigins/, name);
    }
  });

  test("refuses a shot naming an origin the list does not name, or naming one with no list entry", () => {
    for (const [name, l] of [
      ["another port", withOrigins([HS], "https://localhost:3005")],
      ["http", withOrigins([HS], "http://localhost:3004")],
      ["a trailing slash", withOrigins([HS], `${HS}/`)],
      ["a list", withOrigins([HS], [HS])],
      ["no list entry", withOrigins(undefined, HS)],
    ] as const) {
      const r = validateShotList(l, "pathfinder-pro");
      assert.equal(r.ok, false, name);
      if (!r.ok) assert.match(r.errors.join("\n"), /\.extraOrigin:/, name);
    }
  });
});

describe("validateShotList: frame-scoped steps (R-95 A-2)", () => {
  const withSteps = (steps: unknown[]): Record<string, any> => {
    const l = clone(pfp) as Record<string, any>;
    l.shots[0].steps = steps;
    return l;
  };

  test("accepts a click, a wait and a scroll inside a frame named by its title, by text or by role and name", () => {
    const steps = [
      { frame: "Rate widget designer", waitFor: { text: "Website rates" } },
      { frame: "Rate widget designer", click: { role: "button", name: "Edit" } },
      { frame: "Licensing and logo editor", waitFor: { text: "Step 1 of 6" } },
      { frame: "Rate widget designer", click: { text: "Add to Website" } },
      { frame: "Rate widget designer", scrollTo: { text: "Step 6 of 6" } },
    ];
    const r = validateShotList(withSteps(steps), "pathfinder-pro");
    assert.equal(r.ok, true, r.ok ? "" : r.errors.join("; "));
  });

  test("refuses a bad title, a bad target, a selector instead of a target, an unknown role, an extra key, fill or select in a frame", () => {
    const cases: [string, unknown][] = [
      ["empty title", { frame: "", waitFor: { text: "a" } }],
      ["a quote in the title", { frame: 'Rate "widget"', waitFor: { text: "a" } }],
      ["a backslash in the title", { frame: "Rate\\widget", waitFor: { text: "a" } }],
      ["a title over 80", { frame: "x".repeat(81), waitFor: { text: "a" } }],
      ["a selector target", { frame: "Rate widget designer", click: "button.edit" }],
      ["an empty text", { frame: "Rate widget designer", waitFor: { text: " " } }],
      ["a text over 120", { frame: "Rate widget designer", waitFor: { text: "x".repeat(121) } }],
      ["an unknown role", { frame: "Rate widget designer", click: { role: "iframe", name: "x" } }],
      ["a role with no name", { frame: "Rate widget designer", click: { role: "button" } }],
      ["text and role", { frame: "Rate widget designer", click: { text: "Edit", role: "button", name: "Edit" } }],
      ["an extra key", { frame: "Rate widget designer", click: { text: "Edit", nth: 2 } }],
      ["click and waitFor", { frame: "Rate widget designer", click: { text: "Edit" }, waitFor: { text: "Edit" } }],
      ["fill in a frame", { frame: "Rate widget designer", fill: { text: "Name" }, value: "x" }],
      ["press in a frame", { frame: "Rate widget designer", press: "Enter" }],
      ["a frame alone", { frame: "Rate widget designer" }],
      ["a scrollTo selector", { frame: "Rate widget designer", scrollTo: "#step" }],
      ["scrollTo and click", { frame: "Rate widget designer", scrollTo: { text: "a" }, click: { text: "a" } }],
    ];
    for (const [name, step] of cases) {
      const r = validateShotList(withSteps([step]), "pathfinder-pro");
      assert.equal(r.ok, false, name);
      if (!r.ok) assert.match(r.errors.join("\n"), /steps\[0\]/, name);
    }
  });
});

describe("validateShotList: a frame scrollTo may set align \"end\" (R-104)", () => {
  const withSteps = (steps: unknown[]): Record<string, any> => {
    const l = clone(pfp) as Record<string, any>;
    l.shots[0].steps = steps;
    return l;
  };

  test("accepts align \"end\" on a frame scrollTo, by text or by role and name", () => {
    const steps = [
      { frame: "Rate widget designer", scrollTo: { text: "Next: Colors ›" }, align: "end" },
      { frame: "Licensing and logo editor", scrollTo: { role: "button", name: "Save changes" }, align: "end" },
    ];
    const r = validateShotList(withSteps(steps), "pathfinder-pro");
    assert.equal(r.ok, true, r.ok ? "" : r.errors.join("; "));
  });

  test("refuses any other align, and align on a click, a wait or a step outside a frame", () => {
    const cases: [string, unknown][] = [
      ["align start", { frame: "Rate widget designer", scrollTo: { text: "a" }, align: "start" }],
      ["align END", { frame: "Rate widget designer", scrollTo: { text: "a" }, align: "END" }],
      ["align center", { frame: "Rate widget designer", scrollTo: { text: "a" }, align: "center" }],
      ["align empty", { frame: "Rate widget designer", scrollTo: { text: "a" }, align: "" }],
      ["align true", { frame: "Rate widget designer", scrollTo: { text: "a" }, align: true }],
      ["align null", { frame: "Rate widget designer", scrollTo: { text: "a" }, align: null }],
      ["align on a click", { frame: "Rate widget designer", click: { text: "a" }, align: "end" }],
      ["align on a wait", { frame: "Rate widget designer", waitFor: { text: "a" }, align: "end" }],
      ["align on a page click", { click: "#a", align: "end" }],
      ["align with a bad target", { frame: "Rate widget designer", scrollTo: "#a", align: "end" }],
    ];
    for (const [name, step] of cases) {
      const r = validateShotList(withSteps([step]), "pathfinder-pro");
      assert.equal(r.ok, false, name);
      if (!r.ok) assert.match(r.errors.join("\n"), /steps\[0\]/, name);
    }
  });
});

describe("extraOriginVerdict: GET only, to the origin the shot being captured names (R-95 A-2)", () => {
  const list = { extraOrigins: [HS] };
  const naming = { extraOrigin: HS };

  test("a GET to the named origin, during a shot naming it, is let out", () => {
    for (const url of [`${HS}/pfp-embed/designer`, `${HS}/_next/static/chunk.js`, `${HS}/api/admin/widgets?x=1`, `${HS}/`]) {
      assert.equal(extraOriginVerdict(list, naming, "GET", url), "get", url);
    }
  });

  test("every other method to it is refused, Home Scout's autosave PUT included (R-101)", () => {
    for (const method of ["PUT", "POST", "PATCH", "DELETE", "HEAD", "OPTIONS", "get"]) {
      assert.equal(extraOriginVerdict(list, naming, method, `${HS}/api/admin/widgets/helpdemo_hs_widget_megan-rates`), "refused-method", method);
    }
  });

  test("a shot that does not name it gets nothing: the origin is like any other", () => {
    assert.equal(extraOriginVerdict(list, {}, "GET", `${HS}/pfp-embed/designer`), null);
  });

  test("another port, http, 127.0.0.1, another host and a bad URL are not the named origin", () => {
    for (const url of ["https://localhost:3005/x", "http://localhost:3004/x", "https://127.0.0.1:3004/x", "https://example.com/x", "https://localhost:3004.example.com/x", "not a url", "/pfp-embed/designer"]) {
      assert.equal(extraOriginVerdict(list, naming, "GET", url), null, url);
    }
  });

  test("a shot naming an origin the list does not name gets nothing", () => {
    assert.equal(extraOriginVerdict({}, naming, "GET", `${HS}/x`), null);
    assert.equal(extraOriginVerdict({ extraOrigins: ["https://localhost:3005"] }, naming, "GET", `${HS}/x`), null);
  });
});
