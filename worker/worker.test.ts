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

describe("worker: video files (R-111)", () => {
  let mf: Miniflare;
  const MP4 = Buffer.from(Array.from({ length: 1000 }, (_, i) => i % 251));
  const VSHA = "9a8b7c6d";
  before(async () => {
    mf = await worker({ WORKER_COMMIT, HELP_APPS: APP });
    const r2 = await mf.getR2Bucket("HELP_CONTENT");
    await r2.put(`${APP}/video/${VSHA}.mp4`, MP4);
    await r2.put(`${APP}/video/${VSHA}.vtt`, "WEBVTT\n");
    await r2.put(`${APP}/video/${VSHA}.webp`, "RIFF....WEBP");
  });
  after(async () => {
    await mf.dispose();
  });
  const get = (path: string, headers: Record<string, string> = {}, method = "GET") => mf.dispatchFetch(`${BASE}${path}`, { method, headers });

  it("serves each kind with its content type, immutable caching, and the whole file (200)", async () => {
    for (const [ext, type, body] of [["mp4", "video/mp4", null], ["vtt", "text/vtt; charset=utf-8", "WEBVTT\n"], ["webp", "image/webp", "RIFF....WEBP"]] as const) {
      const res = await get(`/${APP}/video/${VSHA}.${ext}`);
      assert.equal(res.status, 200, ext);
      assert.equal(res.headers.get("content-type"), type, ext);
      assert.equal(res.headers.get("cache-control"), "public, max-age=31536000, immutable", ext);
      const bytes = Buffer.from(await res.arrayBuffer());
      if (body === null) assert.deepEqual(bytes, MP4);
      else assert.equal(bytes.toString("utf8"), body);
    }
    const mp4 = await get(`/${APP}/video/${VSHA}.mp4`);
    assert.equal(mp4.headers.get("accept-ranges"), "bytes", "an MP4 says it takes ranges");
    await mp4.arrayBuffer();
  });

  it("answers an MP4 byte range with 206 and Content-Range: a first range, an open end, a suffix", async () => {
    for (const [range, start, end] of [["bytes=0-1", 0, 1], ["bytes=100-199", 100, 199], ["bytes=990-", 990, 999], ["bytes=-10", 990, 999], ["bytes=900-5000", 900, 999]] as const) {
      const res = await get(`/${APP}/video/${VSHA}.mp4`, { range });
      assert.equal(res.status, 206, range);
      assert.equal(res.headers.get("content-range"), `bytes ${start}-${end}/1000`, range);
      assert.equal(res.headers.get("content-type"), "video/mp4", range);
      assert.equal(res.headers.get("content-length"), String(end - start + 1), range);
      assert.deepEqual(Buffer.from(await res.arrayBuffer()), MP4.subarray(start, end + 1), range);
    }
  });

  it("answers a range it can't satisfy with 416 and Content-Range: bytes */<size>", async () => {
    for (const range of ["bytes=1000-", "bytes=5000-6000", "bytes=-0"]) {
      const res = await get(`/${APP}/video/${VSHA}.mp4`, { range });
      assert.equal(res.status, 416, range);
      assert.equal(res.headers.get("content-range"), "bytes */1000", range);
      await res.arrayBuffer();
    }
  });

  it("a malformed or multi-part Range, and a Range on captions or a poster, get the whole file (200)", async () => {
    for (const [path, range] of [[`/${APP}/video/${VSHA}.mp4`, "bytes=5-2"], [`/${APP}/video/${VSHA}.mp4`, "bytes=0-1,5-6"], [`/${APP}/video/${VSHA}.mp4`, "items=0-1"], [`/${APP}/video/${VSHA}.vtt`, "bytes=0-1"]] as const) {
      const res = await get(path, { range });
      assert.equal(res.status, 200, `${path} ${range}`);
      assert.equal(res.headers.get("content-range"), null);
      await res.arrayBuffer();
    }
  });

  it("HEAD gives the headers and no body; a missing file, a bad sha or a bad kind is 404", async () => {
    const head = await get(`/${APP}/video/${VSHA}.mp4`, {}, "HEAD");
    assert.equal(head.status, 200);
    assert.equal(head.headers.get("content-type"), "video/mp4");
    assert.equal(await head.text(), "");
    for (const path of [`/${APP}/video/00000000.mp4`, `/${APP}/video/XYZ.mp4`, `/${APP}/video/${VSHA}.mov`, `/Bad_App/video/${VSHA}.mp4`]) {
      const res = await get(path, { range: "bytes=0-1" });
      assert.equal(res.status, 404, path);
      await res.arrayBuffer();
    }
  });

  it("R2 failing is 503 no-store, never 404 (unknown is not absent, R-4): whole file, range and HEAD", async () => {
    type Handler = { fetch: (req: Request, env: unknown) => Promise<Response> };
    const h = ((await import(pathToFileURL(join(ROOT, "worker", "index.ts")).href)) as { default: Handler }).default;
    const down = { get: async () => Promise.reject(new Error("R2 down (test)")), head: async () => Promise.reject(new Error("R2 down (test)")) };
    const headOk = { head: async () => ({ size: 1000 }), get: async () => Promise.reject(new Error("R2 get down (test)")) };
    const orig = console.error;
    console.error = () => undefined;
    try {
      for (const [bucket, init] of [[down, {}], [down, { headers: { range: "bytes=0-1" } }], [headOk, { headers: { range: "bytes=0-1" } }], [down, { method: "HEAD" }]] as const) {
        const res = await h.fetch(new Request(`${BASE}/${APP}/video/${VSHA}.mp4`, init), { HELP_CONTENT: bucket });
        assert.equal(res.status, 503, JSON.stringify(init));
        assert.equal(res.headers.get("cache-control"), "no-store");
      }
    } finally {
      console.error = orig;
    }
  });

  // A player reads the caption file with the page's own script, from a page on another web address.
  it("every answer on a video address carries Access-Control-Allow-Origin * and no credentials header: 200, 206, 416, 404, GET, HEAD and another method", async () => {
    const cases: [string, Record<string, string>, number][] = [
      [`/${APP}/video/${VSHA}.mp4`, {}, 200],
      [`/${APP}/video/${VSHA}.vtt`, {}, 200],
      [`/${APP}/video/${VSHA}.webp`, {}, 200],
      [`/${APP}/video/${VSHA}.mp4`, { range: "bytes=0-1" }, 206],
      [`/${APP}/video/${VSHA}.mp4`, { range: "bytes=5000-" }, 416],
      [`/${APP}/video/00000000.vtt`, {}, 404],
      [`/${APP}/video/00000000.mp4`, { range: "bytes=0-1" }, 404],
      [`/${APP}/video/XYZ.webp`, {}, 404],
      [`/Bad_App/video/${VSHA}.mp4`, {}, 404],
    ];
    const check = async (path: string, headers: Record<string, string>, method: string, status: number) => {
      const res = await get(path, headers, method);
      const what = `${method} ${path} ${JSON.stringify(headers)}`;
      assert.equal(res.status, status, what);
      assert.equal(res.headers.get("access-control-allow-origin"), "*", what);
      assert.equal(res.headers.get("access-control-allow-credentials"), null, what);
      await res.arrayBuffer();
    };
    for (const [path, headers, status] of cases) for (const method of ["GET", "HEAD"]) await check(path, headers, method, status);
    // A wrong method stays 404 here: 405 is the view routes' answer.
    await check(`/${APP}/video/${VSHA}.mp4`, {}, "POST", 404);
  });

  it("a video address answers 503 with Access-Control-Allow-Origin * when R2 fails", async () => {
    type Handler = { fetch: (req: Request, env: unknown) => Promise<Response> };
    const h = ((await import(pathToFileURL(join(ROOT, "worker", "index.ts")).href)) as { default: Handler }).default;
    const down = { get: async () => Promise.reject(new Error("R2 down (test)")), head: async () => Promise.reject(new Error("R2 down (test)")) };
    const orig = console.error;
    console.error = () => undefined;
    try {
      for (const [ext, init] of [["vtt", {}], ["mp4", { headers: { range: "bytes=0-1" } }], ["webp", { method: "HEAD" }]] as const) {
        const res = await h.fetch(new Request(`${BASE}/${APP}/video/${VSHA}.${ext}`, init), { HELP_CONTENT: down });
        assert.equal(res.status, 503, ext);
        assert.equal(res.headers.get("access-control-allow-origin"), "*", ext);
        assert.equal(res.headers.get("access-control-allow-credentials"), null, ext);
      }
    } finally {
      console.error = orig;
    }
  });

  it("nothing beside the video files gets Access-Control-Allow-Origin: pictures, bundles, current.json, pointer records, health, other paths", async () => {
    const r2 = await mf.getR2Bucket("HELP_CONTENT");
    await seedRecord(r2, COMMIT, T1);
    await r2.put(`${APP}/v/${COMMIT}/bundle.json`, BUNDLE);
    await r2.put(`${APP}/img/${SHA8}.webp`, "RIFF....WEBP");
    const cases: [string, Record<string, string>, number][] = [
      [`/${APP}/img/${SHA8}.webp`, {}, 200],
      [`/${APP}/v/${COMMIT}/bundle.json`, {}, 200],
      [`/${APP}/current.json`, {}, 200],
      [`/${APP}/current.json`, { "if-none-match": `"${COMMIT}"` }, 304],
      [`/${recordKey(APP, T1, COMMIT)}`, {}, 404],
      ["/health", {}, 200],
      [`/${APP}/video/${VSHA}.mov`, {}, 404],
      [`/${APP}/video/${VSHA}.mp4/x`, {}, 404],
      [`/x/${APP}/video/${VSHA}.mp4`, {}, 404],
      [`/${APP}/video/`, {}, 404],
      ["/", {}, 404],
    ];
    for (const [path, headers, status] of cases) {
      for (const method of ["GET", "HEAD"]) {
        const res = await get(path, headers, method);
        assert.equal(res.status, status, `${method} ${path}`);
        assert.equal(res.headers.get("access-control-allow-origin"), null, `${method} ${path}`);
        await res.arrayBuffer();
      }
    }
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
