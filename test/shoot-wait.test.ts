/**
 * R-49 (KA 4, from the first real PathfinderPro shoot, a1-89): the runner waits for the page before it captures, and
 * brings a marker target below the fold into view.
 *
 * On the Neon branch run, 4 of 7 pictures caught a "Loading…" state and 2 shots failed "matches 0 elements" on hooks
 * that were there once the page had loaded; 4 more failed "outside the picture" on targets below the fold. So:
 *   - before capture the runner waits until the page's own requests settle and nothing is aria-busy or shows a
 *     "Loading…" status; past the limit the shot fails as "never settled" (a loading state is never captured);
 *   - a marker target below the fold is scrolled into view; a target taller than the view fails by name.
 *
 * Fixture pages: test/fixture-app/server.ts WAIT_PAGES. Needs Chromium (npm run test:shoot), like shoot.test.ts.
 */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, afterEach, beforeEach, describe, test } from "node:test";
import { chromium } from "playwright";
import { runShoot, SHOT_SCALE, type ShootOptions, type ShootRun } from "../scripts/shoot-core.js";
import type { HelpShot, HelpShotList } from "../src/types.js";
import { FIXTURE_PERSONA, startFixture, type Fixture } from "./fixture-app/server.js";

const APP = "fixture";
const SHOT = "fixture.wait.page";

let fixture: Fixture;
let root: string;
const roots: string[] = [];

function shot(path: string, kind: "circle" | "box" = "box", over: Partial<HelpShot> = {}): HelpShot {
  return {
    id: SHOT,
    persona: "officer",
    path,
    steps: [],
    alt: "A fixture page for the runner's wait.",
    markers: [{ n: 1, kind, target: "[data-help='late-target']" }],
    mask: [],
    widths: ["desktop"],
    ...over,
  };
}

function list(s: HelpShot): HelpShotList {
  return {
    app: APP,
    baseUrl: "http://127.0.0.1",
    port: fixture.port,
    modeProbePath: "/api/dev/help-shoot-mode",
    signInPath: null,
    widths: { desktop: { width: 480, height: 300 }, phone: { width: 390, height: 300 } },
    personas: { officer: FIXTURE_PERSONA },
    shots: [s],
  };
}

async function shoot(s: HelpShot, over: Partial<ShootOptions> = {}): Promise<ShootRun & { lines: string[] }> {
  const lines: string[] = [];
  const run = await runShoot({ root, list: list(s), now: () => new Date("2026-12-10T06:00:00Z"), log: (l) => lines.push(l), ...over });
  return { ...run, lines };
}

type Marker = { x: number; y: number; w?: number; h?: number };
/** The one marker the manifest holds for SHOT (fails the test when there is none). */
function onlyMarker(): Marker {
  const m = (JSON.parse(readFileSync(join(root, "images", APP, "manifest.json"), "utf8")) as { shots: Record<string, { markers: Marker[] } | undefined> }).shots[SHOT]?.markers[0];
  assert.ok(m, "the manifest has a marker for the shot");
  return m;
}
/** The one failure's reason (fails the test unless exactly one shot failed). */
function onlyFailure(run: ShootRun): string {
  assert.equal(run.failed.length, 1);
  const f = run.failed[0];
  assert.ok(f);
  return f.reason;
}

beforeEach(async () => {
  fixture = await startFixture();
  root = mkdtempSync(join(tmpdir(), "help-shoot-wait-"));
  roots.push(root);
  mkdirSync(join(root, "images", APP), { recursive: true });
  writeFileSync(join(root, "images", APP, "README.md"), "# images/\n");
});
afterEach(async () => {
  await fixture.close();
});
/** The written picture of SHOT at a width, and its size from the manifest. */
function picture(width: "desktop" | "phone"): { file: string; w: number; h: number } {
  const entry = (JSON.parse(readFileSync(join(root, "images", APP, "manifest.json"), "utf8")) as { shots: Record<string, Record<string, unknown> | undefined> }).shots[SHOT];
  const v = entry?.[width] as { file: string; w: number; h: number } | undefined;
  assert.ok(v, `the manifest has a ${width} picture`);
  return v;
}

/** The share of a horizontal band of a WebP (fractions of its height) that is the fixture's blue (#1d4ed8). */
async function blueShare(file: string, top: number, bottom: number): Promise<number> {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const b64 = readFileSync(join(root, "images", APP, file)).toString("base64");
    return await page.evaluate(
      async ([data, t, b]) => {
        const bmp = await createImageBitmap(await (await fetch(`data:image/webp;base64,${data}`)).blob());
        const c = new OffscreenCanvas(bmp.width, bmp.height);
        const g = c.getContext("2d");
        if (!g) throw new Error("no 2d context");
        g.drawImage(bmp, 0, 0);
        const y0 = Math.floor(bmp.height * t);
        const px = g.getImageData(0, y0, bmp.width, Math.max(1, Math.floor(bmp.height * b) - y0)).data;
        let blue = 0;
        for (let i = 0; i + 2 < px.length; i += 4) {
          const [r, gr, bl] = [px[i] ?? 0, px[i + 1] ?? 0, px[i + 2] ?? 0];
          if (Math.abs(r - 0x1d) < 24 && Math.abs(gr - 0x4e) < 24 && Math.abs(bl - 0xd8) < 24) blue++;
        }
        return blue / (px.length / 4);
      },
      [b64, top, bottom] as const,
    );
  } finally {
    await browser.close();
  }
}

