/**
 * P-4 loader tests (platform spec §4.4, §6 row P-4; R-4 "unknown is never empty").
 * A fake origin stands in for the help Worker; a fake clock drives freshness. Every test uses its own base URL, so
 * each starts with an empty module-level cache (the cache is keyed `baseUrl|appSlug`, as in production).
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { createHelpLoader } from "./server.js";
import type { HelpBundle, HelpLoadResult, HelpPointer } from "./types.js";

const APP = "pathfinder-pro";
const C1 = "1111111111111111111111111111111111111111";
const C2 = "2222222222222222222222222222222222222222";
const FRESH = 60_000;

let seq = 0;
function freshBase(): string {
  seq += 1;
  return `https://help-${seq}.example.test`;
}

function bundleFor(commit: string, over: Record<string, unknown> = {}): HelpBundle {
  return {
    schemaVersion: 1,
    app: APP,
    commit,
    commitTime: "2026-12-10T00:00:00.000Z",
    builtAt: "2026-12-10T00:00:00.000Z",
    names: { app: "PathfinderPro", helpTitle: "PathfinderPro Help", supportName: "Rallyroo Support", supportEmail: "support@example.test" },
    plans: [],
    topics: [],
    articles: [
      {
        slug: `article-${commit.slice(0, 4)}`, title: `Article ${commit.slice(0, 4)}`, type: "how-to", topic: "rates", plans: ["rates"],
        routes: ["/dashboard/rate-widget"], audience: "everyone", lastChecked: "2026-12-09", checkedAt: "f2fc9ff5cb", readMinutes: 1,
        updatedAt: "2026-12-09T00:00:00.000Z", quickAnswer: [], path: [], body: [], video: null, related: [], shortLink: null,
      },
    ],
    glossary: [],
    images: {},
    routes: { "/dashboard/rate-widget": [`article-${commit.slice(0, 4)}`] },
    search: { index: {}, options: { idField: "slug", fields: [], storeFields: [], searchOptions: { prefix: true, fuzzy: 0.2, combineWith: "AND", boost: {} } } },
    ...over,
  } as HelpBundle;
}

const sha256 = (s: string): string => createHash("sha256").update(s, "utf8").digest("hex");

interface Call {
  url: string;
  inm: string | null;
  cache: string | undefined;
  signal: boolean;
}

type Fault = "hang" | "network" | number;

/** The help Worker, faked: `current.json` with a strong ETag `"<commit>"` and 304 on a match; bundles by path. */
class Origin {
  calls: Call[] = [];
  pointer: HelpPointer | null = null;
  bundles = new Map<string, string>();
  /** A fault for the next requests to a URL ending in this suffix. */
  faults = new Map<string, Fault>();

  constructor(readonly base: string) {}

  /** `articleCount` is the pointer's raw value (R-29 checks it); it defaults to 1, bundleFor's article count. */
  publish(commit: string, opts: { body?: string; sha?: string; app?: string; articleCount?: unknown } = {}): void {
    const body = opts.body ?? JSON.stringify(bundleFor(commit));
    const bundlePath = `/${APP}/v/${commit}/bundle.json`;
    this.bundles.set(bundlePath, body);
    this.pointer = {
      schemaVersion: 1, app: opts.app ?? APP, commit, commitTime: "2026-12-10T00:00:00.000Z", builtAt: "2026-12-10T00:00:00.000Z",
      bundlePath, bundleSha256: opts.sha ?? sha256(body), articleCount: ("articleCount" in opts ? opts.articleCount : 1) as number,
    };
    if ("articleCount" in opts && opts.articleCount === undefined) delete (this.pointer as Partial<HelpPointer>).articleCount;
  }

  get currentCalls(): number {
    return this.calls.filter((c) => c.url.endsWith("/current.json")).length;
  }

