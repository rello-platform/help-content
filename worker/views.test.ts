/**
 * P-10 (R-13, B-2): the view counter. worker/index.ts is bundled with esbuild and run in Miniflare's workerd with a
 * local R2 bucket and the SQLite-backed HelpStats Durable Object, so the counts below are the real runtime's. The
 * last block calls the handler directly where the runtime can't stage a failure (R2 or the Durable Object throwing).
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { afterEach, before, beforeEach, describe, it } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { buildSync } from "esbuild";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { recordKey } from "./paths.mjs";
import { isoWeek } from "./stats.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BASE = "https://help-content.test";
const APP = "pathfinder-pro";
const COMMIT = "0123456789abcdef0123456789abcdef01234567";
const T1 = "2026-12-10T01:00:00.000Z";
const SLUGS = ["add-a-lender", "check-your-rate", "embed-the-widget", "lead-alerts", "plans-and-billing", "rate-widget", "sign-in"];
const pointer = JSON.stringify({ schemaVersion: 1, app: APP, commit: COMMIT, commitTime: T1, builtAt: T1, bundlePath: `/${APP}/v/${COMMIT}/bundle.json`, bundleSha256: "a".repeat(64), articleCount: SLUGS.length });
const bundle = JSON.stringify({ schemaVersion: 1, app: APP, commit: COMMIT, articles: SLUGS.map((slug) => ({ slug })) });

function workerScript(): string {
  const out = buildSync({ entryPoints: [join(ROOT, "worker", "index.ts")], bundle: true, format: "esm", platform: "neutral", target: "es2022", write: false });
  return out.outputFiles[0]?.text ?? "";
}
function compatibilityDate(): string {
  const m = /"compatibility_date":\s*"([^"]+)"/.exec(readFileSync(join(ROOT, "wrangler.jsonc"), "utf8"));
  if (!m?.[1]) throw new Error("wrangler.jsonc has no compatibility_date");
  return m[1];
}

let mf: Miniflare;
const script = (() => {
  let s: string | undefined;
  return () => (s ??= workerScript());
})();

/** home-ready, published at the SAME commit as pathfinder-pro (one help-content HEAD builds every app). */
const OTHER = "home-ready";
const otherPointer = JSON.stringify({ ...JSON.parse(pointer), app: OTHER, bundlePath: `/${OTHER}/v/${COMMIT}/bundle.json`, articleCount: 1 });
const otherBundle = JSON.stringify({ schemaVersion: 1, app: OTHER, commit: COMMIT, articles: [{ slug: "other-only" }] });

async function start(withOther = false): Promise<Miniflare> {
  const m = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      cf: false, // no fetch of workers.cloudflare.com/cf.json: tests open no connection off this machine
      script: script(),
      compatibilityDate: compatibilityDate(),
      r2Buckets: ["HELP_CONTENT"],
      durableObjects: { HELP_STATS: { className: "HelpStats", useSQLite: true } },
    }),
  );
  const r2 = await m.getR2Bucket("HELP_CONTENT");
  await r2.put(recordKey(APP, T1, COMMIT), pointer);
  await r2.put(`${APP}/v/${COMMIT}/bundle.json`, bundle);
  if (withOther) {
    await r2.put(recordKey(OTHER, T1, COMMIT), otherPointer);
    await r2.put(`${OTHER}/v/${COMMIT}/bundle.json`, otherBundle);
  }
  return m;
}

const beacon = (body: unknown, type = "text/plain;charset=UTF-8") =>
  mf.dispatchFetch(`${BASE}/e`, { method: "POST", headers: { "content-type": type }, body: typeof body === "string" ? body : JSON.stringify(body) });
const view = (slug: string, app = APP) => beacon({ app, slug, kind: "view" });
async function stats(app = APP): Promise<{ status: number; headers: Headers; body: { app: string; week: string; generatedAt: string; top: { slug: string; views: number }[] } }> {
  const res = await mf.dispatchFetch(`${BASE}/${app}/stats.json`);
  return { status: res.status, headers: res.headers, body: (await res.json()) as never };
}

