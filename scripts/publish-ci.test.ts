/**
 * P-3: publish on merge (platform spec §4.3 as amended by R-30, §6 P-3). scripts/publish-ci.mjs runs against a fake
 * `wrangler` (test/fake-wrangler.mjs) that keeps the bucket as files and logs every call, so each test asserts what
 * reached "R2", in which order, and what was refused. Its post-deploy read is answered by the real Worker handler over
 * the same files (test/file-bucket.ts). The build is test/fake-build.mjs, except the last test, which runs the real
 * `npm run build` on this repo. Interleaved publishes and partial pointers: scripts/publish-race.test.ts.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { after, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { withoutGitLocation } from "./git-env.mjs";
import { FILES_AT_A_TIME, READ_WAIT_MS, eachAtMost, publishCi, wranglerAsync } from "./publish-ci.mjs";
import { recordKey } from "../worker/paths.mjs";
import { workerFetch } from "../test/file-bucket.js";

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
  /** Every step-4 wait, in ms (HA-102: exactly one, READ_WAIT_MS). */
  waits: number[];
}

type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

/** Seeds the fake bucket, runs publishCi with the fake wrangler, and returns the exit code, printed lines and call log. */
async function run(
  root: string,
  build: unknown,
  opts: {
    seed?: Record<string, string>;
    env?: Record<string, string>;
    realBuild?: boolean;
    fetch?: Fetch;
    /** Builds the fetch over the run's own store (after seeding), e.g. to prime the Worker's cache first. */
    fetchFor?: (store: string) => Promise<Fetch>;
    /** Default: records the wait and returns at once (no real 11 s per test). */
    wait?: (ms: number) => Promise<void>;
  } = {},
): Promise<Run> {
  const store = tmp("r2");
  const log = join(tmp("log"), "calls.jsonl");
  for (const [key, body] of Object.entries(opts.seed ?? {})) {
    mkdirSync(dirname(join(store, BUCKET, key)), { recursive: true });
    writeFileSync(join(store, BUCKET, key), body);
  }
  const out: string[] = [];
  const waits: number[] = [];
  const code = await publishCi({
    root,
    wrangler: { cmd: process.execPath, args: [FAKE_WRANGLER] },
    ...(opts.realBuild ? {} : { build: { cmd: process.execPath, args: [FAKE_BUILD] } }),
    env: { FAKE_R2_DIR: store, FAKE_R2_LOG: log, FAKE_BUILD: JSON.stringify(build), ...opts.env },
    log: (line: string) => out.push(line),
    stdio: "pipe",
    fetch: opts.fetch ?? (opts.fetchFor ? await opts.fetchFor(store) : await workerFetch(store, BUCKET)),
    wait: async (ms: number) => {
      waits.push(ms);
      await opts.wait?.(ms);
    },
  });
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
  return { code, out, calls, store, object, meta, waits };
}

const T = "2026-12-10T01:00:00.000Z";
const puts = (r: Run) => r.calls.filter((c) => c.op === "put").map((c) => c.key ?? "");
const recordPuts = (r: Run, app = APP) => puts(r).filter((k) => k.startsWith(`${app}/pointers/`));
/** The pointer record publish-ci writes for `commit` at T. */
const rec = (commit: string, app = APP, time = T) => recordKey(app, time, commit);

describe("publish-ci: a normal publish", () => {
  it("writes the bundle and one pointer record with the §4.3 Cache-Control, deploys, and prints PUBLISHED", async () => {
    const { root, commit } = repo(T);
    const r = await run(root, { apps: [{ app: APP, articles: 3 }] });
    assert.equal(r.code, 0, r.out.join("\n"));
    assert.ok(r.out.includes(`PUBLISHED ${APP} ${commit} (3 articles)`), r.out.join("\n"));
    assert.deepEqual(r.meta(`${APP}/v/${commit}/bundle.json`), { contentType: "application/json; charset=utf-8", cacheControl: "public, max-age=31536000, immutable" });
    assert.deepEqual(recordPuts(r), [rec(commit)]);
    assert.deepEqual(r.meta(rec(commit)), { contentType: "application/json; charset=utf-8", cacheControl: "public, max-age=31536000, immutable" });
    assert.equal(JSON.parse(r.object(rec(commit)) ?? "{}").commit, commit);
    assert.equal(r.object(`${APP}/current.json`), null, "no single pointer object is written any more (R-30)");
    for (const c of r.calls.filter((x) => x.op === "get" || x.op === "put")) {
      assert.equal(c.bucket, BUCKET);
      assert.equal(c.remote, true, `${c.op} ${c.key} must pass --remote`);
    }
  });

  it("passes the Worker its commit and app list on deploy", async () => {
    const { root, commit } = repo(T);
    const r = await run(root, { apps: [{ app: APP }, { app: APP2 }] });
    assert.equal(r.code, 0, r.out.join("\n"));
    const deploys = r.calls.filter((c) => c.op === "deploy");
    assert.equal(deploys.length, 1);
    const args = deploys[0]?.args ?? [];
    assert.ok(args.includes(`WORKER_COMMIT:${commit}`), args.join(" "));
    assert.ok(args.includes(`HELP_APPS:${APP2},${APP}`), args.join(" "));
  });

  it("a re-run of the same commit writes nothing (every key already holds the same bytes) and still says PUBLISHED", async () => {
    const { root, commit, sha8 } = repo(T, { [APP]: ["picture one"] });
    const build = { apps: [{ app: APP, images: sha8[APP] }] };
    const first = await run(root, build);
    assert.equal(first.code, 0, first.out.join("\n"));
    const seed: Record<string, string> = {};
    for (const k of puts(first)) seed[k] = first.object(k) ?? "";
    const again = await run(root, build, { seed });
    assert.equal(again.code, 0, again.out.join("\n"));
    assert.deepEqual(puts(again), []);
    assert.ok(again.out.includes(`PUBLISHED ${APP} ${commit} (1 articles)`), again.out.join("\n"));
  });
});

