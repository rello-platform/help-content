/**
 * R-96: the real build, read through the loader. The denominator is every picture address `buildApp` itself emits for
 * every app, found by what the string looks like (not by field name), so an asset field the build starts emitting
 * and the loader doesn't resolve fails here.
 *
 * Prints `asset addresses absolute in a loaded bundle: <X> of <Y> (<app>)`.
 */
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";
import { createHelpLoader } from "../src/server.js";
import { buildApp, readGit } from "./build.js";
import { todayUtc } from "./load-content.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const APPS = readdirSync(join(ROOT, "apps")).filter((f) => f.endsWith(".yaml")).map((f) => f.slice(0, -".yaml".length));
const BASE = "https://help-real-build.example.test";

/** A string that names a file: under an `/img/` folder, or ending in a picture, video or caption extension. */
const ASSET = /\/img\/[^/\s]+$|\.(?:webp|png|jpe?g|gif|svg|avif|mp4|webm|vtt)$/i;

function assets(v: unknown): string[] {
  if (typeof v === "string") return ASSET.test(v) && !/\s/.test(v) ? [v] : [];
  if (typeof v !== "object" || v === null) return [];
  return Object.values(v).flatMap(assets);
}

const PICTURE_OR_VIDEO = /\.(?:webp|png|jpe?g|gif|svg|avif|mp4|webm)$/i;

/** Picture and video files a repo folder holds for an app: not the manifest, captions or anything else beside them. */
function assetFiles(app: string, root = ROOT): number {
  return ["images", "videos"].reduce((n, dir) => {
    const at = join(root, dir, app);
    return n + (existsSync(at) ? readdirSync(at).filter((f) => PICTURE_OR_VIDEO.test(f)).length : 0);
  }, 0);
}

describe("the count of picture and video files (HA-1142)", () => {
  it("counts pictures and videos, not the manifest, captions or a note beside them", () => {
    const root = mkdtempSync(join(tmpdir(), "help-content-assets-"));
    try {
      for (const d of ["images/rello", "videos/rello"]) mkdirSync(join(root, d), { recursive: true });
      const put = (f: string) => writeFileSync(join(root, f), "x");
      ["images/rello/manifest.json", "images/rello/.DS_Store", "videos/rello/README.md", "videos/rello/a.vtt"].forEach(put);
      assert.equal(assetFiles("rello", root), 0);
      ["images/rello/a.webp", "videos/rello/a.mp4"].forEach(put);
      assert.equal(assetFiles("rello", root), 2);
      assert.equal(assetFiles("no-such-app", root), 0);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe("the loader over the real build (R-96)", () => {
  it("there is an app to check", () => {
    assert.ok(APPS.length > 0);
    assert.ok(APPS.some((app) => assetFiles(app) > 0), "at least one app must have files on disk, or no address is checked");
  });

  for (const app of APPS) {
    it(`${app}: every asset address the build emits is absolute on the content host once loaded`, async () => {
      const built = buildApp(ROOT, app, { today: todayUtc(), git: readGit(ROOT) });
      const { bundle, bundleJson, pointer, pointerJson } = built;
      assert.ok(bundle && bundleJson && pointer && pointerJson, `${built.summary} ${JSON.stringify(built.issues)}`);
      const published = assets(JSON.parse(bundleJson));
      // From the disk, not from the build: an app with picture or video files must emit addresses, or this checks nothing;
      // an app written before its pictures (R-121) must emit none.
      const files = assetFiles(app);
      if (files > 0) assert.ok(published.length > 0, `${files} files on disk, so the build must emit at least one asset address, or this checks nothing`);
      else assert.deepEqual(published, [], "no picture or video file on disk, so no address may be emitted");
      const fake = (async (url: string | URL | Request) => {
        if (String(url) === `${BASE}/${app}/current.json`) return new Response(pointerJson);
        if (String(url) === `${BASE}${pointer.bundlePath}`) return new Response(bundleJson);
        return new Response("not found", { status: 404 });
      }) as typeof fetch;
      const r = await createHelpLoader({ appSlug: app, baseUrl: BASE, fetch: fake }).get();
      assert.ok(r.status === "ok", JSON.stringify(r));
      const loaded = assets(r.bundle);
      const absolute = loaded.filter((a) => a.startsWith(`${BASE}/`));
      console.log(`asset addresses absolute in a loaded bundle: ${absolute.length} of ${published.length} (${app})`);
      assert.equal(loaded.length, published.length);
      assert.deepEqual(absolute, published.map((p) => `${BASE}${p}`));
    });
  }
});
