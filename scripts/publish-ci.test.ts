/**
 * P-3: publish on merge (platform spec §4.3, §6 P-3). scripts/publish-ci.mjs runs against a fake `wrangler`
 * (test/fake-wrangler.mjs) that keeps the bucket as files and logs every call, so each test asserts what reached
 * "R2", in which order, and what was refused. The build is test/fake-build.mjs, except the last test, which runs the
 * real `npm run build` on this repo.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { after, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { publishCi } from "./publish-ci.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const FAKE_WRANGLER = join(ROOT, "test", "fake-wrangler.mjs");
const FAKE_BUILD = join(ROOT, "test", "fake-build.mjs");
const BUCKET = "rello-help-content";
const APP = "pathfinder-pro";
const APP2 = "home-ready";

const dirs: string[] = [];
after(() => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
});
const tmp = (label: string): string => {
  const d = mkdtempSync(join(tmpdir(), `help-publish-${label}-`));
  dirs.push(d);
  return d;
};

const gitEnv = (time: string) => ({
  ...process.env,
  GIT_AUTHOR_NAME: "t",
  GIT_AUTHOR_EMAIL: "t@example.com",
  GIT_COMMITTER_NAME: "t",
  GIT_COMMITTER_EMAIL: "t@example.com",
  GIT_AUTHOR_DATE: time,
  GIT_COMMITTER_DATE: time,
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_NOSYSTEM: "1",
});
const git = (cwd: string, args: string[], time = "2026-12-10T01:00:00Z"): string =>
  execFileSync("git", args, { cwd, encoding: "utf8", env: gitEnv(time), stdio: ["ignore", "pipe", "pipe"] }).trim();

/** A content repo with one commit at `time`, holding the given pictures under images/<app>/. */
function repo(time: string, pictures: Record<string, string[]> = {}): { root: string; commit: string; sha8: Record<string, string[]> } {
  const root = tmp("repo");
  git(root, ["init", "-q", "-b", "main"]);
  writeFileSync(join(root, "README.md"), "fixture\n");
  const sha8: Record<string, string[]> = {};
  for (const [app, bodies] of Object.entries(pictures)) {
    mkdirSync(join(root, "images", app), { recursive: true });
    sha8[app] = bodies.map((body, i) => {
      writeFileSync(join(root, "images", app, `shot-${i}.webp`), body);
      return createHash("sha256").update(body).digest("hex").slice(0, 8);
    });
  }
  git(root, ["add", "-A"]);
  git(root, ["commit", "-q", "-m", "content"], time);
  return { root, commit: git(root, ["rev-parse", "HEAD"]), sha8 };
}

interface Call {
  op: "get" | "put" | "deploy" | "unknown";
  key?: string;
  bucket?: string;
  remote?: boolean;
  pipe?: boolean;
  contentType?: string;
  cacheControl?: string;
  args?: string[];
}
interface Run {
  code: number;
  out: string[];
  calls: Call[];
  store: string;
  object: (key: string) => string | null;
  meta: (key: string) => { contentType?: string; cacheControl?: string } | null;
}

/** Seeds the fake bucket, runs publishCi with the fake wrangler, and returns the exit code, printed lines and call log. */
function run(
  root: string,
  build: unknown,
  opts: { seed?: Record<string, string>; env?: Record<string, string>; realBuild?: boolean; store?: string } = {},
): Run {
  const store = opts.store ?? tmp("r2");
  const log = join(tmp("log"), "calls.jsonl");
  for (const [key, body] of Object.entries(opts.seed ?? {})) {
    mkdirSync(dirname(join(store, BUCKET, key)), { recursive: true });
    writeFileSync(join(store, BUCKET, key), body);
  }
  const out: string[] = [];
  const code = publishCi({
    root,
    wrangler: { cmd: process.execPath, args: [FAKE_WRANGLER] },
    ...(opts.realBuild ? {} : { build: { cmd: process.execPath, args: [FAKE_BUILD] } }),
    env: { FAKE_R2_DIR: store, FAKE_R2_LOG: log, FAKE_BUILD: JSON.stringify(build), ...opts.env },
    log: (line: string) => out.push(line),
    stdio: "pipe",
  }) as number;
  const calls: Call[] = existsSync(log)
    ? readFileSync(log, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as Call)
    : [];
  const object = (key: string) => {
    const f = join(store, BUCKET, key);
    return existsSync(f) ? readFileSync(f, "utf8") : null;
  };
  const meta = (key: string) => {
    const f = join(store, BUCKET, `${key}.meta.json`);
    return existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")) as { contentType?: string; cacheControl?: string }) : null;
  };
  return { code, out, calls, store, object, meta };
}