describe("publish-ci: order (pictures and bundle before the pointer record)", () => {
  it("every picture and the bundle are in R2 before the pointer record is written, and the deploy comes after it", async () => {
    const { root, commit, sha8 } = repo(T, { [APP]: ["picture one", "picture two"] });
    const r = await run(root, { apps: [{ app: APP, images: sha8[APP] }] });
    assert.equal(r.code, 0, r.out.join("\n"));
    const order = r.calls.map((c) => (c.op === "deploy" ? "deploy" : `${c.op} ${c.key}`));
    const at = (s: string) => order.indexOf(s);
    const record = at(`put ${rec(commit)}`);
    assert.ok(record > 0, order.join("\n"));
    for (const s of sha8[APP] ?? []) {
      const put = at(`put ${APP}/img/${s}.webp`);
      assert.ok(put >= 0, `picture ${s} was never written:\n${order.join("\n")}`);
      assert.ok(put < record, order.join("\n"));
      assert.notEqual(r.object(`${APP}/img/${s}.webp`), null, `picture ${s} must exist in R2`);
    }
    const bundle = at(`put ${APP}/v/${commit}/bundle.json`);
    assert.ok(bundle >= 0 && bundle < record, order.join("\n"));
    assert.ok(at("deploy") > record, order.join("\n"));
    assert.deepEqual(r.meta(`${APP}/img/${sha8[APP]?.[0]}.webp`), { contentType: "image/webp", cacheControl: "public, max-age=31536000, immutable" });
  });

  it("uploads only the pictures R2 doesn't have yet; the ones it has are not rewritten", async () => {
    const { root, sha8 } = repo(T, { [APP]: ["picture one", "picture two"] });
    const [have, need] = sha8[APP] ?? [];
    const r = await run(root, { apps: [{ app: APP, images: sha8[APP] }] }, { seed: { [`${APP}/img/${have}.webp`]: "picture one" } });
    assert.equal(r.code, 0, r.out.join("\n"));
    assert.deepEqual(puts(r).filter((k) => k.endsWith(".webp")), [`${APP}/img/${need}.webp`]);
  });
});

describe("publish-ci: nothing is ever overwritten (R-30)", () => {
  it("a bundle key that already holds different bytes fails the app and is left as it was; no record is written", async () => {
    const { root, commit } = repo(T);
    const r = await run(root, { apps: [{ app: APP }] }, { seed: { [`${APP}/v/${commit}/bundle.json`]: "{\"other\":true}" } });
    assert.equal(r.code, 1, r.out.join("\n"));
    assert.deepEqual(puts(r), []);
    assert.equal(r.object(`${APP}/v/${commit}/bundle.json`), "{\"other\":true}");
    assert.ok(r.out.some((l) => l.startsWith(`FAILED ${APP}:`) && l.includes("never overwritten")), r.out.join("\n"));
  });

  it("a pointer record key that already holds different bytes fails the app and is left as it was", async () => {
    const { root, commit } = repo(T);
    const r = await run(root, { apps: [{ app: APP }] }, { seed: { [rec(commit)]: "{\"other\":true}" } });
    assert.equal(r.code, 1, r.out.join("\n"));
    assert.deepEqual(recordPuts(r), []);
    assert.equal(r.object(rec(commit)), "{\"other\":true}");
  });
});

