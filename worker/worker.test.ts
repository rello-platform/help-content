/**
 * P-3: the help-content Worker (platform spec §4.3). worker/index.ts is bundled with esbuild (as wrangler does) and
 * run in Miniflare's workerd with a local R2 bucket, so these tests read the real runtime's responses: each path's
 * Cache-Control, the pointer's strong ETag and 304, /health with an app whose pointer can't be read, and 404 for the
 * rest. R2 failing outright can't be staged in Miniflare, so the last block calls the handler directly with a bucket
 * whose get() throws.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { buildSync } from "esbuild";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { BUCKET, MAX_RECORD_WALK, recordKey } from "./paths.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BASE = "https://help-content.test";
const APP = "pathfinder-pro";
const COMMIT = "0123456789abcdef0123456789abcdef01234567";
const WORKER_COMMIT = "89abcdef0123456789abcdef0123456789abcdef";
const SHA8 = "1a2b3c4d";
const pointerOf = (commit: string, time: string, app = APP) =>
  JSON.stringify({ schemaVersion: 1, app, commit, commitTime: time, builtAt: time, bundlePath: `/${app}/v/${commit}/bundle.json`, bundleSha256: "a".repeat(64), articleCount: 1 });
const T1 = "2026-12-10T01:00:00.000Z";
const POINTER = pointerOf(COMMIT, T1);
/** Seeds a pointer record the way publish-ci writes it (worker/paths.mjs recordKey). */
const seedRecord = async (r2: { put: (k: string, v: string) => Promise<unknown> }, commit: string, time: string, text = pointerOf(commit, time), app = APP) =>
  r2.put(recordKey(app, time, commit), text);
const BUNDLE = JSON.stringify({ schemaVersion: 1, app: APP, commit: COMMIT });

function workerScript(): string {
  const out = buildSync({ entryPoints: [join(ROOT, "worker", "index.ts")], bundle: true, format: "esm", platform: "neutral", target: "es2022", write: false });
  return out.outputFiles[0]?.text ?? "";
}

function compatibilityDate(): string {
  const raw = readFileSync(join(ROOT, "wrangler.jsonc"), "utf8");
  const m = /"compatibility_date":\s*"([^"]+)"/.exec(raw);
  if (!m?.[1]) throw new Error("wrangler.jsonc has no compatibility_date");
  return m[1];
}

async function worker(bindings: Record<string, string>): Promise<Miniflare> {
  // Miniflare 5 (wrangler 4.168.0's) takes a new options shape; its own converter maps the v4 shape onto it.
  return new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      cf: false, // no fetch of workers.cloudflare.com/cf.json: tests open no connection off this machine
      script: workerScript(),
      compatibilityDate: compatibilityDate(),
      r2Buckets: ["HELP_CONTENT"],
      durableObjects: { HELP_STATS: { className: "HelpStats", useSQLite: true } },
      bindings,
    }),
  );
}