const pointerOf = (commit: string, commitTime: string, app = APP) =>
  JSON.stringify({ schemaVersion: 1, app, commit, commitTime, builtAt: commitTime, bundlePath: `/${app}/v/${commit}/bundle.json`, bundleSha256: "a".repeat(64), articleCount: 1 });
const OTHER = "f".repeat(40);
const puts = (r: Run) => r.calls.filter((c) => c.op === "put").map((c) => c.key ?? "");
const pointerPuts = (r: Run, app = APP) => puts(r).filter((k) => k === `${app}/current.json`);

describe("publish-ci: a normal publish", () => {
  it("uploads the bundle and pointer with the §4.3 Cache-Control, deploys, and prints PUBLISHED", () => {
    const { root, commit } = repo("2026-12-10T01:00:00Z");
    const r = run(root, { apps: [{ app: APP, articles: 3 }] });
    assert.equal(r.code, 0, r.out.join("\n"));
    assert.ok(r.out.includes(`PUBLISHED ${APP} ${commit} (3 articles)`), r.out.join("\n"));
    assert.deepEqual(r.meta(`${APP}/v/${commit}/bundle.json`), { contentType: "application/json; charset=utf-8", cacheControl: "public, max-age=31536000, immutable" });
    assert.deepEqual(r.meta(`${APP}/current.json`), { contentType: "application/json; charset=utf-8", cacheControl: "public, max-age=30, must-revalidate" });
    assert.equal(JSON.parse(r.object(`${APP}/current.json`) ?? "{}").commit, commit);
    for (const c of r.calls.filter((x) => x.op === "get" || x.op === "put")) {
      assert.equal(c.bucket, BUCKET);
      assert.equal(c.remote, true, `${c.op} ${c.key} must pass --remote`);
    }
  });

  it("passes the Worker its commit and app list on deploy", () => {
    const { root, commit } = repo("2026-12-10T01:00:00Z");
    const r = run(root, { apps: [{ app: APP }, { app: APP2 }] });
    assert.equal(r.code, 0, r.out.join("\n"));
    const deploys = r.calls.filter((c) => c.op === "deploy");
    assert.equal(deploys.length, 1);
    const args = deploys[0]?.args ?? [];
    assert.ok(args.includes(`WORKER_COMMIT:${commit}`), args.join(" "));
    assert.ok(args.includes(`HELP_APPS:${APP2},${APP}`), args.join(" "));
  });

  it("writes the pointer when R2 has none yet (a 404 means no pointer, nothing else does)", () => {
    const { root, commit } = repo("2026-12-10T01:00:00Z");
    const r = run(root, { apps: [{ app: APP }] });
    assert.equal(r.code, 0, r.out.join("\n"));
    assert.deepEqual(pointerPuts(r), [`${APP}/current.json`]);
    assert.equal(JSON.parse(r.object(`${APP}/current.json`) ?? "{}").commit, commit);
  });
});