describe("publish-ci: several files at a time (R-204)", () => {
  interface Span {
    at: "start" | "end";
    op: "get" | "put";
    key: string;
    pid: number;
  }
  const lines = (file: string): Span[] => (existsSync(file) ? readFileSync(file, "utf8").split("\n").filter((l) => l.endsWith("}")).map((l) => JSON.parse(l) as Span) : []);
  /** Waits for something to have happened; a minute is a fault in the code or the test, never a slow computer. */
  async function until(what: string, happened: () => boolean): Promise<void> {
    for (const end = Date.now() + 60_000; !happened(); await new Promise((done) => setTimeout(done, 10))) {
      if (Date.now() > end) throw new Error(`a minute went by and this hadn't happened: ${what}`);
    }
  }
  const over = (pid: number): boolean => {
    try {
      return !process.kill(pid, 0);
    } catch {
      return true;
    }
  };
  /**
   * A run over `n` pictures that logs when each wrangler call starts and ends (HA-2384: what finishes after what is decided
   * here, not by a delay). `hold`: calls for these keys wait at a gate, which opens when `open` has resolved.
   */
  async function spanned(n: number, env: Record<string, string> = {}, seed: Record<string, string> = {}, hold: { keys: RegExp; open: (spans: () => Span[]) => Promise<void> } | null = null) {
    const { root, commit, sha8 } = repo(T, { [APP]: Array.from({ length: n }, (_, i) => `picture ${i}`) });
    const file = join(tmp("spans"), "spans.jsonl");
    const gate = join(tmp("gate"), "open");
    const running = run(root, { apps: [{ app: APP, images: sha8[APP] }] }, { env: { FAKE_R2_SPANS: file, ...(hold ? { FAKE_R2_HOLD: hold.keys.source, FAKE_R2_GATE: gate } : {}), ...env }, seed });
    let late: unknown = null;
    try {
      await hold?.open(() => lines(file));
    } catch (err) {
      late = err;
    }
    writeFileSync(gate, "");
    const r = await running;
    if (late !== null) throw late;
    return { r, commit, spans: lines(file), keys: pictureKeys(sha8[APP]) };
  }
  const pictureKeys = (sha8: string[] | undefined) => [...(sha8 ?? [])].sort().map((s) => `${APP}/img/${s}.webp`);
  /** The keys of `n` pictures, in the order they are asked for. */
  const keysOf = (n: number) => pictureKeys(Array.from({ length: n }, (_, i) => createHash("sha256").update(`picture ${i}`).digest("hex").slice(0, 8)));
  const any = (keys: string[]) => new RegExp(`^(${keys.map((k) => k.replaceAll(".", "\\.")).join("|")})$`);
  /** The most calls that were under way at one moment. */
  const most = (spans: Span[]) => {
    let now = 0;
    return spans.reduce((m, s) => Math.max(m, (now += s.at === "start" ? 1 : -1)), 0);
  };
  const first = (spans: Span[], match: (s: Span) => boolean) => spans.findIndex(match);
  const started = (spans: Span[]) => spans.filter((s) => s.at === "start").length;

  it("asks for several files at the same time, never for more than 6", async () => {
    assert.equal(FILES_AT_A_TIME, 6);
    const hold = { keys: /\.webp$/, open: (spans: () => Span[]) => until("six calls under way", () => started(spans()) >= 6) };
    const { r, spans, keys } = await spanned(20, {}, {}, hold);
    assert.equal(r.code, 0, r.out.join("\n"));
    assert.equal(most(spans), 6);
    assert.deepEqual(puts(r).filter((k) => k.endsWith(".webp")).sort(), keys, "every picture is written once");
  });

  it("at most as many jobs as the limit at one moment, each one once, for 0, 1, 6 and 25 jobs", async () => {
    for (const n of [0, 1, 6, 25]) {
      const done: number[] = [];
      let now = 0;
      let peak = 0;
      const errors = await eachAtMost(6, Array.from({ length: n }, (_, i) => async () => {
        peak = Math.max(peak, ++now);
        await new Promise((next) => setImmediate(next));
        now--;
        done.push(i);
      }));
      assert.deepEqual(errors, []);
      assert.equal(peak, Math.min(6, n), `${n} jobs`);
      assert.deepEqual(done.sort((a, b) => a - b), Array.from({ length: n }, (_, i) => i));
    }
  });

  it("after the first failure no other job is started, those under way are waited for, and every failure is kept, the first first", async () => {
    const release: (() => void)[] = [];
    const seen: number[] = [];
    const over: number[] = [];
    const all = eachAtMost(3, Array.from({ length: 9 }, (_, i) => async () => {
      seen.push(i);
      await new Promise<void>((go) => (release[i] = go));
      over.push(i);
      if (i !== 2) throw new Error(`job ${i}`);
    }));
    let settled = false;
    void all.then(() => (settled = true));
    const turn = () => new Promise((next) => setImmediate(next));
    release[1]?.();
    await turn();
    assert.deepEqual([seen, over, settled], [[0, 1, 2], [1], false]);
    release[0]?.();
    await turn();
    assert.deepEqual([seen, over, settled], [[0, 1, 2], [1, 0], false]);
    release[2]?.();
    assert.deepEqual((await all).map((e) => (e as Error).message), ["job 1", "job 0"]);
    assert.deepEqual(seen, [0, 1, 2]);
  });

  it("writes the bundle after EVERY picture, and the record after the bundle, when the first picture is the last to finish", async () => {
    const keys = keysOf(8);
    const written = (spans: Span[]) => spans.filter((s) => s.at === "end" && s.op === "put").map((s) => s.key);
    const hold = { keys: any(keys.slice(0, 1)), open: (spans: () => Span[]) => until("the seven others are written", () => written(spans()).length === 7) };
    const { r, commit, spans } = await spanned(8, {}, {}, hold);
    assert.equal(r.code, 0, r.out.join("\n"));
    assert.equal(written(spans).indexOf(keys[0] ?? ""), 7, "the first picture finished after the seven others");
    const lastPicture = spans.map((s) => s.key.endsWith(".webp")).lastIndexOf(true);
    const bundle = first(spans, (s) => s.key === `${APP}/v/${commit}/bundle.json`);
    const bundleEnd = spans.map((s) => s.key === `${APP}/v/${commit}/bundle.json`).lastIndexOf(true);
    const record = first(spans, (s) => s.key === rec(commit));
    assert.ok(lastPicture < bundle && bundleEnd < record, `picture ${lastPicture} < bundle ${bundle}..${bundleEnd} < record ${record}`);
  });

  for (const [what, knob] of [["can't be read", "FAKE_R2_FAIL_GET"], ["can't be written", "FAKE_R2_FAIL_PUT"]] as const) {
    it(`one picture of many that ${what}: no bundle, no record, and the run is red`, async () => {
      const keys = keysOf(9);
      const { r, commit } = await spanned(9, { [knob]: keys[4] ?? "" });
      assert.equal(r.code, 1, r.out.join("\n"));
      assert.equal(r.object(`${APP}/v/${commit}/bundle.json`), null);
      assert.deepEqual(puts(r).filter((k) => !k.endsWith(".webp")), []);
      assert.ok(r.out.some((l) => l.startsWith(`FAILED ${APP}:`) && l.includes(keys[4] ?? "") && (knob === "FAKE_R2_FAIL_PUT" || l.includes("UNKNOWN"))), r.out.join("\n"));
    });
  }

  it("one picture of many that already holds different bytes: it is left as it was, no bundle, no record", async () => {
    const keys = keysOf(9);
    const { r } = await spanned(9, {}, { [keys[4] ?? ""]: "other bytes" });
    assert.equal(r.code, 1, r.out.join("\n"));
    assert.equal(r.object(keys[4] ?? ""), "other bytes");
    assert.deepEqual(puts(r).filter((k) => !k.endsWith(".webp") || k === keys[4]), []);
  });

  it("after a failure no other file is started, and those under way are waited for before the app is given up", async () => {
    const keys = keysOf(20);
    const hold = {
      keys: any(keys.slice(1, 6)),
      open: async (spans: () => Span[]) => {
        await until("six calls under way", () => started(spans()) >= 6);
        // The failed read is over for the publish run too once its process is gone and this process has had its turns.
        const failed = () => spans().find((s) => s.at === "end" && s.key === keys[0]);
        await until("the first read has failed", () => over(failed()?.pid ?? process.pid));
        for (let i = 0; i < 5; i++) await new Promise((next) => setImmediate(next));
      },
    };
    const { r, spans } = await spanned(20, { FAKE_R2_FAIL_GET: keys[0] ?? "" }, {}, hold);
    assert.equal(r.code, 1, r.out.join("\n"));
    assert.deepEqual([...new Set(spans.map((s) => s.key))].sort(), keys.slice(0, 6), "only the six already started");
    const deploy = r.calls.findIndex((c) => c.op === "deploy");
    assert.deepEqual(r.calls.slice(0, deploy).filter((c) => c.op === "put").map((c) => c.key).sort(), keys.slice(1, 6), "the five under way were finished, before the deploy");
    assert.equal(r.calls.length, deploy + 1, "nothing is still being written after it");
    assert.equal(started(spans), spans.filter((s) => s.at === "end").length);
  });

  it("names every file that failed, the first one as the reason, each with a word for why and nothing else of what wrangler said (HA-2383)", async () => {
    const keys = keysOf(9);
    const hold = { keys: any(keys.slice(0, 6)), open: (spans: () => Span[]) => until("six calls under way", () => started(spans()) >= 6) };
    const { r } = await spanned(9, { FAKE_R2_FAIL_GET: any([keys[1] ?? "", keys[4] ?? ""]).source, FAKE_R2_FAIL_STATUS: "429" }, {}, hold);
    assert.equal(r.code, 1);
    const said = r.out.filter((l) => l.startsWith("FAILED"));
    assert.equal(said.length, 2, r.out.join("\n"));
    assert.equal(said.filter((l) => l.startsWith(`FAILED ${APP}: `)).length, 1, "one reason");
    assert.match(said[1] ?? "", new RegExp(`^FAILED ${APP}, too: `));
    for (const k of [keys[1], keys[4]]) assert.equal(said.filter((l) => l.includes(k ?? "?")).length, 1, `${k} is named once`);
    for (const l of said) assert.match(l, /: wrangler exited 1 \(answer 429: too many requests\)/);
    assert.doesNotMatch(r.out.join("\n"), /Failed to fetch|Cloudflare API/);
  });

  it("what wrangler says on its way out is never repeated in the log, not for a file and not for the deploy (HA-2383)", async () => {
    const { root, sha8 } = repo(T, { [APP]: ["picture one"] });
    for (const [knob, value] of [["FAKE_R2_FAIL_GET", "\\.webp$"], ["FAKE_R2_FAIL_PUT", "\\.webp$"], ["FAKE_DEPLOY_FAIL", "1"]] as const) {
      const r = await run(root, { apps: [{ app: APP, images: sha8[APP] }] }, { env: { [knob]: value, FAKE_R2_FAIL_STATUS: "no status, but s3cret-word" } });
      assert.equal(r.code, 1);
      assert.ok(r.out.some((l) => l.startsWith("FAILED") && l.includes("(no reason that is known here)")), r.out.join("\n"));
      assert.doesNotMatch(r.out.join("\n"), /s3cret-word/);
    }
  });
});