describe("worker: paths and cache headers", () => {
  let mf: Miniflare;
  before(async () => {
    mf = await worker({ WORKER_COMMIT, HELP_APPS: APP });
    const r2 = await mf.getR2Bucket("HELP_CONTENT");
    await seedRecord(r2, COMMIT, T1);
    // An older record: never the one served.
    await seedRecord(r2, "1".repeat(40), "2026-12-09T01:00:00.000Z");
    await r2.put(`${APP}/v/${COMMIT}/bundle.json`, BUNDLE);
    await r2.put(`${APP}/img/${SHA8}.webp`, "RIFF....WEBP");
    await r2.put(`${APP}/img/index.json`, JSON.stringify({ schemaVersion: 1, images: [SHA8] }));
  });
  after(async () => {
    await mf.dispose();
  });

  it("serves current.json from the newest pointer record, with max-age=30, must-revalidate and the strong ETag \"<commit>\"", async () => {
    const res = await mf.dispatchFetch(`${BASE}/${APP}/current.json`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("cache-control"), "public, max-age=30, must-revalidate");
    assert.equal(res.headers.get("etag"), `"${COMMIT}"`);
    assert.match(res.headers.get("content-type") ?? "", /^application\/json/);
    assert.equal(await res.text(), POINTER);
  });

  it("answers 304 with no body when If-None-Match carries the commit (strong, weak, or in a list)", async () => {
    for (const inm of [`"${COMMIT}"`, `W/"${COMMIT}"`, `"x", "${COMMIT}"`, "*"]) {
      const res = await mf.dispatchFetch(`${BASE}/${APP}/current.json`, { headers: { "if-none-match": inm } });
      assert.equal(res.status, 304, `If-None-Match: ${inm}`);
      assert.equal(res.headers.get("etag"), `"${COMMIT}"`);
      assert.equal(res.headers.get("cache-control"), "public, max-age=30, must-revalidate");
      assert.equal(await res.text(), "");
    }
  });

  it("answers 200 when If-None-Match names another commit", async () => {
    const res = await mf.dispatchFetch(`${BASE}/${APP}/current.json`, { headers: { "if-none-match": `"${"f".repeat(40)}"` } });
    assert.equal(res.status, 200);
    assert.equal(await res.text(), POINTER);
  });

  it("serves a bundle as immutable for a year", async () => {
    const res = await mf.dispatchFetch(`${BASE}/${APP}/v/${COMMIT}/bundle.json`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("cache-control"), "public, max-age=31536000, immutable");
    assert.match(res.headers.get("content-type") ?? "", /^application\/json/);
    assert.equal(await res.text(), BUNDLE);
  });

  it("serves an image as immutable webp", async () => {
    const res = await mf.dispatchFetch(`${BASE}/${APP}/img/${SHA8}.webp`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("cache-control"), "public, max-age=31536000, immutable");
    assert.equal(res.headers.get("content-type"), "image/webp");
    await res.arrayBuffer();
  });

  it("HEAD gives the headers with no body", async () => {
    const res = await mf.dispatchFetch(`${BASE}/${APP}/current.json`, { method: "HEAD" });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("etag"), `"${COMMIT}"`);
    assert.equal(await res.text(), "");
  });

  it("404s (no-store) for a missing object, a malformed path, another method, the image index, and anything else", async () => {
    const cases: [string, { method: string; body?: string }?][] = [
      [`/${APP}/v/${"e".repeat(40)}/bundle.json`],
      [`/${APP}/v/${COMMIT.slice(0, 7)}/bundle.json`],
      [`/${APP}/img/zzzzzzzz.webp`],
      [`/${APP}/img/index.json`],
      [`/Bad_App/current.json`],
      ["/home-ready/current.json"],
      [`/${APP}/current.json`, { method: "POST", body: "{}" }],
      ["/"],
      // GET /e is 405 since P-10 (HA-302): worker/views.test.ts.
      ["/health/"],
    ];
    for (const [path, init] of cases) {
      const res = await mf.dispatchFetch(`${BASE}${path}`, init);
      assert.equal(res.status, 404, `${init?.method ?? "GET"} ${path}`);
      assert.equal(res.headers.get("cache-control"), "no-store", path);
      await res.text();
    }
  });
});

describe("worker: /health", () => {
  it("lists every app: its live commit, null with no records, and a skipped invalid newest record, never hidden", async () => {
    const mf = await worker({ WORKER_COMMIT, HELP_APPS: `${APP},home-ready,rello` });
    try {
      const r2 = await mf.getR2Bucket("HELP_CONTENT");
      await seedRecord(r2, COMMIT, T1);
      const older = "2".repeat(40);
      await seedRecord(r2, older, T1, pointerOf(older, T1, "home-ready"), "home-ready");
      await seedRecord(r2, "3".repeat(40), "2026-12-10T09:00:00.000Z", "not json", "home-ready");
      const res = await mf.dispatchFetch(`${BASE}/health`);
      assert.equal(res.status, 200);
      assert.equal(res.headers.get("cache-control"), "no-store");
      const body = (await res.json()) as { worker: string; apps: Record<string, unknown> };
      assert.equal(body.worker, WORKER_COMMIT);
      assert.equal(body.apps[APP], COMMIT);
      assert.equal(body.apps.rello, null);
      assert.deepEqual({ ...(body.apps["home-ready"] as object), reason: "…" }, { commit: older, newestRecord: "invalid", skipped: 1, reason: "…" });
    } finally {
      await mf.dispose();
    }
  });

  it("says \"unknown\" for the Worker commit and the app list when the deploy didn't pass them", async () => {
    const mf = await worker({});
    try {
      const res = await mf.dispatchFetch(`${BASE}/health`);
      assert.equal(res.status, 200);
      assert.equal(res.headers.get("cache-control"), "no-store");
      assert.deepEqual(await res.json(), { worker: "unknown", apps: "unknown" });
    } finally {
      await mf.dispose();
    }
  });
});