describe("publish-ci: order (bundle and images before the pointer)", () => {
  it("writes every image, the image index and the bundle before the pointer, and deploys after it", () => {
    const { root, commit, sha8 } = repo("2026-12-10T01:00:00Z", { [APP]: ["picture one", "picture two"] });
    const r = run(root, { apps: [{ app: APP, images: sha8[APP] }] });
    assert.equal(r.code, 0, r.out.join("\n"));
    const order = r.calls.map((c) => (c.op === "deploy" ? "deploy" : `${c.op} ${c.key}`));
    const at = (s: string) => order.indexOf(s);
    const pointer = at(`put ${APP}/current.json`);
    assert.ok(pointer > 0, order.join("\n"));
    for (const s of sha8[APP] ?? []) assert.ok(at(`put ${APP}/img/${s}.webp`) >= 0 && at(`put ${APP}/img/${s}.webp`) < pointer, order.join("\n"));
    assert.ok(at(`put ${APP}/img/index.json`) < pointer, order.join("\n"));
    assert.ok(at(`put ${APP}/v/${commit}/bundle.json`) >= 0 && at(`put ${APP}/v/${commit}/bundle.json`) < pointer, order.join("\n"));
    assert.ok(at("deploy") > pointer, order.join("\n"));
    assert.deepEqual(r.meta(`${APP}/img/${sha8[APP]?.[0]}.webp`), { contentType: "image/webp", cacheControl: "public, max-age=31536000, immutable" });
  });

  it("uploads only the images the index doesn't list, then writes the index as the union", () => {
    const { root, sha8 } = repo("2026-12-10T01:00:00Z", { [APP]: ["picture one", "picture two"] });
    const [have, need] = sha8[APP] ?? [];
    const r = run(root, { apps: [{ app: APP, images: sha8[APP] }] }, { seed: { [`${APP}/img/index.json`]: JSON.stringify({ schemaVersion: 1, images: [have] }) } });
    assert.equal(r.code, 0, r.out.join("\n"));
    const imgs = puts(r).filter((k) => k.endsWith(".webp"));
    assert.deepEqual(imgs, [`${APP}/img/${need}.webp`]);
    assert.deepEqual(JSON.parse(r.object(`${APP}/img/index.json`) ?? "{}").images, [have, need].sort());
  });
});

describe("publish-ci: the pointer guard", () => {
  it("keeps a live pointer whose commitTime is newer, and says so", () => {
    const { root } = repo("2026-12-10T01:00:00Z");
    const live = pointerOf(OTHER, "2026-12-10T02:00:00.000Z");
    const r = run(root, { apps: [{ app: APP }] }, { seed: { [`${APP}/current.json`]: live } });
    assert.equal(r.code, 0, r.out.join("\n"));
    assert.deepEqual(pointerPuts(r), [], "the newer live pointer must not be overwritten");
    assert.equal(r.object(`${APP}/current.json`), live);
    assert.ok(r.out.includes(`POINTER: kept ${OTHER} (newer)`), r.out.join("\n"));
  });

  it("moves a live pointer whose commitTime is older", () => {
    const { root, commit } = repo("2026-12-10T01:00:00Z");
    const r = run(root, { apps: [{ app: APP }] }, { seed: { [`${APP}/current.json`]: pointerOf(OTHER, "2026-12-10T00:59:59.000Z") } });
    assert.equal(r.code, 0, r.out.join("\n"));
    assert.equal(JSON.parse(r.object(`${APP}/current.json`) ?? "{}").commit, commit);
  });

  it("moves a live pointer whose commitTime is equal (≥, so a re-run of the same commit rewrites it)", () => {
    const { root, commit } = repo("2026-12-10T01:00:00Z");
    const r = run(root, { apps: [{ app: APP }] }, { seed: { [`${APP}/current.json`]: pointerOf(commit, "2026-12-10T01:00:00.000Z") } });
    assert.equal(r.code, 0, r.out.join("\n"));
    assert.deepEqual(pointerPuts(r), [`${APP}/current.json`]);
    assert.ok(r.out.includes(`PUBLISHED ${APP} ${commit} (1 articles)`), r.out.join("\n"));
  });

  it("fails red when a racing build leaves an OLDER pointer after our write (read back)", () => {
    const { root } = repo("2026-12-10T01:00:00Z");
    const r = run(root, { apps: [{ app: APP }] }, { env: { FAKE_R2_AFTER_PUT_POINTER: pointerOf(OTHER, "2026-12-10T00:00:00.000Z") } });
    assert.equal(r.code, 1, r.out.join("\n"));
    assert.ok(r.out.some((l) => l.startsWith(`FAILED ${APP}:`) && l.includes(OTHER)), r.out.join("\n"));
  });
});

