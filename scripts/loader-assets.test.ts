/**
 * R-96: the real build, read through the loader. The denominator is every picture address `buildApp` itself emits for
 * every app, found by what the string looks like (not by field name), so an asset field the build starts emitting
 * and the loader doesn't resolve fails here.
 *
 * Prints `asset addresses absolute in a loaded bundle: <X> of <Y> (<app>)`.
 */
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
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

describe("the loader over the real build (R-96)", () => {
  it("there is an app to check", () => {
    assert.ok(APPS.length > 0);
  });

  for (const app of APPS) {
    it(`${app}: every asset address the build emits is absolute on the content host once loaded`, async () => {
      const built = buildApp(ROOT, app, { today: todayUtc(), git: readGit(ROOT) });
      const { bundle, bundleJson, pointer, pointerJson } = built;
      assert.ok(bundle && bundleJson && pointer && pointerJson, `${built.summary} ${JSON.stringify(built.issues)}`);
      const published = assets(JSON.parse(bundleJson));
      assert.ok(published.length > 0, "the build must emit at least one asset address, or this checks nothing");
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