describe("publish-ci: what a failure is called (HA-2410)", () => {
  /** The reason on each FAILED line of a run in which wrangler's answer for a picture says `said`. */
  const reasons = async (said: string): Promise<string[]> => {
    const { root, sha8 } = repo(T, { [APP]: ["picture one"] });
    const r = await run(root, { apps: [{ app: APP, images: sha8[APP] }] }, { env: { FAKE_R2_FAIL_GET: "\\.webp$", FAKE_R2_FAIL_STATUS: said } });
    assert.equal(r.code, 1, r.out.join("\n"));
    return r.out.filter((l) => l.startsWith("FAILED")).map((l) => /wrangler exited 1 \((.*)\)/.exec(l)?.[1] ?? l);
  };

  it("wrangler's own words for a host name it can't resolve and a request that timed out are no connection", async () => {
    // As the installed wrangler has them: an upgrade that words them differently turns this red.
    const installed = readFileSync(join(ROOT, "node_modules", "wrangler", "wrangler-dist", "cli.js"), "utf8");
    for (const words of ["Unable to resolve Cloudflare's API hostname", "The request to Cloudflare's API timed out"]) {
      assert.ok(installed.includes(words), `the installed wrangler no longer says: ${words}`);
      assert.deepEqual(await reasons(words), ["no connection"], words);
    }
  });

  it("an answer with a status is still called by its number", async () => {
    for (const [status, words] of [["429", "too many requests"], ["503", "a fault at Cloudflare"], ["401", "not allowed"], ["403", "not allowed"]] as const) {
      assert.deepEqual(await reasons(status), [`answer ${status}: ${words}`]);
    }
  });
});