describe("publish-ci: unknown is not absent", () => {
  it("an unreadable live pointer fails the run and leaves the pointer alone", () => {
    const { root, commit } = repo("2026-12-10T01:00:00Z");
    const live = pointerOf(OTHER, "2026-12-09T00:00:00.000Z");
    const r = run(root, { apps: [{ app: APP }] }, { seed: { [`${APP}/current.json`]: live }, env: { FAKE_R2_FAIL_GET: "current\\.json$" } });
    assert.equal(r.code, 1, r.out.join("\n"));
    assert.deepEqual(pointerPuts(r), [], "an unreadable pointer must never be overwritten");
    assert.equal(r.object(`${APP}/current.json`), live);
    assert.ok(r.out.some((l) => l.startsWith(`FAILED ${APP}:`) && /UNKNOWN/.test(l)), r.out.join("\n"));
    assert.ok(!r.out.some((l) => l.startsWith(`PUBLISHED ${APP} ${commit}`)), r.out.join("\n"));
  });

  it("a live pointer that isn't a valid pointer is UNKNOWN too, not absent", () => {
    const { root } = repo("2026-12-10T01:00:00Z");
    const r = run(root, { apps: [{ app: APP }] }, { seed: { [`${APP}/current.json`]: "<html>oops</html>" } });
    assert.equal(r.code, 1, r.out.join("\n"));
    assert.deepEqual(pointerPuts(r), []);
    assert.equal(r.object(`${APP}/current.json`), "<html>oops</html>");
  });

  it("an unreadable image index fails the app before any image or pointer is written", () => {
    const { root, sha8 } = repo("2026-12-10T01:00:00Z", { [APP]: ["picture one"] });
    const r = run(root, { apps: [{ app: APP, images: sha8[APP] }] }, { env: { FAKE_R2_FAIL_GET: "index\\.json$" } });
    assert.equal(r.code, 1, r.out.join("\n"));
    assert.deepEqual(puts(r).filter((k) => k.startsWith(`${APP}/`)), []);
  });

  it("one app's unreadable pointer doesn't hold back another app; the run is still red", () => {
    const { root, commit } = repo("2026-12-10T01:00:00Z");
    const r = run(root, { apps: [{ app: APP }, { app: APP2 }] }, { env: { FAKE_R2_FAIL_GET: `^${APP}/current\\.json$` } });
    assert.equal(r.code, 1, r.out.join("\n"));
    assert.deepEqual(pointerPuts(r, APP), []);
    assert.deepEqual(pointerPuts(r, APP2), [`${APP2}/current.json`]);
    assert.ok(r.out.includes(`PUBLISHED ${APP2} ${commit} (1 articles)`), r.out.join("\n"));
  });

  it("a failed bundle upload never moves the pointer", () => {
    const { root } = repo("2026-12-10T01:00:00Z");
    const r = run(root, { apps: [{ app: APP }] }, { env: { FAKE_R2_FAIL_PUT: "bundle\\.json$" } });
    assert.equal(r.code, 1, r.out.join("\n"));
    assert.deepEqual(pointerPuts(r), []);
  });

  it("a failed deploy is red, and the pointer it already moved is still reported", () => {
    const { root, commit } = repo("2026-12-10T01:00:00Z");
    const r = run(root, { apps: [{ app: APP }] }, { env: { FAKE_DEPLOY_FAIL: "1" } });
    assert.equal(r.code, 1, r.out.join("\n"));
    assert.ok(r.out.includes(`PUBLISHED ${APP} ${commit} (1 articles)`), r.out.join("\n"));
    assert.ok(r.out.some((l) => l.startsWith("FAILED deploy")), r.out.join("\n"));
  });
});

