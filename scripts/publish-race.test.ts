/**
 * HA-100 / HA-101 / R-30: what readers are SERVED after publish-ci runs, judged only by the real Worker handler
 * (worker/index.ts) reading the fake bucket that test/fake-wrangler.mjs wrote. Nothing here looks at how publish-ci
 * stores its pointer, so the same tests judge the old design (one current.json overwritten in place) and the new one
 * (append-only pointer records).
 *
 * The interleaving is the auditor's (HELP PAGES AUDIT 6, HA-7): each publish runs in its own process; one is paused
 * immediately before it writes its pointer, the other runs to completion (exit 0), then the paused one resumes.
 */
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { after, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { withoutGitLocation } from "./git-env.mjs";
import { publishCi } from "./publish-ci.mjs";
import { workerFetch } from "../test/file-bucket.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const FAKE_WRANGLER = join(ROOT, "test", "fake-wrangler.mjs");
const PAUSE_WRANGLER = join(ROOT, "test", "pause-wrangler.mjs");
const FAKE_BUILD = join(ROOT, "test", "fake-build.mjs");
const DRIVER = join(ROOT, "test", "run-publish.mts");
const BUCKET = "rello-help-content";
const APP = "pathfinder-pro";
const BASE = "https://help-content.test";

const dirs: string[] = [];
after(() => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
});
const tmp = (label: string): string => {
  const d = mkdtempSync(join(tmpdir(), `help-race-${label}-`));
  dirs.push(d);
  return d;
};

const gitEnv = (time: string) => ({
  ...withoutGitLocation(),
  GIT_AUTHOR_NAME: "t",
  GIT_AUTHOR_EMAIL: "t@example.com",
  GIT_COMMITTER_NAME: "t",
  GIT_COMMITTER_EMAIL: "t@example.com",
  GIT_AUTHOR_DATE: time,
  GIT_COMMITTER_DATE: time,
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_NOSYSTEM: "1",
});

/** A one-commit content repo at `time` with two pictures; `salt` makes two repos at the same time differ. */
function repo(time: string, salt: string): { root: string; commit: string; images: string[] } {
  const root = tmp("repo");
  const git = (args: string[]) => execFileSync("git", args, { cwd: root, encoding: "utf8", env: gitEnv(time) }).trim();
  git(["init", "-q", "-b", "main"]);
  writeFileSync(join(root, "README.md"), `${salt}\n`);
  mkdirSync(join(root, "images", APP), { recursive: true });
  const images = ["picture one", "picture two"].map((body, i) => {
    writeFileSync(join(root, "images", APP, `${i}.webp`), body);
    return createHash("sha256").update(body).digest("hex").slice(0, 8);
  });
  git(["add", "-A"]);
  git(["commit", "-q", "-m", salt]);
  return { root, commit: git(["rev-parse", "HEAD"]), images };
}

type Repo = ReturnType<typeof repo>;

function options(r: Repo, store: string, env: Record<string, string> = {}, build: unknown = { apps: [{ app: APP, images: r.images }] }) {
  return {
    root: r.root,
    wrangler: { cmd: process.execPath, args: [PAUSE_WRANGLER] },
    build: { cmd: process.execPath, args: [FAKE_BUILD] },
    env: { FAKE_R2_DIR: store, FAKE_R2_LOG: join(store, "calls.jsonl"), FAKE_BUILD: JSON.stringify(build), ...env },
    stdio: "pipe" as const,
  };
}

/** One publish in this process; its post-deploy read is answered by the Worker over the same bucket. */
async function runHere(r: Repo, store: string, env: Record<string, string> = {}, build?: unknown): Promise<{ code: number; out: string[] }> {
  const out: string[] = [];
  const fetchImpl = await workerFetch(store, BUCKET);
  const code = await publishCi({ ...options(r, store, env, build), fetch: fetchImpl, wait: async () => undefined, log: (l: string) => out.push(l) });
  return { code, out };
}