describe("view counter: POST /e and GET /<app>/stats.json (R-13)", () => {
  beforeEach(async () => {
    mf = await start();
  });
  afterEach(async () => {
    await mf.dispose();
  });

  it("2 beacons for one slug → that slug counted 2, in this ISO week; 204 with Access-Control-Allow-Origin *", async () => {
    for (let i = 0; i < 2; i++) {
      const res = await view("add-a-lender");
      assert.equal(res.status, 204, await res.text());
      assert.equal(res.headers.get("access-control-allow-origin"), "*");
    }
    const s = await stats();
    assert.equal(s.status, 200);
    assert.deepEqual(s.body.top, [{ slug: "add-a-lender", views: 2 }]);
    assert.equal(s.body.app, APP);
    assert.equal(s.body.week, isoWeek(new Date()));
    assert.ok(!Number.isNaN(Date.parse(s.body.generatedAt)));
  });

  it("a beacon for an unknown app → 400 and nothing counted", async () => {
    const res = await view("add-a-lender", "home-ready");
    assert.equal(res.status, 400);
    assert.match(((await res.json()) as { error: string }).error, /unknown app home-ready/);
    assert.deepEqual((await stats("home-ready")).body.top, []);
    assert.deepEqual((await stats()).body.top, []);
  });

  it("a beacon for a slug that is not in the app's newest valid bundle → 400 and nothing counted", async () => {
    const res = await view("not-an-article");
    assert.equal(res.status, 400);
    assert.match(((await res.json()) as { error: string }).error, /not-an-article is not an article/);
    assert.deepEqual((await stats()).body.top, []);
  });

  it("stats.json lists this week's top 5: most views first, ties by slug A→Z; Cache-Control 1 hour", async () => {
    const counts: Record<string, number> = { "sign-in": 4, "rate-widget": 1, "lead-alerts": 3, "add-a-lender": 3, "embed-the-widget": 2, "check-your-rate": 1, "plans-and-billing": 5 };
    for (const [slug, n] of Object.entries(counts)) for (let i = 0; i < n; i++) assert.equal((await view(slug)).status, 204);
    const s = await stats();
    assert.equal(s.status, 200);
    assert.deepEqual(s.body.top, [
      { slug: "plans-and-billing", views: 5 },
      { slug: "sign-in", views: 4 },
      { slug: "add-a-lender", views: 3 },
      { slug: "lead-alerts", views: 3 },
      { slug: "embed-the-widget", views: 2 },
    ]);
    assert.equal(s.headers.get("cache-control"), "public, max-age=3600");
    assert.equal(s.headers.get("access-control-allow-origin"), "*");
  });

  it("refuses what isn't exactly {app, slug, kind:\"view\"} (400) or isn't text/plain / application/json (415); nothing counted", async () => {
    const cases: [unknown, string, number][] = [
      ["not json", "text/plain", 400],
      [{ app: APP, slug: "sign-in", kind: "click" }, "text/plain", 400],
      [{ app: APP, slug: "sign-in", kind: "view", extra: 1 }, "text/plain", 400],
      [{ app: APP, slug: "Sign In", kind: "view" }, "text/plain", 400],
      [[{ app: APP, slug: "sign-in", kind: "view" }], "text/plain", 400],
      [{ app: APP, slug: "sign-in", kind: "view" }, "application/x-www-form-urlencoded", 415],
      [JSON.stringify({ app: APP, slug: "sign-in", kind: "view", pad: "x".repeat(2000) }), "text/plain", 413],
    ];
    for (const [body, type, status] of cases) {
      const res = await beacon(body, type);
      assert.equal(res.status, status, `${type} ${JSON.stringify(body).slice(0, 60)}`);
      await res.text();
    }
    assert.equal((await view("sign-in", APP)).status, 204, "control: a good beacon still counts");
    assert.deepEqual((await stats()).body.top, [{ slug: "sign-in", views: 1 }]);
  });

  it("application/json from fetch() is counted too, and OPTIONS /e answers the preflight: POST, content-type, any origin, 1 day", async () => {
    assert.equal((await beacon({ app: APP, slug: "sign-in", kind: "view" }, "application/json")).status, 204);
    const pre = await mf.dispatchFetch(`${BASE}/e`, { method: "OPTIONS", headers: { origin: "https://app.example", "access-control-request-method": "POST", "access-control-request-headers": "content-type" } });
    assert.equal(pre.status, 204);
    assert.equal(pre.headers.get("access-control-allow-origin"), "*");
    assert.equal(pre.headers.get("access-control-allow-methods"), "POST");
    assert.equal(pre.headers.get("access-control-allow-headers"), "content-type");
    assert.equal(pre.headers.get("access-control-max-age"), "86400");
    assert.equal(pre.headers.get("access-control-allow-credentials"), null);
    const get = await mf.dispatchFetch(`${BASE}/e`);
    assert.equal(get.status, 405, "GET /e is the wrong method");
    await get.text();
  });
});

describe("HA-300: two apps at the same commit never share slugs", () => {
  afterEach(async () => {
    await mf.dispose();
  });
  for (const first of [APP, OTHER]) {
    it(`warming ${first} first: each app counts only its own slugs`, async () => {
      mf = await start(true);
      const order = first === APP ? [APP, OTHER] : [OTHER, APP];
      for (const app of order) {
        const own = app === APP ? "sign-in" : "other-only";
        const res = await view(own, app);
        assert.equal(res.status, 204, `${app}/${own}: ${await res.text()}`);
      }
      const wrong = await view("sign-in", OTHER);
      assert.equal(wrong.status, 400, "pathfinder-pro's slug was counted for home-ready");
      await wrong.text();
      const wrong2 = await view("other-only", APP);
      assert.equal(wrong2.status, 400, "home-ready's slug was counted for pathfinder-pro");
      await wrong2.text();
      assert.deepEqual((await stats(OTHER)).body.top, [{ slug: "other-only", views: 1 }]);
      assert.deepEqual((await stats(APP)).body.top, [{ slug: "sign-in", views: 1 }]);
    });
  }
});