describe("publish-ci: a wrangler that doesn't end (HA-2381)", () => {
  // node_modules/.bin/wrangler starts the real CLI as a process of its own, which holds the same output pipes. These end by
  // themselves after a minute, so a fault here is a red test and not a run that never ends.
  const wrapper = (inner: string, options = "") => ({
    cmd: process.execPath,
    args: ["-e", `require("node:child_process").spawn(process.execPath, ["-e", ${JSON.stringify(inner)}], { stdio: "inherit"${options} }); setTimeout(() => {}, 60_000);`],
  });
  const LOUD_THEN_SILENT = `require("node:fs").writeFileSync(process.env.PID_FILE, String(process.pid)); process.stdout.write("x".repeat(5000)); setTimeout(() => {}, 60_000);`;
  const alive = (pid: number): boolean => {
    try {
      return process.kill(pid, 0);
    } catch {
      return false;
    }
  };
  /** Settles, or fails after half a minute: the fault this is about is a call that never comes back. */
  const inTime = <T,>(p: Promise<T>): Promise<T> => {
    let timer: NodeJS.Timeout | undefined;
    return Promise.race([p, new Promise<T>((_, no) => (timer = setTimeout(() => no(new Error("the call never came back")), 30_000)))]).finally(() => clearTimeout(timer));
  };
  /** Stops a wrapper whose inner program is loud and then silent: what the call said, and whether that inner program went too. */
  async function stopped(options = ""): Promise<{ why: string | null; gone: () => Promise<boolean> }> {
    const file = join(tmp("pid"), "pid");
    const inner = () => (existsSync(file) ? Number(readFileSync(file, "utf8")) : 0);
    after(() => void (inner() > 0 && alive(inner()) && process.kill(inner(), "SIGKILL")));
    const { why } = await inTime(wranglerAsync({ root: ROOT, env: { ...process.env, PID_FILE: file }, wrangler: wrapper(LOUD_THEN_SILENT, options) }, [], { maxBytes: 1000 }));
    const gone = async () => {
      for (const end = Date.now() + 10_000; alive(inner()) && Date.now() < end; ) await new Promise((next) => setTimeout(next, 10));
      return !alive(inner());
    };
    return { why, gone };
  }

  it("is stopped with everything it started", async () => {
    const r = await stopped();
    assert.equal(r.why, "with more than 1000 bytes");
    assert.equal(await r.gone(), true, "the program behind the wrapper is gone too");
  });

  it("comes back even when something it started got away and holds the pipes", async () => {
    assert.equal((await stopped(", detached: true")).why, "with more than 1000 bytes");
  });

  it("without an answer in time it is stopped, and one that can't be started says so", async () => {
    const env = { ...process.env };
    const silent = { cmd: process.execPath, args: ["-e", "setTimeout(() => {}, 60_000)"] };
    assert.equal((await inTime(wranglerAsync({ root: ROOT, env, wrangler: silent }, [], { timeoutMs: 300 }))).why, "after 300 ms without an answer");
    assert.match((await inTime(wranglerAsync({ root: ROOT, env, wrangler: { cmd: "./no-such-command", args: [] } }, []))).why ?? "", /ENOENT/);
  });
});

