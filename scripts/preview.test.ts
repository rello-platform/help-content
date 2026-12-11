/**
 * P-8: the preview's smoke test (platform spec §4.2 "Preview before publish", §6 UNITS P-8).
 *
 * Boots `npm run preview`'s server for pathfinder-pro on a free loopback port and reads it over HTTP the way a writer's
 * browser would: the home, EVERY article in the bundle and the bubble's Help tab for /dashboard/rates each answer 200
 * with their own heading, rendered on the server by the published rello-ui components. The denominator is this test's
 * own build of the app (buildApp), not anything the preview reports about itself.
 *
 * Prints `articles previewable: <n> of <N> in the bundle` (the P-8 reach line).
 */
import assert from "node:assert/strict";
import { request } from "node:http";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, describe, it } from "node:test";
import { articlesForPath } from "../src/routes.js";
import type { HelpBundle } from "../src/types.js";
import { buildApp, readGit } from "./build.js";
import { todayUtc } from "./load-content.js";
import { PREVIEW_HOSTS, startPreview, type Preview } from "./preview-core.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const APP = "pathfinder-pro";
const TAB_ROUTE = "/dashboard/rates";

/** React escapes these five in text; the titles may hold any of them. */
function decode(s: string): string {
  return s
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

/** The visible text of every `<hN>` in the page, tags stripped, in document order. */
function headings(html: string, level: number): string[] {
  const out: string[] = [];
  const re = new RegExp(`<h${level}\\b[^>]*>([\\s\\S]*?)</h${level}>`, "g");
  for (const m of html.matchAll(re)) out.push(decode((m[1] ?? "").replace(/<[^>]*>/g, "")).trim());
  return out;
}

async function get(base: string, path: string): Promise<{ status: number; type: string; csp: string; body: string }> {
  const res = await fetch(new URL(path, base), { redirect: "manual" });
  return {
    status: res.status,
    type: res.headers.get("content-type") ?? "",
    csp: res.headers.get("content-security-policy") ?? "",
    body: await res.text(),
  };
}

/** A GET with a chosen Host header (fetch can't set one). */
function getWithHost(port: number, host: string, path: string): Promise<number> {
  return new Promise((ok, fail) => {
    const req = request({ host: "127.0.0.1", port, path, headers: { host } }, (res) => {
      res.resume();
      res.on("end", () => ok(res.statusCode ?? 0));
    });
    req.on("error", fail);
    req.end();
  });
}

describe("npm run preview (P-8)", () => {
  let preview: Preview;
  let bundle: HelpBundle;

  before(async () => {
    const built = buildApp(ROOT, APP, { today: todayUtc(), git: readGit(ROOT) });
    assert.equal(built.issues.length, 0, `${APP} must build with 0 refusals: ${built.summary}`);
    assert.ok(built.bundle);
    bundle = built.bundle;
    preview = await startPreview({ root: ROOT, app: APP, host: "127.0.0.1", port: 0, log: () => {} });
  });

  after(async () => {
    await preview?.close();
  });

  it("listens on loopback only, on the port it was given (0 = a free one)", () => {
    const url = new URL(preview.url);
    assert.equal(url.hostname, "127.0.0.1");
    assert.ok(Number(url.port) > 0);
    assert.match(preview.summary, /^BUILD pathfinder-pro: \d+ articles, \d+ terms, \d+ shots \(\d+ stand-in\), videos ready \d+ of \d+ slots, grade max \d+\.\d, 0 refusals$/);
  });

  it("GET / is the Help Center home with its h1, from the published rello-ui HelpCenterHome", async () => {
    const r = await get(preview.url, "/");
    assert.equal(r.status, 200);
    assert.match(r.type, /^text\/html/);
    assert.deepEqual(headings(r.body, 1), ["Help Center"]);
    // M1's subtitle names the app from the bundle's names.
    assert.ok(r.body.includes(`Step-by-step guides and quick answers for ${bundle.names.app}.`), "M1 subtitle with the app name");
    // Every topic card is on the home.
    for (const t of bundle.topics) assert.ok(r.body.includes(t.title.replace(/&/g, "&amp;")), `topic "${t.title}" on the home`);
  });

  it("GET /<slug> answers 200 with the article's own title as its h1, for every article in the bundle", async () => {
    let ok = 0;
    const misses: string[] = [];
    for (const a of bundle.articles) {
      const r = await get(preview.url, `/${a.slug}`);
      const h1 = headings(r.body, 1);
      if (r.status === 200 && h1.length === 1 && h1[0] === a.title) ok++;
      else misses.push(`${a.slug}: ${r.status} h1=${JSON.stringify(h1)}`);
    }
    console.log(`articles previewable: ${ok} of ${bundle.articles.length} in the bundle`);
    assert.deepEqual(misses, []);
    assert.equal(ok, bundle.articles.length);
    assert.ok(bundle.articles.length > 0);
  });

  it(`GET /tab?path=${TAB_ROUTE} is the Help tab at 380 px listing articlesForPath for that route`, async () => {
    const r = await get(preview.url, `/tab?path=${encodeURIComponent(TAB_ROUTE)}`);
    assert.equal(r.status, 200);
    assert.deepEqual(headings(r.body, 3), ["Help for this page"]);
    const expected = articlesForPath(bundle, TAB_ROUTE).map((a) => a.slug);
    assert.ok(expected.length > 0, `${TAB_ROUTE} has articles in the bundle`);
    const listed = [...r.body.matchAll(/data-help-tab-slug="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(listed, expected);
    assert.match(r.body, /data-preview-frame="tab"[^>]*style="[^"]*width:380px/);
  });

  it("GET /tab for a route with no articles shows the search and Browse, never an error", async () => {
    const r = await get(preview.url, `/tab?path=${encodeURIComponent("/no/such/screen")}`);
    assert.equal(r.status, 200);
    assert.deepEqual(headings(r.body, 3), []);
    assert.ok(r.body.includes("Browse the Help Center"));
  });

  it("GET /phone/<slug> frames the article at 390 px", async () => {
    const a = bundle.articles[0];
    assert.ok(a);
    const r = await get(preview.url, `/phone/${a.slug}`);
    assert.equal(r.status, 200);
    assert.match(r.body, new RegExp(`<iframe[^>]*src="/${a.slug}\\?embed=1"[^>]*width="390"`));
    const inner = await get(preview.url, `/${a.slug}?embed=1`);
    assert.equal(inner.status, 200);
    assert.deepEqual(headings(inner.body, 1), [a.title]);
    assert.ok(!inner.body.includes('aria-label="Preview"'), "the framed article has no preview bar");
  });

  it("an unknown slug is a 404 page, not a crash", async () => {
    const r = await get(preview.url, "/no-such-article");
    assert.equal(r.status, 404);
    assert.equal(headings(r.body, 1).length, 1);
  });

  it("pages may load only from this server (CSP), and the client script is served", async () => {
    const r = await get(preview.url, "/");
    assert.match(r.csp, /default-src 'self'/);
    assert.match(r.csp, /connect-src 'self'/);
    assert.ok(!/https?:\/\/(?!127\.0\.0\.1|localhost)/.test(r.body.replace(/<script type="application\/json"[\s\S]*?<\/script>/g, "")), "no off-host URL in the page");
    const js = await get(preview.url, "/__preview/client.js");
    assert.equal(js.status, 200);
    assert.match(js.type, /javascript/);
  });

  it("refuses a request whose Host is not loopback (a page elsewhere can't read the preview)", async () => {
    const port = Number(new URL(preview.url).port);
    assert.equal(await getWithHost(port, "evil.example", "/"), 421);
    assert.equal(await getWithHost(port, `evil.example:${port}`, "/"), 421);
    assert.equal(await getWithHost(port, `127.0.0.1:${port}`, "/"), 200);
    assert.equal(await getWithHost(port, `localhost:${port}`, "/"), 200);
  });
});

describe("startPreview refuses a non-loopback bind", () => {
  for (const host of ["0.0.0.0", "::", "192.168.1.20", "example.com"]) {
    it(`refuses --host ${host}`, async () => {
      let started: Preview | null = null;
      try {
        started = await startPreview({ root: ROOT, app: APP, host, port: 0, log: () => {} });
      } catch (err) {
        assert.match(err instanceof Error ? err.message : String(err), /is not a loopback name/);
        return;
      }
      // The guard let it through: close what it opened before failing, so the run ends instead of hanging.
      await started.close();
      assert.fail(`startPreview listened on ${host}`);
    });
  }
  it("knows the loopback names", () => {
    assert.deepEqual([...PREVIEW_HOSTS].sort(), ["127.0.0.1", "::1", "localhost"]);
  });
});