/** What a reader gets for /<app>/current.json now. */
async function served(store: string): Promise<{ status: number; commit: string | null }> {
  const f = await workerFetch(store, BUCKET);
  const res = await f(`${BASE}/${APP}/current.json`);
  if (res.status !== 200) return { status: res.status, commit: null };
  const body = (await res.json()) as { commit?: string };
  return { status: 200, commit: body.commit ?? null };
}

/**
 * `first` is paused right before its pointer write; `second` runs to completion; then `first` resumes.
 * Returns both runs' exit codes and lines.
 */
async function interleave(first: Repo, second: Repo, store: string) {
  const pause = join(store, "..", `paused-${first.commit.slice(0, 7)}`);
  const release = join(store, "..", `release-${first.commit.slice(0, 7)}`);
  const child = spawn(process.execPath, ["--import", "tsx", DRIVER, JSON.stringify(options(first, store, { PAUSE_FILE: pause, RELEASE_FILE: release }))], {
    cwd: ROOT,
    stdio: ["ignore", "pipe", "pipe"],
  });
  let firstOut = "";
  child.stdout.on("data", (b: Buffer) => (firstOut += b.toString()));
  child.stderr.on("data", (b: Buffer) => (firstOut += b.toString()));
  const exited = new Promise<number>((res) => child.on("exit", (code) => res(code ?? -1)));
  const deadline = Date.now() + 60_000;
  while (!existsSync(pause)) {
    if (Date.now() > deadline) throw new Error(`the first publish never reached its pointer write:\n${firstOut}`);
    await new Promise((r) => setTimeout(r, 20));
  }
  const secondRun = await runHere(second, store);
  writeFileSync(release, "go");
  const firstCode = await exited;
  return { firstCode, firstOut, secondRun };
}

describe("HA-100: two publishes interleaved end serving the newer commit", () => {
  it("older paused before its pointer write, newer runs to completion, older resumes → the newer commit is served", { timeout: 120_000 }, async () => {
    const store = join(tmp("store"), "r2");
    mkdirSync(store);
    const older = repo("2026-12-10T01:00:00Z", "older");
    const newer = repo("2026-12-10T02:00:00Z", "newer");
    const { firstCode, firstOut, secondRun } = await interleave(older, newer, store);
    assert.equal(secondRun.code, 0, secondRun.out.join("\n"));
    assert.equal(firstCode, 0, firstOut);
    assert.deepEqual(await served(store), { status: 200, commit: newer.commit }, `older ${older.commit} / newer ${newer.commit}\n${firstOut}`);
  });

  it("newer paused before its pointer write, older runs to completion, newer resumes → the newer commit is served", { timeout: 120_000 }, async () => {
    const store = join(tmp("store"), "r2");
    mkdirSync(store);
    const older = repo("2026-12-10T01:00:00Z", "older");
    const newer = repo("2026-12-10T02:00:00Z", "newer");
    const { firstCode, firstOut, secondRun } = await interleave(newer, older, store);
    assert.equal(secondRun.code, 0, secondRun.out.join("\n"));
    assert.equal(firstCode, 0, firstOut);
    assert.deepEqual(await served(store), { status: 200, commit: newer.commit });
  });

  it("the later-finishing older run says the newer commit is live (it never claims PUBLISHED for itself)", { timeout: 120_000 }, async () => {
    const store = join(tmp("store"), "r2");
    mkdirSync(store);
    const older = repo("2026-12-10T01:00:00Z", "older");
    const newer = repo("2026-12-10T02:00:00Z", "newer");
    const { firstOut, secondRun } = await interleave(older, newer, store);
    assert.ok(secondRun.out.includes(`PUBLISHED ${APP} ${newer.commit} (1 articles)`), secondRun.out.join("\n"));
    assert.ok(firstOut.includes(`POINTER: newer ${newer.commit} is live`), firstOut);
    assert.ok(!firstOut.includes(`PUBLISHED ${APP} ${older.commit}`), firstOut);
  });

  it("equal commitTime, different commits: the commit string breaks the tie, the same way in either order", async () => {
    const a = repo("2026-12-10T03:00:00Z", "tie-a");
    const b = repo("2026-12-10T03:00:00Z", "tie-b");
    const winner = [a.commit, b.commit].sort()[0];
    for (const order of [[a, b], [b, a]] as const) {
      const store = join(tmp("store"), "r2");
      mkdirSync(store);
      for (const r of order) assert.equal((await runHere(r, store)).code, 0);
      assert.deepEqual(await served(store), { status: 200, commit: winner }, `order ${order.map((r) => r.commit.slice(0, 7)).join(" then ")}`);
    }
  });
});