describe("HA-302: every /e and stats.json answer carries Access-Control-Allow-Origin *", () => {
  beforeEach(async () => {
    mf = await start();
  });
  afterEach(async () => {
    await mf.dispose();
  });
  it("404 and 405 included", async () => {
    const cases: [string, { method?: string; body?: string }, number][] = [
      [`${BASE}/e`, {}, 405],
      [`${BASE}/e`, { method: "PUT", body: "x" }, 405],
      [`${BASE}/BAD_APP/stats.json`, {}, 404],
      [`${BASE}/${APP}/stats.json`, { method: "POST", body: "x" }, 405],
    ];
    for (const [url, init, status] of cases) {
      const res = await mf.dispatchFetch(url, init);
      assert.equal(res.status, status, `${init.method ?? "GET"} ${url}`);
      assert.equal(res.headers.get("access-control-allow-origin"), "*", `${init.method ?? "GET"} ${url}`);
      await res.text();
    }
  });
});

describe("isoWeek", () => {
  it("follows ISO 8601 in UTC (week 1 holds the first Thursday; weeks start Monday)", () => {
    const cases: [string, string][] = [
      ["2026-12-10T15:00:00Z", "2026-W50"],
      ["2026-12-14T00:00:00Z", "2026-W51"],
      ["2026-12-13T23:59:59Z", "2026-W50"],
      ["2027-01-01T00:00:00Z", "2026-W53"],
      ["2027-01-04T00:00:00Z", "2027-W01"],
      ["2024-12-30T00:00:00Z", "2025-W01"],
    ];
    for (const [at, week] of cases) assert.equal(isoWeek(new Date(at)), week, at);
  });
});

describe("view counter: failures are 503, never a count or an empty list", () => {
  type Handler = { fetch: (req: Request, env: unknown) => Promise<Response> };
  let h: Handler;
  before(async () => {
    h = ((await import(pathToFileURL(join(ROOT, "worker", "index.ts")).href)) as { default: Handler }).default;
  });
  const quiet = <T>(fn: () => Promise<T>): Promise<T> => {
    const orig = console.error;
    console.error = () => undefined;
    return fn().finally(() => {
      console.error = orig;
    });
  };
  /** A HelpStats namespace that records every call and answers with `answer`. */
  const statsNs = (answer: () => Promise<Response>) => {
    const calls: string[] = [];
    return {
      calls,
      ns: { idFromName: (n: string) => n, get: () => ({ fetch: async (url: string) => (calls.push(url), answer()) }) },
    };
  };
  const goodBucket = () => ({
    list: async () => ({ objects: [{ key: recordKey(APP, T1, COMMIT) }], truncated: false, delimitedPrefixes: [] }),
    get: async (key: string) =>
      key.endsWith("bundle.json") ? { json: async () => JSON.parse(bundle), text: async () => bundle } : { text: async () => pointer },
  });
  const post = () => new Request(`${BASE}/e`, { method: "POST", headers: { "content-type": "text/plain" }, body: JSON.stringify({ app: APP, slug: "sign-in", kind: "view" }) });

  it("stats.json whose Durable Object throws or answers 500 → 503 no-store", async () => {
    for (const answer of [() => Promise.reject(new Error("DO down (test)")), async () => new Response("x", { status: 500 }), async () => Response.json([{ slug: 1 }])]) {
      const s = statsNs(answer);
      const res = await quiet(() => h.fetch(new Request(`${BASE}/${APP}/stats.json`), { HELP_CONTENT: goodBucket(), HELP_STATS: s.ns }));
      assert.equal(res.status, 503);
      assert.equal(res.headers.get("cache-control"), "no-store");
      assert.equal(s.calls.length, 1);
    }
  });

  it("a beacon while R2 can't be read → 503 and the Durable Object is never called", async () => {
    const s = statsNs(async () => new Response(null, { status: 204 }));
    const throwing = { list: async () => Promise.reject(new Error("R2 down (test)")), get: async () => Promise.reject(new Error("R2 down (test)")) };
    const res = await quiet(() => h.fetch(post(), { HELP_CONTENT: throwing, HELP_STATS: s.ns }));
    assert.equal(res.status, 503);
    assert.deepEqual(s.calls, []);
  });

  it("a beacon whose count fails → 503, never 204", async () => {
    const s = statsNs(() => Promise.reject(new Error("DO down (test)")));
    const res = await quiet(() => h.fetch(post(), { HELP_CONTENT: goodBucket(), HELP_STATS: s.ns }));
    assert.equal(res.status, 503);
    assert.equal(s.calls.length, 1);
  });
});