describe("publish-ci: unknown is not absent", () => {
  it("an R2 read that fails (not the missing-key answer) fails the app before its record is written", async () => {
    const { root, commit } = repo(T);
    const r = await run(root, { apps: [{ app: APP }] }, { env: { FAKE_R2_FAIL_GET: "/pointers/" } });
    assert.equal(r.code, 1, r.out.join("\n"));
    assert.deepEqual(recordPuts(r), []);
    assert.ok(r.out.some((l) => l.startsWith(`FAILED ${APP}:`) && /UNKNOWN/.test(l)), r.out.join("\n"));
    assert.ok(!r.out.some((l) => l.startsWith(`PUBLISHED ${APP} ${commit}`)), r.out.join("\n"));
  });

  it("an unreadable picture check writes no picture, no bundle and no record for that app", async () => {
    const { root, sha8 } = repo(T, { [APP]: ["picture one"] });
    const r = await run(root, { apps: [{ app: APP, images: sha8[APP] }] }, { env: { FAKE_R2_FAIL_GET: "\\.webp$" } });
    assert.equal(r.code, 1, r.out.join("\n"));
    assert.deepEqual(puts(r).filter((k) => k.startsWith(`${APP}/`)), []);
  });

  it("one app's unreadable R2 doesn't hold back another app; the run is still red", async () => {
    const { root, commit } = repo(T);
    const r = await run(root, { apps: [{ app: APP }, { app: APP2 }] }, { env: { FAKE_R2_FAIL_GET: `^${APP}/pointers/` } });
    assert.equal(r.code, 1, r.out.join("\n"));
    assert.deepEqual(recordPuts(r, APP), []);
    assert.deepEqual(recordPuts(r, APP2), [rec(commit, APP2)]);
    assert.ok(r.out.includes(`PUBLISHED ${APP2} ${commit} (1 articles)`), r.out.join("\n"));
  });

  it("a failed bundle upload never writes the pointer record", async () => {
    const { root } = repo(T);
    const r = await run(root, { apps: [{ app: APP }] }, { env: { FAKE_R2_FAIL_PUT: "bundle\\.json$" } });
    assert.equal(r.code, 1, r.out.join("\n"));
    assert.deepEqual(recordPuts(r), []);
  });

  it("a failed deploy is red, and the record it already wrote is still reported", async () => {
    const { root, commit } = repo(T);
    const r = await run(root, { apps: [{ app: APP }] }, { env: { FAKE_DEPLOY_FAIL: "1" } });
    assert.equal(r.code, 1, r.out.join("\n"));
    assert.ok(r.out.some((l) => l.startsWith("FAILED deploy")), r.out.join("\n"));
  });

  it("when what is live can't be read after the deploy, the app is FAILED UNKNOWN, never PUBLISHED", async () => {
    const { root, commit } = repo(T);
    const cases: [string, Fetch][] = [
      ["a network error", () => Promise.reject(new Error("connect ECONNREFUSED"))],
      ["a 503", async () => new Response("{}", { status: 503 })],
      ["a 404", async () => new Response("{}", { status: 404 })],
      ["a partial pointer", async () => new Response(JSON.stringify({ app: APP, commit }), { status: 200 })],
    ];
    for (const [name, f] of cases) {
      const r = await run(root, { apps: [{ app: APP }] }, { fetch: f });
      assert.equal(r.code, 1, `${name}: ${r.out.join("\n")}`);
      assert.ok(r.out.some((l) => l.startsWith(`FAILED ${APP}: UNKNOWN`)), `${name}: ${r.out.join("\n")}`);
      assert.ok(!r.out.some((l) => l.startsWith("PUBLISHED")), name);
    }
  });

  it("with no HELP_CONTENT_BASE_URL and no workers.dev URL from the deploy, the app is FAILED UNKNOWN", async () => {
    const { root } = repo(T);
    const r = await run(root, { apps: [{ app: APP }] }, { env: { FAKE_DEPLOY_FAIL: "1" } });
    assert.ok(r.out.some((l) => l.startsWith(`FAILED ${APP}: UNKNOWN`) && l.includes("workers.dev")), r.out.join("\n"));
  });

  it("HELP_CONTENT_BASE_URL, when set, is where it reads (trailing slash ignored)", async () => {
    const { root } = repo(T);
    const seen: string[] = [];
    const r = await run(root, { apps: [{ app: APP }] }, { env: { HELP_CONTENT_BASE_URL: "https://help.example/" }, fetch: async (u) => (seen.push(u), new Response("x", { status: 503 })) });
    assert.equal(r.code, 1);
    assert.deepEqual(seen, [`https://help.example/${APP}/current.json`]);
  });

  it("a Worker that serves an OLDER commit than the record just written is a red run", async () => {
    const { root, commit } = repo(T);
    const old = "0".repeat(40);
    const olderTime = "2026-12-09T00:00:00.000Z";
    const p = { schemaVersion: 1, app: APP, commit: old, commitTime: olderTime, builtAt: olderTime, bundlePath: `/${APP}/v/${old}/bundle.json`, bundleSha256: "a".repeat(64), articleCount: 1 };
    const r = await run(root, { apps: [{ app: APP }] }, { fetch: async () => new Response(JSON.stringify(p), { status: 200 }) });
    assert.equal(r.code, 1, r.out.join("\n"));
    assert.ok(r.out.some((l) => l.startsWith(`FAILED ${APP}:`) && l.includes("older")), r.out.join("\n"));
    assert.ok(!r.out.some((l) => l.startsWith(`PUBLISHED ${APP} ${commit}`)));
  });
});

describe("publish-ci: the post-deploy read waits once and never skips the Worker's cache (HA-102, R-35)", () => {
  it("waits exactly once, 11 s, before its one read per app, and sends no Cache-Control header", async () => {
    const { root } = repo(T);
    const order: string[] = [];
    const headers: (string | null)[] = [];
    const store = { f: undefined as Fetch | undefined };
    const r = await run(root, { apps: [{ app: APP }] }, {
      fetchFor: async (s) => {
        const f = await workerFetch(s, BUCKET);
        store.f = f;
        return async (u, init) => {
          order.push("read");
          headers.push(new Headers(init?.headers).get("cache-control"));
          return f(u, init);
        };
      },
      wait: async () => {
        order.push("wait");
      },
    });
    assert.equal(r.code, 0, r.out.join("\n"));
    assert.equal(READ_WAIT_MS, 11_000);
    assert.deepEqual(r.waits, [11_000]);
    assert.deepEqual(order, ["wait", "read"]);
    assert.deepEqual(headers, [null]);
  });

  /**
   * The Worker over the run's bucket, its isolate cache primed with an OLDER record before the run (as a reader would
   * have left it). `advance` is how far the run's one wait moves the clock.
   */
  async function primedRun(advance: number): Promise<Run & { reads: number }> {
    const { root } = repo(T);
    const old = "0".repeat(40);
    const olderTime = "2026-12-09T00:00:00.000Z";
    const older = { schemaVersion: 1, app: APP, commit: old, commitTime: olderTime, builtAt: olderTime, bundlePath: `/${APP}/v/${old}/bundle.json`, bundleSha256: "a".repeat(64), articleCount: 1 };
    let reads = 0;
    const realNow = Date.now;
    let offset = 0;
    Date.now = () => realNow() + offset;
    try {
      const r = await run(root, { apps: [{ app: APP }] }, {
        seed: { [recordKey(APP, olderTime, old)]: JSON.stringify(older) },
        fetchFor: async (s) => {
          const f = await workerFetch(s, BUCKET);
          const primed = await f(`https://help-content.test/${APP}/current.json`);
          assert.equal(((await primed.json()) as { commit: string }).commit, old, "the cache is primed with the older record");
          return async (u, init) => (reads++, f(u, init));
        },
        wait: async (ms) => {
          offset += advance < 0 ? ms : advance;
        },
      });
      return { ...r, reads };
    } finally {
      Date.now = realNow;
    }
  }

  it("after the wait the read is fresh: an isolate that cached the older record serves this commit → PUBLISHED", async () => {
    const r = await primedRun(-1);
    assert.equal(r.code, 0, r.out.join("\n"));
    assert.ok(r.out.some((l) => l.startsWith(`PUBLISHED ${APP} `)), r.out.join("\n"));
    assert.equal(r.reads, 1);
  });

  it("an older answer stays red, with no retry: a read still inside the cache window → FAILED, one read", async () => {
    const r = await primedRun(5_000);
    assert.equal(r.code, 1, r.out.join("\n"));
    assert.ok(r.out.some((l) => l.startsWith(`FAILED ${APP}:`) && l.includes("older")), r.out.join("\n"));
    assert.equal(r.reads, 1);
  });
});