  fetch = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const url = String(input);
    const headers = new Headers(init?.headers);
    this.calls.push({ url, inm: headers.get("if-none-match"), cache: init?.cache, signal: init?.signal instanceof AbortSignal });
    await Promise.resolve();
    for (const [suffix, fault] of this.faults) {
      if (!url.endsWith(suffix)) continue;
      if (fault === "network") throw new TypeError("fetch failed");
      if (fault === "hang") {
        return new Promise<Response>((_, reject) => {
          init?.signal?.addEventListener("abort", () => reject(init.signal?.reason ?? new Error("aborted")));
        });
      }
      return new Response("upstream error", { status: fault });
    }
    if (url === `${this.base}/${APP}/current.json`) {
      if (!this.pointer) return new Response("not found", { status: 404 });
      const etag = `"${this.pointer.commit}"`;
      if (headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers: { etag } });
      return new Response(JSON.stringify(this.pointer), { status: 200, headers: { etag, "content-type": "application/json" } });
    }
    const path = url.startsWith(this.base) ? url.slice(this.base.length) : "";
    const body = this.bundles.get(path);
    if (body === undefined) return new Response("not found", { status: 404 });
    return new Response(body, { status: 200, headers: { "content-type": "application/json" } });
  };
}

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

/** `wrap` puts a misbehaving network between the loader and the origin. */
function setup(over: { timeoutMs?: number; wrap?: (f: FetchLike) => FetchLike } = {}) {
  const origin = new Origin(freshBase());
  const clock = { t: 1_765_324_800_000 };
  const f: FetchLike = (i, n) => origin.fetch(i, n);
  const loader = createHelpLoader({
    appSlug: APP,
    baseUrl: origin.base,
    fetch: (over.wrap ? over.wrap(f) : f) as typeof fetch,
    now: () => clock.t,
    freshMs: FRESH,
    timeoutMs: over.timeoutMs ?? 3000,
  });
  return { origin, clock, loader };
}

function bundleOf(r: HelpLoadResult): HelpBundle {
  assert.notEqual(r.status, "unavailable", `expected a bundle, got ${JSON.stringify(r)}`);
  if (r.status === "unavailable") throw new Error("unreachable");
  return r.bundle;
}

let errors: ReturnType<typeof mock.method>;
let warns: ReturnType<typeof mock.method>;
beforeEach(() => {
  errors = mock.method(console, "error", () => undefined);
  warns = mock.method(console, "warn", () => undefined);
});
afterEach(() => {
  errors.mock.restore();
  warns.mock.restore();
});
const loaderErrors = (): unknown[][] => errors.mock.calls.map((c) => c.arguments).filter((a) => a[0] === "[help-loader]");