after(() => {
  for (const r of roots) rmSync(r, { recursive: true, force: true });
});

describe("the runner waits for the page (R-49)", () => {
  test("a page that loads late is shot after it loads: the target that only exists then is found and marked", async () => {
    const run = await shoot(shot("/late", "circle"));
    assert.deepEqual(run.failed, []);
    assert.deepEqual(run.shot, [SHOT]);
    const m = onlyMarker();
    assert.ok(m.x > 0 && m.x < 1 && m.y > 0 && m.y < 1, `marker inside the picture: ${JSON.stringify(m)}`);
  });

  test("a request that never answers fails the shot as never settled, naming the request", async () => {
    const run = await shoot(shot("/hang"), { settleTimeoutMs: 2_500 });
    assert.deepEqual(run.shot, []);
    const reason = onlyFailure(run);
    assert.match(reason, /never settled/);
    assert.match(reason, /\/api\/hang/);
  });

  test("a page that stays aria-busy with Loading… fails as never settled, never captured", async () => {
    const run = await shoot(shot("/never"), { settleTimeoutMs: 2_500 });
    assert.deepEqual(run.shot, []);
    const reason = onlyFailure(run);
    assert.match(reason, /never settled/);
    assert.match(reason, /aria-busy|Loading/);
  });
});

describe("marker targets below the fold (R-49)", () => {
  test("a target below the fold is scrolled into view and marked inside the picture", async () => {
    const run = await shoot(shot("/below"));
    assert.deepEqual(run.failed, []);
    assert.deepEqual(run.shot, [SHOT]);
    const m = onlyMarker();
    assert.ok(m.y >= 0 && m.y + (m.h ?? 0) <= 1.0001, `box inside the picture: ${JSON.stringify(m)}`);
  });

  test("a target at the page's end, where the scroll is clamped, stays whole in the picture (no headroom past its bottom)", async () => {
    const run = await shoot(shot("/at-end"));
    assert.deepEqual(run.failed, []);
    assert.deepEqual(run.shot, [SHOT]);
    const m = onlyMarker();
    assert.ok(m.y >= 0 && m.y + (m.h ?? 0) <= 1.0001, `box inside the picture: ${JSON.stringify(m)}`);
  });

  test("a target taller than the view fails by name, not as a crash", async () => {
    const run = await shoot(shot("/taller"));
    assert.deepEqual(run.shot, []);
    const reason = onlyFailure(run);
    assert.match(reason, /taller than the view/);
    assert.match(reason, /late-target/);
  });
});

describe("a shot's own viewport height, and tall targets on the phone (R-59)", () => {
  test("desktop: a shot whose height fits its tall target is shot, the target whole in the picture, at that height", async () => {
    const run = await shoot(shot("/tall-below", "box", { height: { desktop: 1000 } }));
    assert.deepEqual(run.failed, []);
    assert.deepEqual(run.shot, [SHOT]);
    const d = picture("desktop");
    assert.deepEqual([d.w, d.h], [480 * SHOT_SCALE.desktop, 1000 * SHOT_SCALE.desktop]);
    const m = onlyMarker();
    assert.ok(m.y >= 0 && m.y + (m.h ?? 0) <= 1.0001 && (m.h ?? 0) > 0.85, `the 900 px box fits the 1000 px view: ${JSON.stringify(m)}`);
  });

  test("desktop: the same shot without its height still fails as taller than the view", async () => {
    const run = await shoot(shot("/tall-below"));
    assert.match(onlyFailure(run), /taller than the view \(900 px in a 300 px view\)/);
  });

  test("phone: a target taller than the phone view has its top scrolled into view (the picture is the target, not the page top)", async () => {
    const run = await shoot(shot("/tall-below", "box", { height: { desktop: 1000 }, widths: ["desktop", "phone"] }));
    assert.deepEqual(run.failed, []);
    const p = picture("phone");
    assert.deepEqual([p.w, p.h], [390 * SHOT_SCALE.phone, 300 * SHOT_SCALE.phone], "the phone keeps the list's height (only desktop was set)");
    const share = await blueShare(p.file, 0.1, 0.9);
    assert.ok(share > 0.6, `the phone picture is mostly the blue target: ${share.toFixed(3)}`);
  });

  test("phone: after the tall target's scroll the page settles again before capture (what the scroll loads is in the picture)", async () => {
    const run = await shoot(shot("/tall-lazy", "box", { height: { desktop: 1000 }, widths: ["desktop", "phone"] }));
    assert.deepEqual(run.failed, []);
    const share = await blueShare(picture("phone").file, 0.1, 0.9);
    assert.ok(share > 0.6, `the phone picture shows the loaded (blue) target: ${share.toFixed(3)}`);
  });
});