describe("publish-ci: a refused or broken build uploads nothing", () => {
  it("a refused build exits 1 with 0 wrangler calls", async () => {
    const { root } = repo(T);
    const r = await run(root, { refuse: true });
    assert.equal(r.code, 1, r.out.join("\n"));
    assert.deepEqual(r.calls, []);
  });

  it("a build that wrote one app's bundle and then refused another uploads nothing (scripts/build.ts writes passing apps first)", async () => {
    const { root } = repo(T);
    const r = await run(root, { refuse: true, apps: [{ app: APP }] });
    assert.equal(r.code, 1, r.out.join("\n"));
    assert.deepEqual(r.calls, []);
  });

  it("a bundle whose sha256 doesn't match its pointer uploads nothing, for any app", async () => {
    const { root } = repo(T);
    const r = await run(root, { apps: [{ app: APP2 }, { app: APP, corruptSha: true }] });
    assert.equal(r.code, 1, r.out.join("\n"));
    assert.deepEqual(r.calls, []);
  });

  it("a bundle naming a picture that isn't in images/<app>/ uploads nothing", async () => {
    const { root } = repo(T);
    const r = await run(root, { apps: [{ app: APP, images: ["0badf00d"] }] });
    assert.equal(r.code, 1, r.out.join("\n"));
    assert.deepEqual(r.calls, []);
  });
});

describe("publish-ci: video files (R-111)", () => {
  /** A repo with videos/<app>/intro.{mp4,vtt,webp}; returns each file's `<sha8>.<ext>`. */
  function videoRepo(files: Record<string, string> = { "intro.mp4": "movie bytes", "intro.vtt": "WEBVTT\n", "intro.webp": "RIFF....WEBP" }) {
    const { root } = repo(T);
    mkdirSync(join(root, "videos", APP), { recursive: true });
    const names: Record<string, string> = {};
    for (const [name, body] of Object.entries(files)) {
      writeFileSync(join(root, "videos", APP, name), body);
      const ext = name.split(".").pop() ?? "";
      names[ext] = `${createHash("sha256").update(body).digest("hex").slice(0, 8)}.${ext}`;
    }
    git(root, ["add", "-A"]);
    git(root, ["commit", "-q", "-m", "videos"], T);
    return { root, commit: git(root, ["rev-parse", "HEAD"]), names };
  }

  it("uploads each video file at <app>/video/<sha8>.<ext> with its content type and immutable caching, before the bundle", async () => {
    const { root, commit, names } = videoRepo();
    const r = await run(root, { apps: [{ app: APP, video: { src: names.mp4, captions: names.vtt, poster: names.webp } }] });
    assert.equal(r.code, 0, r.out.join("\n"));
    const types: Record<string, string> = { mp4: "video/mp4", vtt: "text/vtt; charset=utf-8", webp: "image/webp" };
    for (const [ext, name] of Object.entries(names)) {
      assert.deepEqual(r.meta(`${APP}/video/${name}`), { contentType: types[ext], cacheControl: "public, max-age=31536000, immutable" }, ext);
      assert.ok(puts(r).indexOf(`${APP}/video/${name}`) < puts(r).indexOf(`${APP}/v/${commit}/bundle.json`), `${ext} before the bundle`);
    }
    assert.equal(r.object(`${APP}/video/${names.mp4}`), "movie bytes");
  });

  it("uploads the film for a phone and its poster too (R-208), and one that isn't on disk stops the app", async () => {
    const { root, commit, names } = videoRepo();
    writeFileSync(join(root, "videos", APP, "intro-phone.mp4"), "upright movie bytes");
    writeFileSync(join(root, "videos", APP, "intro-phone.webp"), "RIFF.up.WEBP");
    git(root, ["add", "-A"], T);
    git(root, ["commit", "-q", "-m", "phone"], T);
    const sha = (s: string): string => createHash("sha256").update(s).digest("hex").slice(0, 8);
    const phone = { src: `${sha("upright movie bytes")}.mp4`, poster: `${sha("RIFF.up.WEBP")}.webp` };
    const video = { src: names.mp4, captions: names.vtt, poster: names.webp };
    const r = await run(root, { apps: [{ app: APP, video: { ...video, phone } }] });
    assert.equal(r.code, 0, r.out.join("\n"));
    const head = git(root, ["rev-parse", "HEAD"]);
    assert.notEqual(head, commit);
    for (const name of [phone.src, phone.poster]) assert.ok(puts(r).includes(`${APP}/video/${name}`) && puts(r).indexOf(`${APP}/video/${name}`) < puts(r).indexOf(`${APP}/v/${head}/bundle.json`), `${name} before the bundle`);
    assert.equal(r.object(`${APP}/video/${phone.src}`), "upright movie bytes");
    for (const bad of [{ ...phone, src: "00000000.mp4" }, { ...phone, poster: "00000000.webp" }, { src: phone.src }]) {
      const no = await run(root, { apps: [{ app: APP, video: { ...video, phone: bad } }] });
      assert.notEqual(no.code, 0, JSON.stringify(bad));
      assert.deepEqual(puts(no), [], JSON.stringify(bad));
    }
  });

  it("a bundle naming a video file that isn't in videos/<app>/ uploads nothing", async () => {
    const { root, names } = videoRepo();
    const r = await run(root, { apps: [{ app: APP, video: { src: "00000000.mp4", captions: names.vtt } }] });
    assert.equal(r.code, 1);
    assert.ok(r.out.some((l) => /names \/pathfinder-pro\/video\/00000000\.mp4, which no file under videos\/pathfinder-pro\/ hashes to/.test(l)), r.out.join("\n"));
    assert.deepEqual(puts(r), []);
  });
});