describe("createHelpLoader", () => {
  it("ok: a cold get() reads current.json (no-store, a signal, no If-None-Match), then the bundle it names", async () => {
    const { origin, clock, loader } = setup();
    origin.publish(C1);
    const r = await loader.get();
    assert.equal(r.status, "ok");
    assert.equal(bundleOf(r).commit, C1);
    assert.equal(r.status === "ok" && r.checkedAt, new Date(clock.t).toISOString());
    assert.deepEqual(origin.calls.map((c) => c.url), [`${origin.base}/${APP}/current.json`, `${origin.base}/${APP}/v/${C1}/bundle.json`]);
    assert.equal(origin.calls[0]?.inm, null);
    assert.equal(origin.calls[0]?.cache, "no-store");
    assert.equal(origin.calls[0]?.signal, true);
    assert.equal(loaderErrors().length, 0);
  });

  it("within freshMs: get() returns the cached ok with 0 fetches", async () => {
    const { origin, clock, loader } = setup();
    origin.publish(C1);
    await loader.get();
    const before = origin.calls.length;
    clock.t += FRESH - 1;
    const r = await loader.get();
    assert.equal(r.status, "ok");
    assert.equal(bundleOf(r).commit, C1);
    assert.equal(origin.calls.length - before, 0);
  });

  it("the cache is module-level: a second loader for the same baseUrl|appSlug makes 0 fetches", async () => {
    const { origin, clock, loader } = setup();
    origin.publish(C1);
    await loader.get();
    const before = origin.calls.length;
    const other = createHelpLoader({ appSlug: APP, baseUrl: `${origin.base}/`, fetch: origin.fetch as typeof fetch, now: () => clock.t });
    const r = await other.get();
    assert.equal(r.status, "ok");
    assert.equal(origin.calls.length - before, 0);
  });

  it("304: sends If-None-Match with the cached ETag and returns ok with checkedAt renewed, no bundle fetch", async () => {
    const { origin, clock, loader } = setup();
    origin.publish(C1);
    await loader.get();
    clock.t += FRESH;
    const before = origin.calls.length;
    const r = await loader.get();
    assert.equal(r.status, "ok");
    assert.equal(bundleOf(r).commit, C1);
    assert.equal(r.status === "ok" && r.checkedAt, new Date(clock.t).toISOString());
    const calls = origin.calls.slice(before);
    assert.equal(calls.length, 1);
    assert.equal(calls[0]?.inm, `"${C1}"`);
  });

  it("200 with the same commit (a Worker that ignores If-None-Match): ok, no bundle fetch", async () => {
    const { origin, clock, loader } = setup({ wrap: (f) => (i, n) => f(i, { ...n, headers: {} }) });
    origin.publish(C1);
    await loader.get();
    clock.t += FRESH;
    const before = origin.calls.length;
    const r = await loader.get();
    assert.equal(r.status, "ok");
    assert.equal(bundleOf(r).commit, C1);
    assert.deepEqual(origin.calls.slice(before).map((c) => c.url), [`${origin.base}/${APP}/current.json`]);
  });

  it("a new commit: fetches the new bundle, checks it, swaps the cache, and the next check sends the new ETag", async () => {
    const { origin, clock, loader } = setup();
    origin.publish(C1);
    await loader.get();
    origin.publish(C2);
    clock.t += FRESH;
    const r = await loader.get();
    assert.equal(r.status, "ok");
    assert.equal(bundleOf(r).commit, C2);
    assert.equal(bundleOf(r).articles[0]?.slug, "article-2222");
    clock.t += FRESH;
    const before = origin.calls.length;
    const again = await loader.get();
    assert.equal(bundleOf(again).commit, C2);
    assert.equal(origin.calls[before]?.inm, `"${C2}"`);
  });

  it("a failed swap keeps the old ETag: a pointer whose bundle can't be read is retried, never 304'd into ok", async () => {
    const { origin, clock, loader } = setup();
    origin.publish(C1);
    await loader.get();
    origin.publish(C2);
    origin.faults.set(`/v/${C2}/bundle.json`, 500);
    clock.t += FRESH;
    const r = await loader.get();
    assert.equal(r.status, "stale");
    assert.equal(bundleOf(r).commit, C1);
    origin.faults.clear();
    clock.t += FRESH;
    const before = origin.calls.length;
    const healed = await loader.get();
    assert.equal(origin.calls[before]?.inm, `"${C1}"`, "the If-None-Match must still name the commit the cache holds");
    assert.equal(healed.status, "ok");
    assert.equal(bundleOf(healed).commit, C2);
  });

  it("timeout → stale: the last good bundle, failure timeout", async () => {
    const { origin, clock, loader } = setup({ timeoutMs: 30 });
    origin.publish(C1);
    await loader.get();
    origin.faults.set("/current.json", "hang");
    clock.t += FRESH;
    const started = Date.now();
    const r = await loader.get();
    assert.ok(Date.now() - started < 2000, "the timeout must end the wait");
    assert.equal(r.status, "stale");
    assert.equal(bundleOf(r).commit, C1);
    assert.deepEqual(r.status === "stale" && r.failure, { kind: "timeout" });
  });

  it("a fetch that ignores the signal still times out → stale", async () => {
    let deaf = false;
    const { origin, clock, loader } = setup({ timeoutMs: 30, wrap: (f) => (i, n) => (deaf ? new Promise<Response>(() => undefined) : f(i, n)) });
    origin.publish(C1);
    await loader.get();
    deaf = true;
    clock.t += FRESH;
    const r = await loader.get();
    assert.equal(r.status, "stale");
    assert.deepEqual(r.status === "stale" && r.failure, { kind: "timeout" });
  });

  it("500 → stale with failure http 500", async () => {
    const { origin, clock, loader } = setup();
    origin.publish(C1);
    await loader.get();
    origin.faults.set("/current.json", 500);
    clock.t += FRESH;
    const r = await loader.get();
    assert.equal(r.status, "stale");
    assert.equal(bundleOf(r).commit, C1);
    assert.deepEqual(r.status === "stale" && r.failure, { kind: "http", status: 500 });
  });

  it("sha256 mismatch → stale, the cache keeps the old bundle", async () => {
    const { origin, clock, loader } = setup();
    origin.publish(C1);
    await loader.get();
    origin.publish(C2, { sha: sha256("something else") });
    clock.t += FRESH;
    const r = await loader.get();
    assert.equal(r.status, "stale");
    assert.equal(bundleOf(r).commit, C1);
    assert.equal(r.status === "stale" && r.failure.kind, "invalid");
    assert.match(r.status === "stale" && r.failure.kind === "invalid" ? r.failure.detail : "", /sha256/);
  });

  it("a bundle for the wrong app (sha matching) → stale", async () => {
    const { origin, clock, loader } = setup();
    origin.publish(C1);
    await loader.get();
    origin.publish(C2, { body: JSON.stringify(bundleFor(C2, { app: "home-ready" })) });
    clock.t += FRESH;
    const r = await loader.get();
    assert.equal(r.status, "stale");
    assert.equal(bundleOf(r).commit, C1);
    assert.match(r.status === "stale" && r.failure.kind === "invalid" ? r.failure.detail : "", /app/);
  });

  it("an unknown schemaVersion (sha matching) → stale", async () => {
    const { origin, clock, loader } = setup();
    origin.publish(C1);
    await loader.get();
    origin.publish(C2, { body: JSON.stringify(bundleFor(C2, { schemaVersion: 2 })) });
    clock.t += FRESH;
    const r = await loader.get();
    assert.equal(r.status, "stale");
    assert.equal(bundleOf(r).commit, C1);
    assert.match(r.status === "stale" && r.failure.kind === "invalid" ? r.failure.detail : "", /schemaVersion/);
  });

  it("a pointer for another app → stale, its bundle never fetched", async () => {
    const { origin, clock, loader } = setup();
    origin.publish(C1);
    await loader.get();
    origin.publish(C2, { app: "home-ready" });
    clock.t += FRESH;
    const before = origin.calls.length;
    const r = await loader.get();
    assert.equal(r.status, "stale");
    assert.equal(origin.calls.length - before, 1);
  });

  it("bad JSON in current.json → stale, invalid", async () => {
    let broken = false;
    const { origin, clock, loader } = setup({ wrap: (f) => (i, n) => (broken && i.endsWith("/current.json") ? Promise.resolve(new Response("{not json", { status: 200 })) : f(i, n)) });
    origin.publish(C1);
    await loader.get();
    broken = true;
    clock.t += FRESH;
    const r = await loader.get();
    assert.equal(r.status, "stale");
    assert.equal(r.status === "stale" && r.failure.kind, "invalid");
  });

  it("no cache + failure → unavailable (never ok, never an empty bundle)", async () => {
    const { origin, loader } = setup();
    origin.publish(C1);
    origin.faults.set("/current.json", "network");
    const r = await loader.get();
    assert.deepEqual(r, { status: "unavailable", failure: { kind: "network" } });
  });

  it("no cache + the bundle unreadable → unavailable", async () => {
    const { origin, loader } = setup();
    origin.publish(C1);
    origin.faults.set("/bundle.json", 503);
    const r = await loader.get();
    assert.deepEqual(r, { status: "unavailable", failure: { kind: "http", status: 503 } });
  });

  it("single-flight: 2 concurrent get() calls share 1 fetch of current.json and 1 of the bundle", async () => {
    const { origin, loader } = setup();
    origin.publish(C1);
    const [a, b] = await Promise.all([loader.get(), loader.get()]);
    assert.equal(a.status, "ok");
    assert.equal(b.status, "ok");
    assert.equal(origin.currentCalls, 1);
    assert.equal(origin.calls.length, 2);
  });

  it("a failed check is reused within freshMs too: no fetch per call while the origin is down", async () => {
    const { origin, clock, loader } = setup();
    origin.publish(C1);
    await loader.get();
    origin.faults.set("/current.json", 500);
    clock.t += FRESH;
    await loader.get();
    const before = origin.calls.length;
    clock.t += 1000;
    const r = await loader.get();
    assert.equal(r.status, "stale");
    assert.equal(origin.calls.length - before, 0);
  });

  it("the error is logged once across 3 failing calls (one console.error per state change, never per call)", async () => {
    const { origin, clock, loader } = setup();
    origin.faults.set("/current.json", 500);
    for (let i = 0; i < 3; i += 1) {
      const r = await loader.get();
      assert.equal(r.status, "unavailable");
      clock.t += FRESH;
    }
    assert.equal(origin.currentCalls, 3, "each call must really have tried");
    assert.deepEqual(loaderErrors(), [["[help-loader]", APP, { kind: "http", status: 500 }, "unavailable"]]);
  });

  it("a new state logs again: ok → stale logs once, stale → ok is quiet on console.error, then stale again logs once more", async () => {
    const { origin, clock, loader } = setup();
    origin.publish(C1);
    await loader.get();
    origin.faults.set("/current.json", "network");
    clock.t += FRESH;
    await loader.get();
    clock.t += FRESH;
    await loader.get();
    assert.equal(loaderErrors().length, 1);
    origin.faults.clear();
    clock.t += FRESH;
    assert.equal((await loader.get()).status, "ok");
    assert.equal(loaderErrors().length, 1);
    origin.faults.set("/current.json", "network");
    clock.t += FRESH;
    await loader.get();
    assert.equal(loaderErrors().length, 2);
  });

  it("an unknown appSlug throws at creation", () => {
    assert.throws(() => createHelpLoader({ appSlug: "pathfinderpro", baseUrl: "https://h.example.test" }), /appSlug/);
    assert.throws(() => createHelpLoader({ appSlug: "", baseUrl: "https://h.example.test" }), /appSlug/);
  });

  it("baseUrl: https or http://localhost only, trailing slash stripped; a bad one is unavailable (invalid) with no fetch", async () => {
    for (const bad of ["", "http://example.test", "ftp://example.test", "not a url", "https://user:pw@example.test", "https://example.test/?q=1"]) {
      const calls: string[] = [];
      const l = createHelpLoader({ appSlug: APP, baseUrl: bad, fetch: (async (u: string) => { calls.push(u); return new Response("{}"); }) as typeof fetch });
      const r = await l.get();
      assert.equal(r.status, "unavailable", bad);
      assert.equal(r.status === "unavailable" && r.failure.kind, "invalid", bad);
      assert.equal(calls.length, 0, bad);
    }
    for (const [given, want] of [
      ["http://localhost:4400/", "http://localhost:4400"],
      ["https://help-content.example.test//", "https://help-content.example.test"],
      ["https://cdn.example.test/help/", "https://cdn.example.test/help"],
    ] as const) {
      const calls: string[] = [];
      const l = createHelpLoader({ appSlug: APP, baseUrl: given, fetch: (async (u: string) => { calls.push(u); return new Response("x", { status: 404 }); }) as typeof fetch });
      await l.get();
      assert.equal(calls[0], `${want}/${APP}/current.json`, given);
    }
  });

  it("get() never rejects: a fetch that throws a non-Error is a network failure", async () => {
    const l = createHelpLoader({ appSlug: APP, baseUrl: freshBase(), fetch: (async () => { throw "boom"; }) as unknown as typeof fetch });
    assert.deepEqual(await l.get(), { status: "unavailable", failure: { kind: "network" } });
  });

  // ─── HA-82 / HA-83 (R-29): a correctly hashed bundle that isn't usable is invalid, never ok ─────────────────────
  // Each body below is published under its own correct sha256, so only the usability check can refuse it. Cold →
  // unavailable; warm → stale with the last good bundle kept. A zero-article bundle under articleCount 0 stays ok (R-23).

  // `pointerOnly`: current.json itself is refused, so the bundle is never fetched.
  const unusable: { name: string; body: (c: string) => Record<string, unknown>; articleCount?: unknown; pointerOnly?: true }[] = [
    { name: "articles [] under articleCount 1", body: (c) => ({ ...bundleFor(c), articles: [] }) },
    { name: "articles [null]", body: (c) => ({ ...bundleFor(c), articles: [null] }) },
    { name: "articles [{}]", body: (c) => ({ ...bundleFor(c), articles: [{}] }) },
    { name: "an article missing body", body: (c) => ({ ...bundleFor(c), articles: bundleFor(c).articles.map(({ body: _b, ...rest }) => rest) }) },
    { name: "an article whose slug is not a string", body: (c) => ({ ...bundleFor(c), articles: bundleFor(c).articles.map((a) => ({ ...a, slug: 7 })) }) },
    { name: "an article missing title", body: (c) => ({ ...bundleFor(c), articles: bundleFor(c).articles.map(({ title: _t, ...rest }) => rest) }) },
    { name: "routes with a non-array value", body: (c) => ({ ...bundleFor(c), routes: { "/dashboard/rate-widget": "article-2222" } }) },
    { name: "search with no index", body: (c) => ({ ...bundleFor(c), search: { options: bundleFor(c).search.options } }) },
    { name: "a pointer articleCount of 2 over a 1-article bundle", body: (c) => ({ ...bundleFor(c) }), articleCount: 2 },
    { name: "a pointer articleCount of -1", body: (c) => ({ ...bundleFor(c), articles: [] }), articleCount: -1, pointerOnly: true },
    { name: "a pointer articleCount of 1.5", body: (c) => ({ ...bundleFor(c) }), articleCount: 1.5, pointerOnly: true },
    { name: 'a pointer articleCount of "1"', body: (c) => ({ ...bundleFor(c) }), articleCount: "1", pointerOnly: true },
    { name: "a pointer with no articleCount", body: (c) => ({ ...bundleFor(c) }), articleCount: undefined, pointerOnly: true },
    // HA-83: correctly hashed, but the bundle names another commit than the pointer.
    { name: "a bundle naming another commit than the pointer", body: () => ({ ...bundleFor(C1) }) },
  ];

  for (const u of unusable) {
    const opts = (c: string) => ({ body: JSON.stringify(u.body(c)), ...("articleCount" in u ? { articleCount: u.articleCount } : {}) });

    it(`usable-bundle check, cold: ${u.name} → unavailable (invalid)`, async () => {
      const { origin, loader } = setup();
      origin.publish(C2, opts(C2));
      const r = await loader.get();
      assert.equal(r.status, "unavailable");
      assert.equal(r.status === "unavailable" && r.failure.kind, "invalid");
      assert.equal(origin.calls.length, u.pointerOnly ? 1 : 2, u.pointerOnly ? "a bad current.json must stop before the bundle" : "the bundle is fetched");
    });

    it(`usable-bundle check, warm: ${u.name} → stale, the last good bundle kept`, async () => {
      const { origin, clock, loader } = setup();
      origin.publish(C1);
      assert.equal((await loader.get()).status, "ok");
      origin.publish(C2, opts(C2));
      clock.t += FRESH;
      const r = await loader.get();
      assert.equal(r.status, "stale");
      assert.equal(bundleOf(r).commit, C1);
      assert.equal(bundleOf(r).articles.length, 1);
      assert.equal(r.status === "stale" && r.failure.kind, "invalid");
    });
  }

  it("R-23 control, cold: a 0-article bundle under articleCount 0 → ok", async () => {
    const { origin, loader } = setup();
    origin.publish(C2, { body: JSON.stringify(bundleFor(C2, { articles: [], routes: {} })), articleCount: 0 });
    const r = await loader.get();
    assert.equal(r.status, "ok");
    assert.equal(bundleOf(r).articles.length, 0);
  });

  it("R-23 control, warm: a 0-article bundle under articleCount 0 replaces the last one → ok", async () => {
    const { origin, clock, loader } = setup();
    origin.publish(C1);
    await loader.get();
    origin.publish(C2, { body: JSON.stringify(bundleFor(C2, { articles: [], routes: {} })), articleCount: 0 });
    clock.t += FRESH;
    const r = await loader.get();
    assert.equal(r.status, "ok");
    assert.equal(bundleOf(r).commit, C2);
    assert.equal(bundleOf(r).articles.length, 0);
  });

  it("throws on import in a browser (typeof window !== 'undefined')", async () => {
    const g = globalThis as { window?: unknown };
    g.window = {};
    try {
      await assert.rejects(import(`./server.js?browser=${Date.now()}`), /server/);
    } finally {
      delete g.window;
    }
  });
});