const PARTIAL: [string, Record<string, unknown>][] = [
  ["wrong bundlePath", { bundlePath: "/does-not-exist" }],
  ["another app's bundlePath", { bundlePath: "/home-ready/v/0123456789abcdef0123456789abcdef01234567/bundle.json" }],
  ["no schemaVersion", { schemaVersion: null }],
  ["schemaVersion 2", { schemaVersion: 2 }],
  ["no builtAt", { builtAt: null }],
  ["builtAt not a time", { builtAt: "yesterday" }],
  ["no articleCount", { articleCount: null }],
  ["an extra field", { extra: true }],
];

describe("HA-101: a partial or wrong pointer is never published or served", () => {
  for (const [name, patch] of PARTIAL) {
    it(`publish-ci refuses a build whose pointer has ${name}, uploading nothing`, async () => {
      const store = join(tmp("store"), "r2");
      mkdirSync(store);
      const r = repo("2026-12-10T01:00:00Z", "partial");
      const run = await runHere(r, store, {}, { apps: [{ app: APP, images: r.images, pointerPatch: patch }] });
      assert.equal(run.code, 1, run.out.join("\n"));
      assert.equal(existsSync(join(store, "calls.jsonl")) ? readFileSync(join(store, "calls.jsonl"), "utf8") : "", "");
    });
  }

  it("the Worker never serves a partial pointer: a newer invalid record (or a partial current.json object) is skipped for the newest valid one", async () => {
    const store = join(tmp("store"), "r2");
    mkdirSync(store);
    const older = repo("2026-12-10T01:00:00Z", "valid-older");
    assert.equal((await runHere(older, store)).code, 0);
    // A newer record that is partial: what a broken or hand-made upload could leave.
    const ms = Date.parse("2026-12-10T05:00:00.000Z");
    const bad = "e".repeat(40);
    const key = `${APP}/pointers/${String(9999999999999 - ms).padStart(13, "0")}-${bad}.json`;
    mkdirSync(dirname(join(store, BUCKET, key)), { recursive: true });
    writeFileSync(join(store, BUCKET, key), JSON.stringify({ app: APP, commit: bad }));
    // The same partial shape at the old single-object key (the auditor's worker-partial probe, HA-101).
    writeFileSync(join(store, BUCKET, APP, "current.json"), JSON.stringify({ app: APP, commit: bad }));
    assert.deepEqual(await served(store), { status: 200, commit: older.commit });
  });
});

describe("R-30: only main publishes", () => {
  it("WORKERS_CI_BRANCH set to anything but main exits 1 before any upload", async () => {
    const store = join(tmp("store"), "r2");
    mkdirSync(store);
    const r = repo("2026-12-10T01:00:00Z", "branch");
    const run = await runHere(r, store, { WORKERS_CI_BRANCH: "p3-preview" });
    assert.equal(run.code, 1, run.out.join("\n"));
    assert.equal(existsSync(join(store, "calls.jsonl")) ? readFileSync(join(store, "calls.jsonl"), "utf8") : "", "");
    assert.deepEqual(await served(store), { status: 404, commit: null });
  });

  it("WORKERS_CI_BRANCH=main publishes", async () => {
    const store = join(tmp("store"), "r2");
    mkdirSync(store);
    const r = repo("2026-12-10T01:00:00Z", "main");
    const run = await runHere(r, store, { WORKERS_CI_BRANCH: "main" });
    assert.equal(run.code, 0, run.out.join("\n"));
    assert.deepEqual(await served(store), { status: 200, commit: r.commit });
  });
});