describe("publish-ci: shallow clones (Workers Builds)", () => {
  it("a clone address with a name and a password in it is never logged (HA-2383)", async () => {
    const { root: origin } = repo(T);
    writeFileSync(join(origin, "README.md"), "second\n");
    git(origin, ["commit", "-q", "-am", "second"], "2026-12-10T02:00:00Z");
    const clone = tmp("shallow");
    execFileSync("git", ["clone", "-q", "--depth", "1", `file://${origin}`, clone], { env: gitEnv("2026-12-10T02:00:00Z") });
    // git leaves both out of its own messages today; this one, first on the run's PATH, doesn't.
    const bin = tmp("bin");
    const says = "fatal: unable to access 'https://someone:s3cret-word@example.test/x.git/': no answer";
    writeFileSync(join(bin, "git"), `#!/bin/sh\nif [ "$1" = fetch ]; then echo "${says}" >&2; exit 128; fi\nPATH='${process.env.PATH ?? ""}' exec git "$@"\n`, { mode: 0o755 });
    const r = await run(clone, { apps: [{ app: APP }] }, { env: { PATH: `${bin}:${process.env.PATH ?? ""}` } });
    assert.equal(r.code, 1);
    assert.match(r.out.join("\n"), /origin \(exit 128: fatal: unable to access 'https:\/\/example\.test\/x\.git\/': no answer\)/);
    assert.doesNotMatch(r.out.join("\n"), /s3cret-word|someone/);
  });

  it("deepens a shallow clone before building, so per-file git dates are the files' own", async () => {
    const { root: origin } = repo(T);
    writeFileSync(join(origin, "README.md"), "second\n");
    git(origin, ["commit", "-q", "-am", "second"], "2026-12-10T02:00:00Z");
    const clone = tmp("shallow");
    execFileSync("git", ["clone", "-q", "--depth", "1", `file://${origin}`, clone], { env: gitEnv("2026-12-10T02:00:00Z") });
    assert.equal(git(clone, ["rev-parse", "--is-shallow-repository"]), "true");
    const r = await run(clone, { apps: [{ app: APP }] });
    assert.equal(r.code, 0, r.out.join("\n"));
    assert.equal(git(clone, ["rev-parse", "--is-shallow-repository"]), "false");
    assert.equal(git(clone, ["rev-list", "--count", "HEAD"]), "2");
  });

  it("a shallow clone that can't be deepened fails before the build, with 0 wrangler calls", async () => {
    const { root: origin } = repo(T);
    writeFileSync(join(origin, "README.md"), "second\n");
    git(origin, ["commit", "-q", "-am", "second"], "2026-12-10T02:00:00Z");
    const clone = tmp("shallow");
    execFileSync("git", ["clone", "-q", "--depth", "1", `file://${origin}`, clone], { env: gitEnv("2026-12-10T02:00:00Z") });
    git(clone, ["remote", "set-url", "origin", `file://${origin}-gone`]);
    const r = await run(clone, { apps: [{ app: APP }] });
    assert.equal(r.code, 1, r.out.join("\n"));
    assert.deepEqual(r.calls, []);
    assert.ok(r.out.some((l) => /shallow/i.test(l)), r.out.join("\n"));
  });
});

describe("publish-ci: the real build", () => {
  it("publishes this repo's real bundle: PUBLISHED <app> <HEAD> (<n> articles) for every app under articles/", { timeout: 180_000 }, async () => {
    const head = git(ROOT, ["rev-parse", "HEAD"]);
    const apps = readdirSync(join(ROOT, "articles")).sort();
    const r = await run(ROOT, null, { realBuild: true });
    assert.equal(r.code, 0, r.out.join("\n"));
    for (const app of apps) {
      const n = readdirSync(join(ROOT, "articles", app)).filter((f) => f.endsWith(".md")).length;
      assert.ok(r.out.includes(`PUBLISHED ${app} ${head} (${n} articles)`), r.out.join("\n"));
      const key = recordPuts(r, app)[0] ?? "";
      const pointer = JSON.parse(r.object(key) ?? "{}") as { bundleSha256: string; bundlePath: string };
      const bundle = r.object(pointer.bundlePath.slice(1)) ?? "";
      assert.equal(createHash("sha256").update(bundle).digest("hex"), pointer.bundleSha256);
    }
  });
});