// ─── R-96: every asset address in a loaded bundle is absolute, on the content host ──────────────────────────────
// The bundle names its pictures as paths on the content host; an app's page would ask its own host for them.
// Asset addresses: images[*].desktop.src / .phone.src and a ready video's src / captions / poster. Routes, goTo paths
// and link hrefs are the APP's own pages and must not move.

const ASSET_KEYS: ReadonlySet<string> = new Set(["src", "poster", "captions"]);

/** Every string under a `src`, `poster` or `captions` key, anywhere in the value. */
function assetAddresses(v: unknown, path = ""): { path: string; value: unknown }[] {
  if (Array.isArray(v)) return v.flatMap((x, i) => assetAddresses(x, `${path}[${i}]`));
  if (typeof v !== "object" || v === null) return [];
  return Object.entries(v).flatMap(([k, x]) => (ASSET_KEYS.has(k) ? [{ path: `${path}.${k}`, value: x }] : assetAddresses(x, `${path}.${k}`)));
}

/** A bundle with each asset kind; `at` turns a content-host path into the address written in the bundle. */
function assetBundle(commit: string, at: (path: string) => string): HelpBundle {
  const picture = (file: string) => ({ src: at(`/${APP}/img/${file}.webp`), w: 100, h: 50 });
  const [article] = bundleFor(commit).articles;
  assert.ok(article);
  return bundleFor(commit, {
    images: {
      "pfp.a.one": { id: "pfp.a.one", alt: "a", desktop: picture("aaaaaaaa"), phone: picture("bbbbbbbb"), markers: [], standIn: false, shotAt: null },
      "pfp.a.two": { id: "pfp.a.two", alt: "b", desktop: picture("cccccccc"), markers: [], standIn: false, shotAt: null },
      "pfp.a.none": { id: "pfp.a.none", alt: null, desktop: null, markers: [], standIn: true, shotAt: null },
    },
    articles: [
      {
        ...article,
        body: [
          { t: "p", c: [{ t: "link", href: "/dashboard/rates", external: false, c: [{ t: "text", v: "Rates" }] }] },
          { t: "steps", items: [{ title: "Open", body: [{ t: "figure", imageId: "pfp.a.one" }], shotId: "pfp.a.one", goTo: { path: "/dashboard/rate-widget", guide: "g" } }] },
        ],
        video: {
          status: "ready", src: at(`/${APP}/video/intro.mp4`), captions: at(`/${APP}/video/intro.vtt`), poster: at(`/${APP}/img/dddddddd.webp`),
          transcript: [{ t: "figure", imageId: "pfp.a.two" }],
          phone: { src: at(`/${APP}/video/intro-phone.mp4`), poster: at(`/${APP}/img/eeeeeeee.webp`), width: 1080, height: 1350 },
        },
      },
    ],
  });
}