describe("publish-ci: a refused or broken build uploads nothing", () => {
  it("a refused build exits 1 with 0 wrangler calls", () => {
    const { root } = repo("2026-12-10T01:00:00Z");
    const r = run(root, { refuse: true });
    assert.equal(r.code, 1, r.out.join("\n"));
    assert.deepEqual(r.calls, []);
  });

  it("a build that wrote one app's bundle and then refused another uploads nothing (scripts/build.ts writes passing apps first)", () => {
    const { root } = repo("2026-12-10T01:00:00Z");
    const r = run(root, { refuse: true, apps: [{ app: APP }] });
    assert.equal(r.code, 1, r.out.join("\n"));
    assert.deepEqual(r.calls, []);
  });

  it("a bundle whose sha256 doesn't match its pointer uploads nothing, for any app", () => {
    const { root } = repo("2026-12-10T01:00:00Z");
    const r = run(root, { apps: [{ app: APP2 }, { app: APP, corruptSha: true }] });
    assert.equal(r.code, 1, r.out.join("\n"));
    assert.deepEqual(r.calls, []);
  });

  it("a bundle naming a picture that isn't in images/<app>/ uploads nothing", () => {
    const { root } = repo("2026-12-10T01:00:00Z");
    const r = run(root, { apps: [{ app: APP, images: ["0badf00d"] }] });
    assert.equal(r.code, 1, r.out.join("\n"));
    assert.deepEqual(r.calls, []);
  });
});

describe("publish-ci: shallow clones (Workers Builds)", () => {
  it("deepens a shallow clone before building, so per-file git dates are the files' own", () => {
    const { root: origin } = repo("2026-12-10T01:00:00Z");
    writeFileSync(join(origin, "README.md"), "second\n");
    git(origin, ["commit", "-q", "-am", "second"], "2026-12-10T02:00:00Z");
    const clone = tmp("shallow");
    execFileSync("git", ["clone", "-q", "--depth", "1", `file://${origin}`, clone], { env: gitEnv("2026-12-10T02:00:00Z") });
    assert.equal(git(clone, ["rev-parse", "--is-shallow-repository"]), "true");
    const r = run(clone, { apps: [{ app: APP }] });
    assert.equal(r.code, 0, r.out.join("\n"));
    assert.equal(git(clone, ["rev-parse", "--is-shallow-repository"]), "false");
    assert.equal(git(clone, ["rev-list", "--count", "HEAD"]), "2");
  });

  it("a shallow clone that can't be deepened fails before the build, with 0 wrangler calls", () => {
    const { root: origin } = repo("2026-12-10T01:00:00Z");
    writeFileSync(join(origin, "README.md"), "second\n");
    git(origin, ["commit", "-q", "-am", "second"], "2026-12-10T02:00:00Z");
    const clone = tmp("shallow");
    execFileSync("git", ["clone", "-q", "--depth", "1", `file://${origin}`, clone], { env: gitEnv("2026-12-10T02:00:00Z") });
    git(clone, ["remote", "set-url", "origin", `file://${origin}-gone`]);
    const r = run(clone, { apps: [{ app: APP }] });
    assert.equal(r.code, 1, r.out.join("\n"));
    assert.deepEqual(r.calls, []);
    assert.ok(r.out.some((l) => /shallow/i.test(l)), r.out.join("\n"));
  });
});

describe("publish-ci: the real build", () => {
  it("publishes this repo's real bundle: PUBLISHED <app> <HEAD> (<n> articles) for every app under articles/", { timeout: 180_000 }, () => {
    const head = git(ROOT, ["rev-parse", "HEAD"]);
    const apps = readdirSync(join(ROOT, "articles")).sort();
    const r = run(ROOT, null, { realBuild: true });
    assert.equal(r.code, 0, r.out.join("\n"));
    for (const app of apps) {
      const n = readdirSync(join(ROOT, "articles", app)).filter((f) => f.endsWith(".md")).length;
      assert.ok(r.out.includes(`PUBLISHED ${app} ${head} (${n} articles)`), r.out.join("\n"));
      const pointer = JSON.parse(r.object(`${app}/current.json`) ?? "{}") as { bundleSha256: string; bundlePath: string };
      const bundle = r.object(pointer.bundlePath.slice(1)) ?? "";
      assert.equal(createHash("sha256").update(bundle).digest("hex"), pointer.bundleSha256);
    }
  });
});