describe("worker: the newest valid record (R-30)", () => {
  it("serves the newest record by commitTime, whatever order the records were written in", async () => {
    const mf = await worker({});
    try {
      const r2 = await mf.getR2Bucket("HELP_CONTENT");
      const newest = "4".repeat(40);
      await seedRecord(r2, newest, "2026-12-10T08:00:00.000Z");
      await seedRecord(r2, COMMIT, T1);
      await seedRecord(r2, "5".repeat(40), "2026-12-10T04:00:00.000Z");
      const res = await mf.dispatchFetch(`${BASE}/${APP}/current.json`);
      assert.equal(res.status, 200);
      assert.equal(res.headers.get("etag"), `"${newest}"`);
    } finally {
      await mf.dispose();
    }
  });

  it("skips newer invalid records (partial, wrong path, key/commit mismatch) and serves the newest valid one", async () => {
    const mf = await worker({});
    try {
      const r2 = await mf.getR2Bucket("HELP_CONTENT");
      await seedRecord(r2, COMMIT, T1);
      const bad = (n: string) => n.repeat(40);
      await seedRecord(r2, bad("6"), "2026-12-10T05:00:00.000Z", JSON.stringify({ app: APP, commit: bad("6") }));
      await seedRecord(r2, bad("7"), "2026-12-10T06:00:00.000Z", JSON.stringify({ ...JSON.parse(pointerOf(bad("7"), "2026-12-10T06:00:00.000Z")), bundlePath: "/does-not-exist" }));
      // A valid pointer filed under another commit's key: the key would lie about what it holds.
      await r2.put(recordKey(APP, "2026-12-10T07:00:00.000Z", bad("8")), pointerOf(bad("9"), "2026-12-10T07:00:00.000Z"));
      const res = await mf.dispatchFetch(`${BASE}/${APP}/current.json`);
      assert.equal(res.status, 200);
      assert.equal(res.headers.get("etag"), `"${COMMIT}"`);
      assert.equal(await res.text(), POINTER);
    } finally {
      await mf.dispose();
    }
  });

  it("records that exist but are all invalid are 503, not 404 (no valid pointer is not no pointer)", async () => {
    const mf = await worker({});
    try {
      const r2 = await mf.getR2Bucket("HELP_CONTENT");
      await seedRecord(r2, COMMIT, T1, "{}");
      const res = await mf.dispatchFetch(`${BASE}/${APP}/current.json`);
      assert.equal(res.status, 503);
      assert.equal(res.headers.get("cache-control"), "no-store");
      await res.text();
    } finally {
      await mf.dispose();
    }
  });

  it(`more than ${MAX_RECORD_WALK} invalid newest records is 503 and "unknown" on /health`, async () => {
    const mf = await worker({ HELP_APPS: APP });
    try {
      const r2 = await mf.getR2Bucket("HELP_CONTENT");
      await seedRecord(r2, COMMIT, T1);
      for (let i = 0; i < MAX_RECORD_WALK; i++) await seedRecord(r2, (i + 10).toString(16).repeat(40).slice(0, 40), `2026-12-10T1${i}:00:00.000Z`, "{}");
      const res = await mf.dispatchFetch(`${BASE}/${APP}/current.json`);
      assert.equal(res.status, 503);
      await res.text();
      const h = await mf.dispatchFetch(`${BASE}/health`);
      assert.deepEqual(((await h.json()) as { apps: Record<string, unknown> }).apps, { [APP]: "unknown" });
    } finally {
      await mf.dispose();
    }
  });

  it("HA-102: a request with Cache-Control: no-cache is served from the isolate cache (list 1, get 1 for both)", async () => {
    const calls = { list: 0, get: 0 };
    const text = pointerOf(COMMIT, T1);
    // A fresh bucket object: the isolate cache is per bucket, so nothing earlier is reused.
    const bucket = {
      list: async () => (calls.list++, { objects: [{ key: recordKey(APP, T1, COMMIT) }], truncated: false, delimitedPrefixes: [] }),
      get: async () => (calls.get++, { text: async () => text }),
    };
    const h = ((await import(pathToFileURL(join(ROOT, "worker", "index.ts")).href)) as { default: { fetch: (req: Request, env: unknown) => Promise<Response> } }).default;
    const plain = await h.fetch(new Request(`${BASE}/${APP}/current.json`), { HELP_CONTENT: bucket });
    assert.equal(plain.status, 200);
    const fresh = await h.fetch(new Request(`${BASE}/${APP}/current.json`, { headers: { "cache-control": "no-cache", pragma: "no-cache" } }), { HELP_CONTENT: bucket });
    assert.equal(fresh.status, 200);
    assert.equal(fresh.headers.get("etag"), `"${COMMIT}"`);
    assert.deepEqual(calls, { list: 1, get: 1 }, "a no-cache request made the Worker read R2 again");
  });
});