/** pictures: one desktop+phone, one desktop only; video: src, captions, poster; its film for a phone (R-208): src, poster. */
const ASSET_COUNT = 8;

describe("createHelpLoader: asset addresses (R-96)", () => {
  let port = 4500;
  const bases: [string, () => string][] = [
    ["a host-root https base", () => freshBase()],
    ["a base with a trailing slash", () => `${freshBase()}/`],
    ["a base with a path", () => `${freshBase()}/help`],
    ["an http://localhost base", () => `http://localhost:${(port += 1)}`],
  ];

  async function load(given: string, body: HelpBundle): Promise<{ loaded: HelpBundle; origin: Origin; clock: { t: number }; get: () => Promise<HelpLoadResult> }> {
    const origin = new Origin(given.replace(/\/+$/, ""));
    const clock = { t: 1_765_324_800_000 };
    origin.publish(C1, { body: JSON.stringify(body) });
    const loader = createHelpLoader({ appSlug: APP, baseUrl: given, fetch: origin.fetch as typeof fetch, now: () => clock.t, freshMs: FRESH });
    return { loaded: bundleOf(await loader.get()), origin, clock, get: () => loader.get() };
  }

  for (const [name, make] of bases) {
    it(`${name}: every asset address is the base + the bundle's path, and nothing else changes`, async () => {
      const given = make();
      const base = given.replace(/\/+$/, "");
      const published = assetBundle(C1, (p) => p);
      const { loaded } = await load(given, published);
      const found = assetAddresses(loaded);
      assert.equal(found.length, ASSET_COUNT, JSON.stringify(found));
      const onHost = found.filter((a) => typeof a.value === "string" && a.value.startsWith(`${new URL(base).origin}/`));
      assert.equal(onHost.length, found.length, `asset addresses on the content host: ${onHost.length} of ${found.length}: ${JSON.stringify(found)}`);
      assert.deepEqual(loaded, JSON.parse(JSON.stringify(assetBundle(C1, (p) => `${base}${p}`))));
    });
  }

  it("a 304 and the cached copy keep one prefix, never two; a new commit's addresses are absolute too", async () => {
    const base = freshBase();
    const { origin, clock, get } = await load(base, assetBundle(C1, (p) => p));
    clock.t += FRESH;
    assert.equal(bundleOf(await get()).images["pfp.a.one"]?.desktop?.src, `${base}/${APP}/img/aaaaaaaa.webp`);
    origin.publish(C2, { body: JSON.stringify(assetBundle(C2, (p) => p)) });
    clock.t += FRESH;
    const next = bundleOf(await get());
    assert.equal(next.commit, C2);
    assert.equal(next.images["pfp.a.one"]?.phone?.src, `${base}/${APP}/img/bbbbbbbb.webp`);
  });

  it("an address that is not a path on the content host is left as it is", async () => {
    const base = freshBase();
    for (const other of [
      `${base}/${APP}/img/aaaaaaaa.webp`, "https://video.example.test/v.mp4", "//other.example.test/x.webp", "/\\other.example.test/x.webp",
      "img/relative.webp", "data:image/gif;base64,R0lGOD", "",
    ]) {
      const published = assetBundle(C1, () => other);
      const { loaded } = await load(`${base}/${encodeURIComponent(other) || "empty"}`, published);
      assert.deepEqual(loaded, JSON.parse(JSON.stringify(published)), other);
    }
  });

  it("a bundle with no images, odd image entries or an odd video loads as before", async () => {
    const [article] = bundleFor(C1).articles;
    assert.ok(article);
    for (const over of [
      { images: undefined },
      { images: null },
      { images: [] },
      { images: { a: null, b: "x", c: { desktop: null, phone: 7 }, d: { desktop: { src: 42 } }, e: { desktop: {} } } },
      { articles: [{ ...article, video: { status: "coming-soon" } }] },
      { articles: [{ ...article, video: "no" }] },
      { articles: [{ ...article, video: { status: "ready", phone: "no" } }] },
      { articles: [{ ...article, video: undefined }] },
    ] as Record<string, unknown>[]) {
      const published = bundleFor(C1, over);
      const { loaded } = await load(freshBase(), published);
      assert.deepEqual(loaded, JSON.parse(JSON.stringify(published)), JSON.stringify(over));
    }
  });
});
