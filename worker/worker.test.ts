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
import { BUCKET } from "./paths.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BASE = "https://help-content.test";
const APP = "pathfinder-pro";
const COMMIT = "0123456789abcdef0123456789abcdef01234567";
const WORKER_COMMIT = "89abcdef0123456789abcdef0123456789abcdef";
const SHA8 = "1a2b3c4d";
const POINTER = JSON.stringify({ schemaVersion: 1, app: APP, commit: COMMIT, commitTime: "2026-12-10T01:00:00.000Z", builtAt: "2026-12-10T01:00:00.000Z", bundlePath: `/${APP}/v/${COMMIT}/bundle.json`, bundleSha256: "a".repeat(64), articleCount: 1 });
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
  return new Miniflare(convertV4MiniflareOptions({ modules: true, script: workerScript(), compatibilityDate: compatibilityDate(), r2Buckets: ["HELP_CONTENT"], bindings }));
}

describe("worker: paths and cache headers", () => {
  let mf: Miniflare;
  before(async () => {
    mf = await worker({ WORKER_COMMIT, HELP_APPS: APP });
    const r2 = await mf.getR2Bucket("HELP_CONTENT");
    await r2.put(`${APP}/current.json`, POINTER);
    await r2.put(`${APP}/v/${COMMIT}/bundle.json`, BUNDLE);
    await r2.put(`${APP}/img/${SHA8}.webp`, "RIFF....WEBP");
    await r2.put(`${APP}/img/index.json`, JSON.stringify({ schemaVersion: 1, images: [SHA8] }));
  });
  after(async () => {
    await mf.dispose();
  });

  it("serves current.json with max-age=30, must-revalidate and the strong ETag \"<commit>\"", async () => {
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
      ["/e"],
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
  it("lists every app: its live commit, null when it has no pointer, \"unknown\" when its pointer can't be read", async () => {
    const mf = await worker({ WORKER_COMMIT, HELP_APPS: `${APP},home-ready,rello` });
    try {
      const r2 = await mf.getR2Bucket("HELP_CONTENT");
      await r2.put(`${APP}/current.json`, POINTER);
      await r2.put("home-ready/current.json", "not json");
      const res = await mf.dispatchFetch(`${BASE}/health`);
      assert.equal(res.status, 200);
      assert.equal(res.headers.get("cache-control"), "no-store");
      assert.deepEqual(await res.json(), { worker: WORKER_COMMIT, apps: { [APP]: COMMIT, "home-ready": "unknown", rello: null } });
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

describe("worker: R2 itself failing is 503, never 404", () => {
  type Handler = { fetch: (req: Request, env: unknown) => Promise<Response> };
  const throwing = { get: async () => Promise.reject(new Error("R2 down (test)")) };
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

  it("current.json and a bundle answer 503 no-store when the bucket read throws", async () => {
    const h = await load();
    for (const path of [`/${APP}/current.json`, `/${APP}/v/${COMMIT}/bundle.json`]) {
      const res = await quiet(() => h.fetch(new Request(`${BASE}${path}`), { HELP_CONTENT: throwing }));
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
});