describe("worker: R2 itself failing is 503, never 404", () => {
  type Handler = { fetch: (req: Request, env: unknown) => Promise<Response> };
  const throwing = { get: async () => Promise.reject(new Error("R2 down (test)")), list: async () => Promise.reject(new Error("R2 down (test)")) };
  /** list answers, get throws: the record can be found but not read. */
  const getThrows = {
    get: async () => Promise.reject(new Error("R2 get down (test)")),
    list: async () => ({ objects: [{ key: recordKey(APP, T1, COMMIT) }], truncated: false, delimitedPrefixes: [] }),
  };
  const quiet = <T>(fn: () => Promise<T>): Promise<T> => {
    const orig = console.error;
    console.error = () => undefined;
    return fn().finally(() => {
      console.error = orig;
    });
  };
  const load = async (): Promise<Handler> => {
    const mod = (await import(pathToFileURL(join(ROOT, "worker", "index.ts")).href)) as { default: Handler };
    return mod.default;
  };

  it("current.json and a bundle answer 503 no-store when the bucket list or get throws", async () => {
    const h = await load();
    for (const [bucket, path] of [[throwing, `/${APP}/current.json`], [getThrows, `/${APP}/current.json`], [throwing, `/${APP}/v/${COMMIT}/bundle.json`]] as const) {
      const res = await quiet(() => h.fetch(new Request(`${BASE}${path}`), { HELP_CONTENT: bucket }));
      assert.equal(res.status, 503, path);
      assert.equal(res.headers.get("cache-control"), "no-store", path);
    }
  });

  it("/health shows the app as \"unknown\", not left out, when the bucket read throws", async () => {
    const h = await load();
    const res = await quiet(() => h.fetch(new Request(`${BASE}/health`), { HELP_CONTENT: throwing, WORKER_COMMIT, HELP_APPS: APP }));
    assert.deepEqual(await res.json(), { worker: WORKER_COMMIT, apps: { [APP]: "unknown" } });
  });
});

describe("worker: wrangler.jsonc", () => {
  it("names the Worker help-content and binds HELP_CONTENT to the bucket publish-ci writes", () => {
    const raw = readFileSync(join(ROOT, "wrangler.jsonc"), "utf8").replace(/^\s*\/\/.*$/gm, "");
    const cfg = JSON.parse(raw) as { name: string; main: string; r2_buckets: { binding: string; bucket_name: string }[] };
    assert.equal(cfg.name, "help-content");
    assert.equal(cfg.main, "worker/index.ts");
    assert.deepEqual(cfg.r2_buckets, [{ binding: "HELP_CONTENT", bucket_name: BUCKET }]);
  });

  it("binds HELP_STATS to the HelpStats class, with the SQLite migration the first deploy needs (P-10, R-13)", () => {
    const raw = readFileSync(join(ROOT, "wrangler.jsonc"), "utf8").replace(/^\s*\/\/.*$/gm, "");
    const cfg = JSON.parse(raw) as { durable_objects?: { bindings: unknown[] }; migrations?: unknown[] };
    assert.deepEqual(cfg.durable_objects, { bindings: [{ name: "HELP_STATS", class_name: "HelpStats" }] });
    assert.deepEqual(cfg.migrations, [{ tag: "v1", new_sqlite_classes: ["HelpStats"] }]);
  });
});
