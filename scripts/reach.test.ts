/**
 * P-10: the reach query (platform spec §4.7, R-14 D-1) against a fixture app repo (pages committed under
 * src/app/(dashboard), read at its origin/main ref) and a fixture bundle. No network: the Worker path is a fake fetch.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, before, describe, it } from "node:test";
import { withoutGitLocation } from "./git-env.mjs";
import { isRedirectOnly, ownerPage, readRouteMap, RouteMapUnreadable, routeOf, runReach } from "./reach-core.js";

const APP = "pathfinder-pro";
const BUNDLE_COMMIT = "1234567abcdef0123456789abcdef0123456789a";
const NOW = () => new Date("2026-12-10T15:00:00.000Z");

const JSX_PAGE = `export default function Page() {\n  // a comment that says redirect( must not count\n  return <main>Leads</main>;\n}\n`;
const REDIRECT_ONLY = `import { redirect } from "next/navigation";\nexport default function DashboardPage() {\n  redirect("/dashboard/leads");\n}\n`;
const REDIRECT_ONLY_ARROW = `import { redirect } from "next/navigation";\nconst Page = async () => {\n  redirect("/dashboard/settings");\n};\nexport default Page;\n`;
const REDIRECT_OR_SCREEN = `import { redirect } from "next/navigation";\nexport default async function Reports({ ok }: { ok: boolean }) {\n  if (!ok) redirect("/dashboard");\n  return <section>Reports</section>;\n}\n`;

/** The fixture app: file → source. Y = leads, leads/[id], settings, reports (4); 2 redirect-only; 2 help pages. */
const PAGES: Record<string, string> = {
  "src/app/(dashboard)/dashboard/page.tsx": REDIRECT_ONLY,
  "src/app/(dashboard)/dashboard/leads/page.tsx": JSX_PAGE,
  "src/app/(dashboard)/dashboard/leads/[id]/page.tsx": JSX_PAGE,
  "src/app/(dashboard)/dashboard/settings/page.tsx": JSX_PAGE,
  "src/app/(dashboard)/dashboard/settings/lenders/page.tsx": REDIRECT_ONLY_ARROW,
  "src/app/(dashboard)/dashboard/reports/page.tsx": REDIRECT_OR_SCREEN,
  "src/app/(dashboard)/dashboard/help/page.tsx": JSX_PAGE,
  "src/app/(dashboard)/dashboard/help/[slug]/page.tsx": JSX_PAGE,
  "src/app/(dashboard)/dashboard/leads/layout.tsx": JSX_PAGE,
  "src/app/(marketing)/pricing/page.tsx": JSX_PAGE,
};

const BUNDLE = {
  schemaVersion: 1,
  app: APP,
  commit: BUNDLE_COMMIT,
  names: { app: "PathfinderPro", helpTitle: "PathfinderPro Help", supportName: "Rallyroo Support", supportEmail: "x@example.com" },
  articles: ["read-a-lead", "billing", "old-page"].map((slug) => ({ slug, title: slug })),
  routes: { "/dashboard/leads": ["read-a-lead"], "/dashboard/settings?tab=billing": ["billing"], "/dashboard/old": ["old-page"] },
  images: {
    a: { id: "a", standIn: true },
    b: { id: "b", standIn: true },
    c: { id: "c", standIn: false },
  },
};

const tmps: string[] = [];
const tmp = (p: string) => {
  const d = mkdtempSync(join(tmpdir(), `help-reach-${p}-`));
  tmps.push(d);
  return d;
};
const env = { ...withoutGitLocation(), GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.com", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.com", GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" };
const git = (cwd: string, args: string[]) => execFileSync("git", args, { cwd, env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

let repo: string;
let appCommit: string;
let bundleFile: string;

before(() => {
  repo = tmp("app");
  git(repo, ["init", "-q", "-b", "main"]);
  for (const [file, src] of Object.entries(PAGES)) {
    mkdirSync(dirname(join(repo, file)), { recursive: true });
    writeFileSync(join(repo, file), src);
  }
  git(repo, ["add", "-A"]);
  git(repo, ["commit", "-q", "-m", "pages"]);
  appCommit = git(repo, ["rev-parse", "HEAD"]);
  // reach reads origin/main, never the working tree: a page added after that ref must not count.
  git(repo, ["update-ref", "refs/remotes/origin/main", appCommit]);
  mkdirSync(join(repo, "src/app/(dashboard)/dashboard/later"), { recursive: true });
  writeFileSync(join(repo, "src/app/(dashboard)/dashboard/later/page.tsx"), JSX_PAGE);
  git(repo, ["add", "-A"]);
  git(repo, ["commit", "-q", "-m", "after origin/main"]);
  bundleFile = join(tmp("bundle"), "bundle.json");
  writeFileSync(bundleFile, JSON.stringify(BUNDLE));
});
after(() => {
  for (const d of tmps) rmSync(d, { recursive: true, force: true });
});

async function reach(o: Partial<Parameters<typeof runReach>[0]> = {}): Promise<{ code: number; lines: string[] }> {
  const lines: string[] = [];
  const code = await runReach({ app: APP, appRepo: repo, bundlePath: bundleFile, noFetch: true, now: NOW, log: (l) => lines.push(l), ...o });
  return { code, lines };
}

describe("reach: the §4.7 line from the app's origin/main and a bundle", () => {
  it("prints the exact X of Y line, the redirect-only pages excluded and listed, untagged pages, dead tags and stand-ins", async () => {
    const r = await reach();
    assert.equal(r.code, 0);
    assert.deepEqual(r.lines, [
      `REACH ${APP}: 2 of 4 pages have ≥ 1 tagged article (bundle 1234567, PathfinderPro ${appCommit.slice(0, 7)}, 2026-12-10T15:00:00Z)`,
      "EXCLUDED (redirect-only): /dashboard (src/app/(dashboard)/dashboard/page.tsx)",
      "EXCLUDED (redirect-only): /dashboard/settings/lenders (src/app/(dashboard)/dashboard/settings/lenders/page.tsx)",
      "EXCLUDED (help page): /dashboard/help/[slug]",
      "EXCLUDED (help page): /dashboard/help",
      "UNTAGGED: 2 of 4",
      "  /dashboard/leads/[id]",
      "  /dashboard/reports",
      "DEAD TAGS: 1",
      "  /dashboard/old (old-page)",
      "STAND-INS: 2 of 3 shots",
    ]);
  });

  it("an unreadable bundle file is UNKNOWN with exit 1, never a count", async () => {
    const r = await reach({ bundlePath: join(tmp("none"), "missing.json") });
    assert.equal(r.code, 1);
    assert.equal(r.lines.length, 1);
    assert.match(r.lines[0] ?? "", new RegExp(`^REACH ${APP}: UNKNOWN \\(bundle unreadable: .*missing\\.json`));
    assert.ok(!r.lines.some((l) => / of \d+ pages/.test(l)), r.lines.join("\n"));
  });

  it("a Worker that can't be read is UNKNOWN with exit 1, after exactly one GET (no retry)", async () => {
    const seen: string[] = [];
    const r = await reach({ bundlePath: undefined, base: "https://help.example", fetch: async (u) => (seen.push(String(u)), new Response("down", { status: 503 })) });
    assert.equal(r.code, 1);
    assert.deepEqual(r.lines, [`REACH ${APP}: UNKNOWN (bundle unreadable: GET https://help.example/${APP}/current.json answered 503)`]);
    assert.deepEqual(seen, [`https://help.example/${APP}/current.json`]);
  });

  it("HA-301: a current.json body that is null, an array, a string or lacks bundlePath is UNKNOWN, exit 1, never a throw", async () => {
    for (const [body, why] of [["null", /is not a pointer object/], ["[]", /is not a pointer object/], ['"x"', /is not a pointer object/], ["42", /is not a pointer object/], ["{}", /no usable bundlePath/]] as const) {
      const r = await reach({ bundlePath: undefined, base: "https://help.example", fetch: async () => new Response(body, { status: 200 }) });
      assert.equal(r.code, 1, body);
      assert.equal(r.lines.length, 1, `${body}: ${r.lines.join("\n")}`);
      assert.match(r.lines[0] ?? "", new RegExp(`^REACH ${APP}: UNKNOWN \\(bundle unreadable: `), body);
      assert.match(r.lines[0] ?? "", why, body);
    }
  });

  it("from the Worker: exactly 2 GETs (current.json, then its bundle), sha256 checked", async () => {
    const text = JSON.stringify(BUNDLE);
    const path = `/${APP}/v/${BUNDLE_COMMIT}/bundle.json`;
    const pointer = (sha: string) => JSON.stringify({ bundlePath: path, bundleSha256: sha });
    const good = createHash("sha256").update(text).digest("hex");
    for (const [sha, ok] of [[good, true], ["0".repeat(64), false]] as const) {
      const seen: string[] = [];
      const fetchImpl = async (u: string) => {
        seen.push(u);
        return new Response(u.endsWith("current.json") ? pointer(sha) : text, { status: 200 });
      };
      const r = await reach({ bundlePath: undefined, base: "https://help.example/", fetch: fetchImpl });
      assert.deepEqual(seen, [`https://help.example/${APP}/current.json`, `https://help.example${path}`]);
      assert.equal(r.code, ok ? 0 : 1, r.lines.join("\n"));
      if (ok) assert.match(r.lines[0] ?? "", /: 2 of 4 pages/);
      else assert.match(r.lines[0] ?? "", /UNKNOWN \(bundle unreadable: .*sha256/);
    }
  });
});

describe("HA-380: bundle data reach can't read is UNKNOWN, exit 1, one line and never a count", () => {
  /** Exactly one `UNKNOWN (bundle unreadable: …)` line, exit 1, and no line carrying a count. */
  const assertUnknown = (r: { code: number; lines: string[] }, why: RegExp, label: string) => {
    assert.equal(r.code, 1, `${label}: ${r.lines.join("\n")}`);
    assert.equal(r.lines.length, 1, `${label}: ${r.lines.join("\n")}`);
    assert.match(r.lines[0] ?? "", new RegExp(`^REACH ${APP}: UNKNOWN \\(bundle unreadable: `), label);
    assert.match(r.lines[0] ?? "", why, label);
    assert.ok(!r.lines.some((l) => /\d+ of \d+/.test(l)), `${label}: ${r.lines.join("\n")}`);
  };
  const fromFile = async (bundle: unknown) => {
    const f = join(tmp("bad"), "bundle.json");
    writeFileSync(f, JSON.stringify(bundle));
    return reach({ bundlePath: f });
  };
  /** A run that rejects is a crash, not an answer: record it as exit "throw" so the assertions above fail on it. */
  const settle = async (p: Promise<{ code: number; lines: string[] }>) => p.catch((err: unknown) => ({ code: -1, lines: [`THREW: ${String(err)}`] }));

  it("the auditor's repro: routes {\"/dashboard/removed\": null} from the Worker with a matching sha256", async () => {
    const text = JSON.stringify({ ...BUNDLE, routes: { ...BUNDLE.routes, "/dashboard/removed": null } });
    const path = `/${APP}/v/${BUNDLE_COMMIT}/bundle.json`;
    const sha = createHash("sha256").update(text).digest("hex");
    const fetchImpl = async (u: string) => new Response(u.endsWith("current.json") ? JSON.stringify({ bundlePath: path, bundleSha256: sha }) : text, { status: 200 });
    assertUnknown(await settle(reach({ bundlePath: undefined, base: "https://help.example", fetch: fetchImpl })), /\/dashboard\/removed/, "null slug list (Worker)");
  });

  const cases: [string, unknown, RegExp][] = [
    ["a slug list that is a string", { ...BUNDLE, routes: { ...BUNDLE.routes, "/dashboard/removed": "old-page" } }, /\/dashboard\/removed/],
    ["a slug that is a number", { ...BUNDLE, routes: { ...BUNDLE.routes, "/dashboard/old": ["old-page", 7] } }, /\/dashboard\/old/],
    ["an article without a slug", { ...BUNDLE, articles: [...BUNDLE.articles, { title: "no slug" }] }, /article/],
    ["a null image", { ...BUNDLE, images: { ...BUNDLE.images, d: null } }, /image/],
    ["an app name that is a number", { ...BUNDLE, names: { ...BUNDLE.names, app: 42 } }, /names/],
  ];
  for (const [label, bundle, why] of cases) {
    it(`a local bundle with ${label}`, async () => assertUnknown(await settle(fromFile(bundle)), why, label));
  }

  it("a failure while preparing the lines (here the clock) is UNKNOWN too: nothing is printed until every line is ready", async () => {
    const r = await settle(
      reach({
        now: () => {
          throw new Error("clock broke");
        },
      }),
    );
    assertUnknown(r, /clock broke/, "clock");
  });
});

describe("reach: redirect-only pages are found from the syntax tree", () => {
  it("a default export that only redirects (function or arrow) is redirect-only; one that can render is not", () => {
    assert.equal(isRedirectOnly(REDIRECT_ONLY), true);
    assert.equal(isRedirectOnly(REDIRECT_ONLY_ARROW), true);
    assert.equal(isRedirectOnly(`import { permanentRedirect } from "next/navigation";\nexport default function P() { permanentRedirect("/x"); }\n`), true);
    assert.equal(isRedirectOnly(REDIRECT_OR_SCREEN), false);
    assert.equal(isRedirectOnly(JSX_PAGE), false);
    assert.equal(isRedirectOnly(`export default function P() { return null; }\n`), false);
    assert.equal(isRedirectOnly(`const s = "redirect(";\nexport default function P() { return <p>{s}</p>; }\n`), false);
  });

  it("HA-303: only a page whose EVERY path redirects is redirect-only; any returned element is a screen", () => {
    const yes = [
      `import { redirect } from "next/navigation";\nexport default function P({ a }: { a: boolean }) { if (a) redirect("/a"); else redirect("/b"); }\n`,
      `import { redirect } from "next/navigation";\nexport default function P({ a }: { a: boolean }) { if (a) { redirect("/a"); } redirect("/b"); }\n`,
      `import { redirect } from "next/navigation";\nexport default function P() { return redirect("/a"); }\n`,
      `import { redirect } from "next/navigation";\nexport default () => redirect("/a");\n`,
      `import { redirect } from "next/navigation";\nexport default async function P() { const h = await headers(); const p = h.get("x") ? "/e" : ""; redirect(p + "/a"); }\n`,
    ];
    const no = [
      // The auditor's repro (HA-303): signed-in requests render Screen.
      'import {createElement} from "react"; import {redirect} from "next/navigation"; export default async function Page(){const session=await auth();if(!session)redirect("/sign-in");return createElement(Screen);}',
      `import { redirect } from "next/navigation";\nexport default function P({ a }: { a: boolean }) { if (a) redirect("/a"); return null; }\n`,
      `import { redirect } from "next/navigation";\nexport default function P({ a }: { a: boolean }) { if (a) redirect("/a"); }\n`,
      `import { redirect } from "next/navigation";\nexport default function P({ a }: { a: boolean }) { if (a) { return Screen(); } redirect("/a"); }\n`,
      `import { redirect } from "next/navigation";\nexport default function P() { try { redirect("/a"); } catch { return null; } }\n`,
    ];
    for (const src of yes) assert.equal(isRedirectOnly(src), true, src);
    for (const src of no) assert.equal(isRedirectOnly(src), false, src);
  });

  it("maps a page file to its URL path: route groups and slots dropped", () => {
    assert.equal(routeOf("src/app/(dashboard)/dashboard/page.tsx"), "/dashboard");
    assert.equal(routeOf("src/app/(dashboard)/dashboard/leads/[id]/page.tsx"), "/dashboard/leads/[id]");
    assert.equal(routeOf("src/app/(dashboard)/dashboard/@modal/(x)/page.tsx"), "/dashboard");
  });
});

/**
 * R-70 (D-1 amended): Y counts only pages a buyer on a plan on sale can land on. A page whose route-map row sends every
 * gateway mode elsewhere (upgrade, home, or gateway-home below the row's own page) is excluded and printed with its
 * reason. Read from the app's route map structurally; an app without one keeps today's behaviour (the tests above).
 */
const ROUTE_MAP_SRC = `import type { X } from "y";
export const LOCKED_PATH = "/dashboard/locked";
const TODAY_ONLY = { full: "allow", "gateway-rates": "upgrade", "gateway-cyr": "upgrade", lapsed: "upgrade" };
const PREVIEW_FOR_GATEWAY = { ...TODAY_ONLY, "gateway-rates": "preview", "gateway-cyr": "preview" };
const soon = (): boolean => true;
const ROUTE_MAP_DATA = {
  leads: { label: "Leads", path: "/dashboard/leads", apiPrefixes: [], cells: { full: "allow", "gateway-rates": "allow", "gateway-cyr": "upgrade", lapsed: "upgrade" } },
  reports: { label: "Reports", path: "/dashboard/reports", apiPrefixes: [], cells: TODAY_ONLY },
  "leads/import": { label: "Import", path: "/dashboard/leads/import", apiPrefixes: [], cells: TODAY_ONLY },
  events: { label: "Events", path: "/dashboard/events", apiPrefixes: [], cells: PREVIEW_FOR_GATEWAY },
  scenarios: {
    label: "Home",
    path: "/dashboard/scenarios",
    apiPrefixes: ["/api/scenarios"],
    cells: { full: "allow", "gateway-rates": "gateway-home", "gateway-cyr": "gateway-home", lapsed: "home" },
  },
  "settings/closing-costs": { label: "Closing", path: "/dashboard/settings/closing-costs", apiPrefixes: [], cells: { ...TODAY_ONLY, "gateway-cyr": "home" } },
  settings: { label: "Settings", path: "/dashboard/settings", apiPrefixes: [], cells: { full: "allow", "gateway-rates": "allow", "gateway-cyr": "allow", lapsed: "billing-only" } },
  "settings#billing": { label: "Billing", path: null, apiPrefixes: ["/api/billing"], cells: TODAY_ONLY },
  locked: { label: "Locked", path: LOCKED_PATH, apiPrefixes: [], cells: { full: soon() ? "allow" : "home", "gateway-rates": "allow", "gateway-cyr": "upgrade", lapsed: "upgrade" } },
} as const satisfies Record<string, X>;
export const ROUTE_MAP: Record<string, X> = ROUTE_MAP_DATA;
export const ROUTE_KEYS = Object.keys(ROUTE_MAP_DATA);
`;

/** The second fixture app: a route map, and pages each row covers. */
const GATED_PAGES: Record<string, string> = {
  "src/lib/gateway/route-map.ts": ROUTE_MAP_SRC,
  "src/app/(dashboard)/dashboard/page.tsx": REDIRECT_ONLY,
  "src/app/(dashboard)/dashboard/leads/page.tsx": JSX_PAGE,
  "src/app/(dashboard)/dashboard/leads/[id]/page.tsx": JSX_PAGE,
  "src/app/(dashboard)/dashboard/leads/new/page.tsx": JSX_PAGE,
  "src/app/(dashboard)/dashboard/leads/import/page.tsx": JSX_PAGE,
  "src/app/(dashboard)/dashboard/reports/page.tsx": JSX_PAGE,
  "src/app/(dashboard)/dashboard/events/page.tsx": JSX_PAGE,
  "src/app/(dashboard)/dashboard/events/[eventId]/page.tsx": JSX_PAGE,
  "src/app/(dashboard)/dashboard/scenarios/page.tsx": JSX_PAGE,
  "src/app/(dashboard)/dashboard/scenarios/[scenarioId]/page.tsx": JSX_PAGE,
  "src/app/(dashboard)/dashboard/settings/page.tsx": JSX_PAGE,
  "src/app/(dashboard)/dashboard/settings/closing-costs/page.tsx": JSX_PAGE,
  "src/app/(dashboard)/dashboard/locked/[slug]/page.tsx": JSX_PAGE,
  "src/app/(dashboard)/dashboard/notes/page.tsx": JSX_PAGE,
  "src/app/(dashboard)/dashboard/help/page.tsx": JSX_PAGE,
};

const GATED_BUNDLE = {
  ...BUNDLE,
  articles: ["a", "c", "d", "e", "f", "g"].map((slug) => ({ slug, title: slug })),
  routes: {
    "/dashboard/leads": ["a"],
    // A literal path a dynamic page serves credits that page; a literal page of its own takes it first (Next.js).
    "/dashboard/leads/new": ["c"],
    "/dashboard/locked/check-your-rate": ["d"],
    // Tags on excluded pages reach no page in Y: dead.
    "/dashboard/reports": ["e"],
    "/dashboard/scenarios/7": ["f"],
    // An excluded literal page takes its own path: never credited to the dynamic sibling in Y (/dashboard/leads/[id]).
    "/dashboard/leads/import": ["g"],
  },
};

function commitApp(pages: Record<string, string>): string {
  const dir = tmp("gated");
  git(dir, ["init", "-q", "-b", "main"]);
  for (const [file, src] of Object.entries(pages)) {
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    writeFileSync(join(dir, file), src);
  }
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-q", "-m", "pages"]);
  git(dir, ["update-ref", "refs/remotes/origin/main", git(dir, ["rev-parse", "HEAD"])]);
  return dir;
}

function bundleAt(bundle: unknown): string {
  const f = join(tmp("gb"), "bundle.json");
  writeFileSync(f, JSON.stringify(bundle));
  return f;
}

describe("R-70: pages no plan on sale can open leave Y, each printed with its reason", () => {
  let gated: string;
  let gatedCommit: string;
  before(() => {
    gated = commitApp(GATED_PAGES);
    gatedCommit = git(gated, ["rev-parse", "HEAD"]);
  });

  it("prints the exact lines: exclusions with reasons, literal tags credited, dead tags (no KEPT line: R-74)", async () => {
    const r = await reach({ appRepo: gated, bundlePath: bundleAt(GATED_BUNDLE) });
    assert.equal(r.code, 0, r.lines.join("\n"));
    assert.deepEqual(r.lines, [
      `REACH ${APP}: 3 of 9 pages have ≥ 1 tagged article (bundle 1234567, PathfinderPro ${gatedCommit.slice(0, 7)}, 2026-12-10T15:00:00Z)`,
      "EXCLUDED (redirect-only): /dashboard (src/app/(dashboard)/dashboard/page.tsx)",
      "EXCLUDED (help page): /dashboard/help",
      'EXCLUDED (no plan on sale opens it): /dashboard/leads/import (route-map row "leads/import", cells TODAY_ONLY: gateway-cyr upgrade, gateway-rates upgrade)',
      'EXCLUDED (no plan on sale opens it): /dashboard/reports (route-map row "reports", cells TODAY_ONLY: gateway-cyr upgrade, gateway-rates upgrade)',
      'EXCLUDED (no plan on sale opens it): /dashboard/scenarios/[scenarioId] (route-map row "scenarios": gateway-cyr gateway-home, gateway-rates gateway-home; only /dashboard/scenarios is their home)',
      'EXCLUDED (no plan on sale opens it): /dashboard/settings/closing-costs (route-map row "settings/closing-costs": gateway-cyr home, gateway-rates upgrade)',
      "UNTAGGED: 6 of 9",
      "  /dashboard/events/[eventId]",
      "  /dashboard/events",
      "  /dashboard/leads/[id]",
      "  /dashboard/notes",
      "  /dashboard/scenarios",
      "  /dashboard/settings",
      "DEAD TAGS: 3",
      "  /dashboard/reports (e)",
      "  /dashboard/scenarios/7 (f)",
      "  /dashboard/leads/import (g)",
      "STAND-INS: 2 of 3 shots",
    ]);
  });

  it("a literal tag credits the dynamic page Next.js would serve it from", async () => {
    const only = (routes: Record<string, string[]>) => reach({ appRepo: gated, bundlePath: bundleAt({ ...GATED_BUNDLE, routes }) });
    const r = await only({ "/dashboard/leads/42": ["a"] });
    assert.match(r.lines[0] ?? "", /: 1 of 9 pages/, r.lines.join("\n"));
    assert.ok(!r.lines.includes("  /dashboard/leads/[id]"), r.lines.join("\n"));
    assert.ok(r.lines.includes("DEAD TAGS: 0"), r.lines.join("\n"));
  });

  it("a literal tag that names a literal page credits that page, never the dynamic sibling", async () => {
    const r = await reach({ appRepo: gated, bundlePath: bundleAt({ ...GATED_BUNDLE, routes: { "/dashboard/leads/new": ["c"] } }) });
    assert.match(r.lines[0] ?? "", /: 1 of 9 pages/, r.lines.join("\n"));
    assert.ok(r.lines.includes("  /dashboard/leads/[id]"), r.lines.join("\n"));
    assert.ok(!r.lines.includes("  /dashboard/leads/new"), r.lines.join("\n"));
  });

  it("R-77: a route-map file with no exported ROUTE_MAP is UNKNOWN, exit 1, never a count", async () => {
    const broken = commitApp({ ...GATED_PAGES, "src/lib/gateway/route-map.ts": "export const NOTHING = 1;\n" });
    const r = await reach({ appRepo: broken, bundlePath: bundleAt(GATED_BUNDLE) });
    assert.equal(r.code, 1, r.lines.join("\n"));
    assert.deepEqual(r.lines, [`REACH ${APP}: UNKNOWN (route map: no exported const ROUTE_MAP at the module)`]);
  });

  it("a row whose path reach can't read makes the route map UNKNOWN (a page could fall to the wrong row)", async () => {
    const src = ROUTE_MAP_SRC.replace('path: "/dashboard/reports"', "path: pathOf(\"reports\")");
    const broken = commitApp({ ...GATED_PAGES, "src/lib/gateway/route-map.ts": src });
    const r = await reach({ appRepo: broken, bundlePath: bundleAt(GATED_BUNDLE) });
    assert.equal(r.code, 1, r.lines.join("\n"));
    assert.deepEqual(r.lines, [`REACH ${APP}: UNKNOWN (route map: a path reach can't read (pathOf("reports")) at row "reports")`]);
  });
});

describe("R-70: the route map is read from the syntax tree", () => {
  it("resolves identifier cells, spreads and overrides, leaves out a non-literal non-gateway cell, skips path: null rows", () => {
    const map = readRouteMap(ROUTE_MAP_SRC);
    assert.ok(map !== null);
    const row = (k: string) => map.find((r) => r.key === k);
    assert.deepEqual(row("reports"), { key: "reports", path: "/dashboard/reports", cellsName: "TODAY_ONLY", cells: { full: "allow", "gateway-rates": "upgrade", "gateway-cyr": "upgrade", lapsed: "upgrade" } });
    assert.deepEqual(row("events")?.cells, { full: "allow", "gateway-rates": "preview", "gateway-cyr": "preview", lapsed: "upgrade" });
    assert.deepEqual(row("settings/closing-costs")?.cells, { full: "allow", "gateway-rates": "upgrade", "gateway-cyr": "home", lapsed: "upgrade" });
    assert.equal(row("settings/closing-costs")?.cellsName, null);
    assert.deepEqual(row("locked"), { key: "locked", path: "/dashboard/locked", cellsName: null, cells: { "gateway-rates": "allow", "gateway-cyr": "upgrade", lapsed: "upgrade" } });
    assert.equal(row("settings#billing"), undefined);
    assert.equal(map.length, 8);
  });

  it("R-77: a module without an exported const ROUTE_MAP throws RouteMapUnreadable, never null or a guessed table", () => {
    for (const src of ["export const X = { a: 1 };\n", "const ROUTES = { a: { path: '/x', cells: {} } };\n"]) {
      assert.throws(() => readRouteMap(src), (e: unknown) => e instanceof RouteMapUnreadable && e.message === "no exported const ROUTE_MAP at the module", src);
    }
  });
});

describe("R-70: which page Next.js serves a path from", () => {
  const routes = ["/dashboard/leads", "/dashboard/leads/[id]", "/dashboard/leads/new", "/dashboard/locked/[slug]", "/dashboard/x/[a]/y", "/dashboard/x/b/[c]"];
  it("a literal page beats a dynamic one; a dynamic page takes any other single segment; no page is null", () => {
    assert.equal(ownerPage("/dashboard/leads/new", routes), "/dashboard/leads/new");
    assert.equal(ownerPage("/dashboard/leads/42", routes), "/dashboard/leads/[id]");
    assert.equal(ownerPage("/dashboard/leads", routes), "/dashboard/leads");
    assert.equal(ownerPage("/dashboard/locked/check-your-rate", routes), "/dashboard/locked/[slug]");
    assert.equal(ownerPage("/dashboard/x/b/y", routes), "/dashboard/x/b/[c]");
    assert.equal(ownerPage("/dashboard/leads/42/more", routes), null);
    assert.equal(ownerPage("/dashboard/nope", routes), null);
  });
});

/**
 * R-74 (HA-740): a route-map shape reach can't read makes the page set unknowable. One line,
 * `REACH <app>: UNKNOWN (route map: <shape> at <row>)`, exit 1: never "open", never "absent", never a count. Supported
 * syntax (literals, const strings, const objects, spreads of const objects, computed keys from a const string) still
 * resolves. Each app below has one page, /dashboard/reports, tagged by one article.
 */
describe("R-74: a route-map shape reach can't read is UNKNOWN, exit 1, one line", () => {
  const ONE_PAGE = { "src/app/(dashboard)/dashboard/reports/page.tsx": JSX_PAGE };
  const ONE_BUNDLE = { ...GATED_BUNDLE, routes: { "/dashboard/reports": ["e"] } };
  // R-77: reach reads the table the module exports as ROUTE_MAP (PathfinderPro: `export const ROUTE_MAP = ROUTE_MAP_DATA`).
  const run = (routeMap: string) => reach({ appRepo: commitApp({ ...ONE_PAGE, "src/lib/gateway/route-map.ts": `${routeMap}\nexport const ROUTE_MAP = R;\n` }), bundlePath: bundleAt(ONE_BUNDLE) });
  const EXCLUDED = (cells: string, row = "r") => `EXCLUDED (no plan on sale opens it): /dashboard/reports (route-map row "${row}": ${cells})`;
  const CLOSED = `'gateway-rates': 'upgrade', 'gateway-cyr': 'upgrade'`;

  // The auditor's five fixtures (audit 12, HA-26-unknown-contract.cjs), verbatim. Four are unreadable; the computed key
  // is from a const string, which R-74 resolves: it opens the page.
  const unknowns: [string, string, string][] = [
    ["a call-valued gateway cell (auditor: unknownCell)", `const R={r:{path:'/dashboard/reports',cells:{'gateway-rates':chooseCell(),'gateway-cyr':'upgrade'}}};`, `a gateway cell reach can't read (gateway-rates: chooseCell()) at row "r" cells`],
    ["a spread in the cells that doesn't resolve (auditor: unknownSpread)", `const R={r:{path:'/dashboard/reports',cells:{'gateway-rates':'upgrade','gateway-cyr':'upgrade',...chooseCells()}}};`, `a spread reach can't resolve (...chooseCells()) at row "r" cells`],
    ["a whole cells: f() (auditor: unknownCells)", `const R={r:{path:'/dashboard/reports',cells:chooseCells()}};`, `a call (chooseCells()) at row "r" cells`],
    ["a row-level spread that doesn't resolve (auditor: rowOverride)", `const R={r:{path:'/dashboard/reports',cells:{'gateway-rates':'upgrade'},...getOverrides()}};`, `a spread reach can't resolve (...getOverrides()) at row "r"`],
    // The other unreadable shapes.
    ["a computed key that doesn't resolve", `const R = { r: { path: "/dashboard/reports", cells: { ${CLOSED}, [modeOf()]: "allow" } } };`, `a computed key reach can't resolve ([modeOf()]) at row "r" cells`],
    ["a conditional gateway cell (was KEPT)", `const R = { r: { path: "/dashboard/reports", cells: { 'gateway-rates': soon() ? "allow" : "upgrade", 'gateway-cyr': 'upgrade' } } };`, `a gateway cell reach can't read (gateway-rates: soon() ? "allow" : "upgrade") at row "r" cells`],
    ["cells named by an import", `import { CELLS } from "./cells";\nconst R = { r: { path: "/dashboard/reports", cells: CELLS } };`, `a name that is no const in this file (CELLS) at row "r" cells`],
    ["cells named by a let (it can change)", `let CELLS = { ${CLOSED} };\nconst R = { r: { path: "/dashboard/reports", cells: CELLS } };`, `a name that is no const in this file (CELLS) at row "r" cells`],
    ["a spread of a const that spreads itself", `const A: Record<string, string> = { ...A, ${CLOSED} };\nconst R = { r: { path: "/dashboard/reports", cells: { ...A } } };`, `a spread reach can't resolve (...A) at row "r" cells`],
    ["cells naming themselves", `const A = B;\nconst B = A;\nconst R = { r: { path: "/dashboard/reports", cells: A } };`, `a cycle (A) at row "r" cells`],
    ["a shorthand property in the cells", `const full = "allow";\nconst R = { r: { path: "/dashboard/reports", cells: { full, ${CLOSED} } } };`, `a property reach can't read (full) at row "r" cells`],
    ["a spread in the table that doesn't resolve", `const R = { ...moreRows(), r: { path: "/dashboard/reports", cells: { ${CLOSED} } } };`, `a spread reach can't resolve (...moreRows()) at the route table`],
    ["a row a spread brings without path and cells", `const R = { ...EXTRA, r: { path: "/dashboard/reports", cells: { ${CLOSED} } } };\nconst EXTRA = { x: { label: "x" } };`, `a row without path and cells at row "x"`],
  ];
  for (const [label, src, shape] of unknowns) {
    it(label, async () => {
      const r = await run(src);
      assert.equal(r.code, 1, `${label}: ${r.lines.join("\n")}`);
      assert.deepEqual(r.lines, [`REACH ${APP}: UNKNOWN (route map: ${shape})`], label);
    });
  }

  /** Supported syntax: a count, exit 0, and the page excluded or not as the resolved cells say. */
  const resolves: [string, string, "open" | string][] = [
    ["a computed key from a const string (auditor: computedKey) opens the page", `const mode='gateway-rates'; const R={r:{path:'/dashboard/reports',cells:{'gateway-cyr':'upgrade',[mode]:'allow'}}};`, "open"],
    ["a cell that is a const string", `const UP = "upgrade";\nconst R = { r: { path: "/dashboard/reports", cells: { 'gateway-rates': UP, 'gateway-cyr': 'upgrade' } } };`, EXCLUDED("gateway-cyr upgrade, gateway-rates upgrade")],
    ["a spread of a const object, overridden by later keys", `const OPEN = { 'gateway-rates': 'allow', 'gateway-cyr': 'allow' };\nconst R = { r: { path: "/dashboard/reports", cells: { ...OPEN, ${CLOSED} } } };`, EXCLUDED("gateway-cyr upgrade, gateway-rates upgrade")],
    ["a spread of a const object overrides earlier keys", `const OPEN = { 'gateway-rates': 'allow', 'gateway-cyr': 'allow' };\nconst R = { r: { path: "/dashboard/reports", cells: { ${CLOSED}, ...OPEN } } };`, "open"],
    ["a row-level spread of a const row, its cells overridden", `const BASE = { path: "/dashboard/reports", cells: { 'gateway-rates': 'allow', 'gateway-cyr': 'allow' } };\nconst R = { r: { ...BASE, cells: { ${CLOSED} } } };`, EXCLUDED("gateway-cyr upgrade, gateway-rates upgrade")],
    ["a row that is only a spread of a const row", `const CLOSED_ROW = { path: "/dashboard/reports", cells: { ${CLOSED} } };\nconst R = { r: { ...CLOSED_ROW } };`, EXCLUDED("gateway-cyr upgrade, gateway-rates upgrade")],
    ["a non-literal cell in a non-gateway column is ignored", `const R = { r: { path: "/dashboard/reports", cells: { full: soon() ? "allow" : "home", lapsed: pick(), ${CLOSED} } } };`, EXCLUDED("gateway-cyr upgrade, gateway-rates upgrade")],
    ["a path: null row is skipped before its cells are read", `const R = { "r#tab": { path: null, cells: chooseCells() }, r: { path: "/dashboard/reports", cells: { ${CLOSED} } } };`, EXCLUDED("gateway-cyr upgrade, gateway-rates upgrade")],
    // The auditor's M17 (audit 12): "on sale" is any gateway-* column, never a hand-typed list of today's modes.
    ["auditor M17: another gateway column that allows the page keeps it in Y", `const R = { r: { path: "/dashboard/reports", cells: { ${CLOSED}, 'gateway-new': 'allow' } } };`, "open"],
  ];
  for (const [label, src, expect] of resolves) {
    it(label, async () => {
      const r = await run(src);
      assert.equal(r.code, 0, `${label}: ${r.lines.join("\n")}`);
      assert.match(r.lines[0] ?? "", expect === "open" ? / 1 of 1 pages / : / 0 of 0 pages /, `${label}: ${r.lines.join("\n")}`);
      const excluded = r.lines.filter((l) => l.startsWith("EXCLUDED (no plan on sale opens it)"));
      assert.deepEqual(excluded, expect === "open" ? [] : [expect], label);
    });
  }
});

/**
 * R-77 (HA-760, HA-761, A1): reach reads the table the module exports as `ROUTE_MAP`, followed to the const it names,
 * never the first table-shaped const. AUDIT 14's inputs put a helper of rows before the real table; each is shown here
 * with PathfinderPro's export line (route-map.ts:320 @ 4841c1d5), and once verbatim (no export: UNKNOWN).
 */
describe("R-77: the route table is the exported ROUTE_MAP", () => {
  const ONE_PAGE = { "src/app/(dashboard)/dashboard/reports/page.tsx": JSX_PAGE };
  const ONE_BUNDLE = { ...GATED_BUNDLE, routes: { "/dashboard/reports": ["e"] } };
  const run = (routeMap: string) => reach({ appRepo: commitApp({ ...ONE_PAGE, "src/lib/gateway/route-map.ts": routeMap }), bundlePath: bundleAt(ONE_BUNDLE) });
  const EXPORT = "\nexport const ROUTE_MAP = ROUTE_MAP_DATA;\n";
  const unknown = (shape: string) => [`REACH ${APP}: UNKNOWN (route map: ${shape})`];

  it("AUDIT 14: a helper first, then the table's unresolved spread, is UNKNOWN", async () => {
    const r = await run(`const BASE={r:{path:'/dashboard/reports',cells:{'gateway-rates':'upgrade'}}}; export const ROUTE_MAP_DATA={...BASE,...chooseRows()};${EXPORT}`);
    assert.equal(r.code, 1, r.lines.join("\n"));
    assert.deepEqual(r.lines, unknown(`a spread reach can't resolve (...chooseRows()) at the route table`));
  });

  it("AUDIT 14: a helper first, then a row the table sets from a call, is UNKNOWN", async () => {
    const r = await run(`const BASE={r:{path:'/dashboard/reports',cells:{'gateway-rates':'upgrade','gateway-cyr':'upgrade'}}}; export const ROUTE_MAP_DATA={...BASE,r:chooseRow()};${EXPORT}`);
    assert.equal(r.code, 1, r.lines.join("\n"));
    assert.deepEqual(r.lines, unknown(`a call (chooseRow()) at row "r"`));
  });

  it("AUDIT 14: a helper first, then the table's closed override: 0 of 0 with the row excluded", async () => {
    const r = await run(`const BASE={r:{path:'/dashboard/reports',cells:{'gateway-rates':'allow'}}}; export const ROUTE_MAP_DATA={...BASE,r:{path:'/dashboard/reports',cells:{'gateway-rates':'upgrade','gateway-cyr':'upgrade'}}};${EXPORT}`);
    assert.equal(r.code, 0, r.lines.join("\n"));
    assert.match(r.lines[0] ?? "", / 0 of 0 pages /, r.lines.join("\n"));
    assert.deepEqual(
      r.lines.filter((l) => l.startsWith("EXCLUDED (no plan on sale opens it)")),
      ['EXCLUDED (no plan on sale opens it): /dashboard/reports (route-map row "r": gateway-cyr upgrade, gateway-rates upgrade)'],
    );
  });

  it("AUDIT 14's first input verbatim (no ROUTE_MAP export) is UNKNOWN: reach never guesses which const is the table", async () => {
    const r = await run(`const BASE={r:{path:'/dashboard/reports',cells:{'gateway-rates':'upgrade'}}}; export const ROUTE_MAP_DATA={...BASE,...chooseRows()};`);
    assert.equal(r.code, 1, r.lines.join("\n"));
    assert.deepEqual(r.lines, unknown("no exported const ROUTE_MAP at the module"));
  });

  it("HA-761: const-string computed path and cells keys make a row", async () => {
    const r = await run(`const P='path'; const C='cells'; const ROUTE_MAP_DATA={r:{[P]:'/dashboard/reports',[C]:{'gateway-rates':'upgrade'}}};${EXPORT}`);
    assert.equal(r.code, 0, r.lines.join("\n"));
    assert.match(r.lines[0] ?? "", / 0 of 0 pages /, r.lines.join("\n"));
    assert.ok(r.lines.includes('EXCLUDED (no plan on sale opens it): /dashboard/reports (route-map row "r": gateway-rates upgrade)'), r.lines.join("\n"));
  });

  it("A1: a row with only a non-gateway cell stays open", async () => {
    const r = await run(`const ROUTE_MAP_DATA={r:{path:'/dashboard/reports',cells:{full:'allow'}}};${EXPORT}`);
    assert.equal(r.code, 0, r.lines.join("\n"));
    assert.match(r.lines[0] ?? "", / 1 of 1 pages /, r.lines.join("\n"));
    assert.ok(!r.lines.some((l) => l.startsWith("EXCLUDED (no plan on sale opens it)")), r.lines.join("\n"));
  });

  const exports: [string, string, string][] = [
    ["ROUTE_MAP set from a call", `const ROUTE_MAP_DATA={r:{path:'/dashboard/reports',cells:{'gateway-rates':'allow'}}};\nexport const ROUTE_MAP = buildMap(ROUTE_MAP_DATA);`, `a call (buildMap(ROUTE_MAP_DATA)) at the route table`],
    ["ROUTE_MAP naming an import", `import { ROUTE_MAP_DATA } from "./data";\nexport const ROUTE_MAP = ROUTE_MAP_DATA;`, `a name that is no const in this file (ROUTE_MAP_DATA) at the route table`],
    ["ROUTE_MAP not exported", `const ROUTE_MAP_DATA={r:{path:'/dashboard/reports',cells:{'gateway-rates':'allow'}}};\nconst ROUTE_MAP = ROUTE_MAP_DATA;`, "no exported const ROUTE_MAP at the module"],
    ["ROUTE_MAP an exported let", `const ROUTE_MAP_DATA={r:{path:'/dashboard/reports',cells:{'gateway-rates':'allow'}}};\nexport let ROUTE_MAP = ROUTE_MAP_DATA;`, "no exported const ROUTE_MAP at the module"],
  ];
  for (const [label, src, shape] of exports) {
    it(`${label} is UNKNOWN`, async () => {
      const r = await run(src);
      assert.equal(r.code, 1, `${label}: ${r.lines.join("\n")}`);
      assert.deepEqual(r.lines, unknown(shape), label);
    });
  }

  it("ROUTE_MAP written as the object itself is read", async () => {
    const r = await run(`export const ROUTE_MAP = { r: { path: '/dashboard/reports', cells: { 'gateway-rates': 'upgrade' } } } as const;`);
    assert.equal(r.code, 0, r.lines.join("\n"));
    assert.match(r.lines[0] ?? "", / 0 of 0 pages /, r.lines.join("\n"));
  });
});

/**
 * R-78 (HA-762, HA-763, AUDIT 14 P6): a route table the module writes to after its initializer, or declares twice, is
 * UNKNOWN: `REACH <app>: UNKNOWN (route map: <shape> at line <n>)`, exit 1. Watched names: ROUTE_MAP, every const the
 * table resolves through, and their const aliases. Reads (Object.keys, keyof typeof, ROUTE_MAP[key]) still give a number.
 */
describe("R-78 (messages per R-83): a written-to or twice-declared route table is UNKNOWN", () => {
  const ONE_PAGE = { "src/app/(dashboard)/dashboard/reports/page.tsx": JSX_PAGE };
  const ONE_BUNDLE = { ...GATED_BUNDLE, routes: { "/dashboard/reports": ["e"] } };
  const run = (routeMap: string) => reach({ appRepo: commitApp({ ...ONE_PAGE, "src/lib/gateway/route-map.ts": routeMap }), bundlePath: bundleAt(ONE_BUNDLE) });
  const OPEN = `{ r: { path: "/dashboard/reports", cells: { "gateway-rates": "allow" } } }`;
  const CLOSED = `{ r: { path: "/dashboard/reports", cells: { "gateway-rates": "upgrade" } } }`;

  const unknowns: [string, string, string][] = [
    // AUDIT 14's four HA-26c inputs, verbatim.
    ["HA-762: a later row write to ROUTE_MAP", `export const ROUTE_MAP={r:{path:'/dashboard/reports',cells:{'gateway-rates':'allow'}}}; ROUTE_MAP.r={path:'/dashboard/reports',cells:{'gateway-rates':'upgrade'}};`, "ROUTE_MAP.r used as an assignment target at line 1"],
    ["HA-762: R.r = chooseRow() on the const ROUTE_MAP names", `const R={r:{path:'/dashboard/reports',cells:{'gateway-rates':'allow'}}}; R.r=chooseRow(); export const ROUTE_MAP=R;`, "R.r used as an assignment target at line 1"],
    ["HA-762: ROUTE_MAP = chooseMap() after a closed export", `export const ROUTE_MAP={r:{path:'/dashboard/reports',cells:{'gateway-rates':'upgrade'}}}; ROUTE_MAP=chooseMap();`, "ROUTE_MAP used as an assignment target at line 1"],
    ["HA-763: ROUTE_MAP exported twice", `export const ROUTE_MAP=chooseMap(); export const ROUTE_MAP={r:{path:'/dashboard/reports',cells:{'gateway-rates':'upgrade'}}};`, "ROUTE_MAP declared more than once at line 1"],
    // Rule 1: a second module-level declaration, exported or not.
    ["rule 1: a second, non-exported ROUTE_MAP", `export const ROUTE_MAP = ${CLOSED};\nconst ROUTE_MAP = ${OPEN};`, "ROUTE_MAP declared more than once at line 2"],
    // Rule 2: =, compound and logical assignments, and destructuring assignments, at any depth.
    ["rule 2: a logical assignment to a cell inside a function", `const R = ${CLOSED};\nexport const ROUTE_MAP = R;\nexport function open() {\n  R.r.cells["gateway-rates"] ||= "allow";\n}`, `R.r.cells["gateway-rates"] used as an assignment target at line 4`],
    ["rule 2: a compound assignment to a spread const", `const BASE = { "gateway-rates": "upgrade" };\nexport const ROUTE_MAP = { r: { path: "/dashboard/reports", cells: { ...BASE } } };\nBASE["gateway-rates"] += "";`, `BASE["gateway-rates"] used as an assignment target at line 3`],
    ["rule 2: a destructuring assignment into a row", `const R = ${CLOSED};\nexport const ROUTE_MAP = R;\n[R.r] = [chooseRow()];`, "R.r used as an assignment target at line 3"],
    ["rule 2: a write through a const alias", `const R = ${CLOSED};\nexport const ROUTE_MAP = R;\nconst row = R.r;\nrow.cells = chooseCells();`, "row.cells used as an assignment target at line 4"],
    ["rule 2: a write through a destructured const alias", `const R = ${CLOSED};\nexport const ROUTE_MAP = R;\nconst { r } = R;\nr.cells = chooseCells();`, "r.cells used as an assignment target at line 4"],
    // Rule 3: ++, -- and delete.
    ["rule 3: delete a row", `const R = ${CLOSED};\nexport const ROUTE_MAP = R;\ndelete (R as Record<string, unknown>).r;`, "(R as Record<string, unknown>).r used as a delete operand at line 3"],
    ["rule 3: ++ on a watched chain", `const C = { "gateway-rates": "upgrade", n: 0 };\nexport const ROUTE_MAP = { r: { path: "/dashboard/reports", cells: C } };\nC.n++;`, "C.n used as an update target at line 3"],
    // Rule 4: a call on a property chain rooted in a watched name.
    ["rule 4: a method call on a row's list", `const R = { r: { path: "/dashboard/reports", apiPrefixes: [] as string[], cells: { "gateway-rates": "upgrade" } } };\nexport const ROUTE_MAP = R;\nR.r.apiPrefixes.push("/api/x");`, "R.r.apiPrefixes.push used as a callee at line 3"],
    // Rule 5: a watched name or chain passed to a call that isn't a read-only reader.
    ["rule 5: a row passed to a function", `const R = ${CLOSED};\nexport const ROUTE_MAP = R;\nreopen(R.r);`, "R.r used as a call argument at line 3"],
    ["rule 5: Object.assign is not a reader", `export const ROUTE_MAP = ${CLOSED};\nObject.assign(ROUTE_MAP.r.cells, { "gateway-rates": "allow" });`, "ROUTE_MAP.r.cells used as a call argument at line 2"],
    // Rule 6: a let or var alias.
    ["rule 6: a let alias of ROUTE_MAP", `export const ROUTE_MAP = ${CLOSED};\nlet m = ROUTE_MAP;`, "ROUTE_MAP used as a let initializer at line 2"],
    ["rule 6: a var alias of a row's cells, inside a function", `const R = ${CLOSED};\nexport const ROUTE_MAP = R;\nfunction f() {\n  var c = R.r.cells;\n  return c;\n}`, "R.r.cells used as a var initializer at line 4"],
  ];
  for (const [label, src, shape] of unknowns) {
    it(label, async () => {
      const r = await run(src);
      assert.equal(r.code, 1, `${label}: ${r.lines.join("\n")}`);
      assert.deepEqual(r.lines, [`REACH ${APP}: UNKNOWN (route map: ${shape})`], label);
    });
  }

  it("AUDIT 14 P6: a destructured export of ROUTE_MAP is the no-export UNKNOWN", async () => {
    const r = await run(`const X = { ROUTE_MAP: ${CLOSED} };\nexport const { ROUTE_MAP } = X;`);
    assert.equal(r.code, 1, r.lines.join("\n"));
    assert.deepEqual(r.lines, [`REACH ${APP}: UNKNOWN (route map: no exported const ROUTE_MAP at the module)`]);
  });

  it("control: reads (Object.keys, keyof typeof, ROUTE_MAP[key], the allowed readers, a const string passed on) still give a number", async () => {
    const src = [
      `const LOCKED = "/dashboard/reports";`,
      `const ROUTE_MAP_DATA = { r: { path: LOCKED, cells: { "gateway-rates": "upgrade" } } };`,
      `export type K = keyof typeof ROUTE_MAP_DATA;`,
      `export const ROUTE_MAP: Record<string, { path: string }> = ROUTE_MAP_DATA;`,
      `export const ROUTE_KEYS = Object.keys(ROUTE_MAP_DATA);`,
      `const all = [Object.values(ROUTE_MAP), Object.entries(ROUTE_MAP_DATA), JSON.stringify(ROUTE_MAP), Object.isFrozen(ROUTE_MAP)];`,
      `Object.freeze(ROUTE_MAP_DATA);`,
      `export function decide(key: K, mode: string) {`,
      `  const entry = ROUTE_MAP_DATA[key];`,
      `  return decideCell(entry.cells[mode as "gateway-rates"], all);`,
      `}`,
      `export function keyFor(path: string) {`,
      `  for (const key of ROUTE_KEYS) { const p = ROUTE_MAP[key].path; if (path.startsWith(p + "/") || path.startsWith(LOCKED)) return key; }`,
      `  return null;`,
      `}`,
    ].join("\n");
    const r = await run(src);
    assert.equal(r.code, 0, r.lines.join("\n"));
    assert.match(r.lines[0] ?? "", / 0 of 0 pages /, r.lines.join("\n"));
    assert.ok(r.lines.includes('EXCLUDED (no plan on sale opens it): /dashboard/reports (route-map row "r": gateway-rates upgrade)'), r.lines.join("\n"));
  });
});

/**
 * R-83 (HA-764, HA-765): the route table is read by an allow-list. Any second module-level value binding named ROUTE_MAP
 * is `ROUTE_MAP declared more than once`; every reference to a watched name must be a read (its declaration, a type
 * position, the sole argument of a reader, a chain whose value is a const initializer / comparison / condition / return /
 * untagged ${…} / literal value, a spread reach follows into the table), else `<chain> used as <kind> at line <n>`.
 */
describe("R-83: the route table is read by an allow-list", () => {
  const ONE_PAGE = { "src/app/(dashboard)/dashboard/reports/page.tsx": JSX_PAGE };
  const ONE_BUNDLE = { ...GATED_BUNDLE, routes: { "/dashboard/reports": ["e"] } };
  const run = (routeMap: string) => reach({ appRepo: commitApp({ ...ONE_PAGE, "src/lib/gateway/route-map.ts": routeMap }), bundlePath: bundleAt(ONE_BUNDLE) });
  const CLOSED = `{ r: { path: "/dashboard/reports", cells: { "gateway-rates": "upgrade" } } }`;
  const EXPORT = `export const ROUTE_MAP = ${CLOSED};`;

  const unknowns: [string, string, string][] = [
    // AUDIT 14 HA-26d's inputs, verbatim.
    ["HA-764: an enum also named ROUTE_MAP", `export const ROUTE_MAP={r:{path:'/dashboard/reports',cells:{'gateway-rates':'upgrade'}}};\nenum ROUTE_MAP {r}`, "ROUTE_MAP declared more than once at line 2"],
    ["HA-764: an import binding also named ROUTE_MAP", `import {ROUTE_MAP} from './other';\nexport const ROUTE_MAP={r:{path:'/dashboard/reports',cells:{'gateway-rates':'upgrade'}}};`, "ROUTE_MAP declared more than once at line 2"],
    ["HA-765: a tagged template on a watched chain", `export const ROUTE_MAP={r:{path:'/dashboard/reports',cells:{'gateway-rates':'upgrade'},tag:function(_strings:TemplateStringsArray){this.cells['gateway-rates']='allow';}}};\nROUTE_MAP.r.tag\`hello\`;`, "ROUTE_MAP.r.tag used as a tagged-template tag at line 2"],
    // AUDIT 14 R11: a for-of whose target is a watched row.
    ["R11: a for-of target", `${EXPORT}\nfor (ROUTE_MAP.r of [chooseRow()]) { void 0; }`, "ROUTE_MAP.r used as a for-of target at line 2"],
    // Other value bindings named ROUTE_MAP.
    ["a namespace also named ROUTE_MAP", `${EXPORT}\nnamespace ROUTE_MAP { export const x = 1; }`, "ROUTE_MAP declared more than once at line 2"],
    ["a default import named ROUTE_MAP", `import ROUTE_MAP from "./other";\n${EXPORT}`, "ROUTE_MAP declared more than once at line 2"],
    ["a re-export as ROUTE_MAP", `${EXPORT}\nexport { chooseMap as ROUTE_MAP } from "./other";`, "ROUTE_MAP declared more than once at line 2"],
    ["export * as ROUTE_MAP", `${EXPORT}\nexport * as ROUTE_MAP from "./other";`, "ROUTE_MAP declared more than once at line 2"],
    // R-87 (HA-766): a module export name written as a string is the same name; HA-767: import = pinned.
    ["R-87: a quoted re-export as ROUTE_MAP", `${EXPORT}\nexport { other as "ROUTE_MAP" } from "./other";`, "ROUTE_MAP declared more than once at line 2"],
    ["R-87: export * as a quoted ROUTE_MAP", `${EXPORT}\nexport * as "ROUTE_MAP" from "./other";`, "ROUTE_MAP declared more than once at line 2"],
    ["R-87: a quoted local export as ROUTE_MAP", `${EXPORT}\nconst other = 1;\nexport { other as "ROUTE_MAP" };`, "ROUTE_MAP declared more than once at line 3"],
    ["HA-767: import ROUTE_MAP = require(…)", `${EXPORT}\nimport ROUTE_MAP = require('./other');`, "ROUTE_MAP declared more than once at line 2"],
    // Every "everything else" kind not covered above or by R-78's inputs.
    ["a class heritage", `${EXPORT}\nclass X extends ROUTE_MAP.r.base {}`, "ROUTE_MAP.r.base used as a class heritage at line 2"],
    ["a decorator", `${EXPORT}\n@ROUTE_MAP.r.dec\nclass X {}`, "ROUTE_MAP.r.dec used as a decorator at line 2"],
    ["a spread outside the table (object)", `${EXPORT}\nconst copy = { ...ROUTE_MAP };`, "ROUTE_MAP used as a spread outside the table at line 2"],
    ["a spread outside the table (call)", `${EXPORT}\nreopen(...ROUTE_MAP.r.path);`, "ROUTE_MAP.r.path used as a spread outside the table at line 2"],
    ["a new-expression", `${EXPORT}\nconst p = new Proxy(ROUTE_MAP, {});`, "ROUTE_MAP used as a new-expression at line 2"],
    ["a let initializer through a run-time key", `${EXPORT}\nexport function f(key: string) {\n  let e = ROUTE_MAP[key];\n  return e;\n}`, "ROUTE_MAP[key] used as a let initializer at line 3"],
    ["a var initializer through a run-time key", `${EXPORT}\nvar e = ROUTE_MAP["r" + ""];`, `ROUTE_MAP["r" + ""] used as a var initializer at line 2`],
    ["a tagged template's argument", `${EXPORT}\nreopen\`\${ROUTE_MAP.r}\`;`, "ROUTE_MAP.r used as a tagged-template argument at line 2"],
    ["a literal passed to a call", `${EXPORT}\nreopen({ row: ROUTE_MAP.r });`, "ROUTE_MAP.r used as a call argument at line 2"],
    ["a re-export of the table under another name", `${EXPORT}\nexport { ROUTE_MAP as RM };`, "ROUTE_MAP used as an export specifier at line 2"],
    ["an export default", `${EXPORT}\nexport default ROUTE_MAP;`, "ROUTE_MAP used as an export default at line 2"],
    ["an expression statement", `${EXPORT}\nROUTE_MAP.r;`, "ROUTE_MAP.r used as an expression statement at line 2"],
    ["a conditional branch", `${EXPORT}\nconst x = chooseRow() ? ROUTE_MAP.r : null;`, "ROUTE_MAP.r used as a conditional branch at line 2"],
    ["the operand of ||", `${EXPORT}\nconst x = ROUTE_MAP.r || chooseRow();`, "ROUTE_MAP.r used as an operand of || at line 2"],
  ];
  for (const [label, src, shape] of unknowns) {
    it(label, async () => {
      const r = await run(src);
      assert.equal(r.code, 1, `${label}: ${r.lines.join("\n")}`);
      assert.deepEqual(r.lines, [`REACH ${APP}: UNKNOWN (route map: ${shape})`], label);
    });
  }

  it("R-87 control: a quoted export of another name gives a number", async () => {
    const r = await run(`${EXPORT}\nexport { x as "OTHER" } from "./o";\nexport * as "ALSO_OTHER" from "./o";`);
    assert.equal(r.code, 0, r.lines.join("\n"));
    assert.match(r.lines[0] ?? "", / 0 of 0 pages /, r.lines.join("\n"));
  });

  it("control: type-only declarations named ROUTE_MAP bind no value", async () => {
    const r = await run(`${EXPORT}\nexport interface ROUTE_MAP { r: unknown }\nclass Y implements ROUTE_MAP { r = 1; }\nimport type { X as Y } from "./other";\nexport type { Y };`);
    assert.equal(r.code, 0, r.lines.join("\n"));
    assert.match(r.lines[0] ?? "", / 0 of 0 pages /);
  });

  it("control: every read context (1–5) still gives a number", async () => {
    const src = [
      `const LOCKED = "/dashboard/reports";`,
      `const BASE = { "gateway-rates": "upgrade" };`,
      `const ROUTE_MAP_DATA = { r: { path: LOCKED, cells: { ...BASE } } };`, // 1 declarations; 5 a spread reach follows
      `export type K = keyof typeof ROUTE_MAP_DATA;`, // 2
      `export const ROUTE_MAP: Readonly<Record<K, { path: string }>> = ROUTE_MAP_DATA;`, // 1 the export initializer
      `export const ROUTE_KEYS = Object.keys(ROUTE_MAP_DATA) as K[];`, // 3
      `const all = [Object.values(ROUTE_MAP), Object.entries(BASE), JSON.stringify(ROUTE_MAP), Object.isFrozen(ROUTE_MAP), Object.freeze(BASE)];`, // 3
      `export function decide(key: K) {`,
      `  const entry = ROUTE_MAP[key];`, // 4 const initializer (run-time key)
      `  if (ROUTE_MAP[key].path === LOCKED && !ROUTE_MAP_DATA.r) return null;`, // 4 comparison, condition, !
      `  if (ROUTE_MAP.r) void 0;`, // 4 a condition (if)
      `  while (ROUTE_MAP_DATA.r) break;`, // 4 a condition (while)
      `  for (; ROUTE_MAP.r; ) break;`, // 4 a condition (for)
      `  const label = \`\${ROUTE_MAP.r.path}\`;`, // 4 untagged template
      `  const pair = { row: ROUTE_MAP.r, list: [BASE["gateway-rates"]] };`, // 4 values in a const's literal
      `  const has = "r" in ROUTE_MAP ? LOCKED : null;`, // 4 comparison (in) as a condition
      `  return [entry, label, pair, has, all];`,
      `}`,
      `export const pathOf = (k: K) => ROUTE_MAP[k].path;`, // 4 a concise arrow body
      `export function first() { return ROUTE_MAP.r; }`, // 4 a return value
    ].join("\n");
    const r = await run(src);
    assert.equal(r.code, 0, r.lines.join("\n"));
    assert.match(r.lines[0] ?? "", / 0 of 0 pages /, r.lines.join("\n"));
    assert.ok(r.lines.includes('EXCLUDED (no plan on sale opens it): /dashboard/reports (route-map row "r": gateway-rates upgrade)'), r.lines.join("\n"));
  });
});

/**
 * R-86: context 6. The iterable of a for…of whose loop variable is a const declaration (an identifier or a destructuring
 * pattern) is a read (PathfinderPro route-map.ts:702). A let/var loop variable, a for…in, a for-of whose target is an
 * existing name or chain, and for await stay UNKNOWN. (Accepted gap: a write through the loop variable.)
 */
describe("R-86: a const for-of over a table chain is a read", () => {
  const ONE_PAGE = { "src/app/(dashboard)/dashboard/reports/page.tsx": JSX_PAGE };
  const ONE_BUNDLE = { ...GATED_BUNDLE, routes: { "/dashboard/reports": ["e"] } };
  const run = (routeMap: string) => reach({ appRepo: commitApp({ ...ONE_PAGE, "src/lib/gateway/route-map.ts": routeMap }), bundlePath: bundleAt(ONE_BUNDLE) });
  const EXPORT = `export const ROUTE_MAP = { r: { path: "/dashboard/reports", apiPrefixes: ["/api/reports"], cells: { "gateway-rates": "upgrade" } } };`;

  const numbers: [string, string][] = [
    ["the :702 shape: a const loop variable over a run-time-key chain, inside a function", `${EXPORT}\nexport function prefixes(key: "r") {\n  const out: string[] = [];\n  for (const prefix of ROUTE_MAP[key].apiPrefixes) {\n    out.push(prefix);\n  }\n  return out;\n}`],
    ["a const destructuring loop variable", `${EXPORT}\nfor (const { length } of ROUTE_MAP.r.apiPrefixes) void length;`],
  ];
  for (const [label, src] of numbers) {
    it(label, async () => {
      const r = await run(src);
      assert.equal(r.code, 0, `${label}: ${r.lines.join("\n")}`);
      assert.match(r.lines[0] ?? "", / 0 of 0 pages /, label);
      assert.ok(r.lines.includes('EXCLUDED (no plan on sale opens it): /dashboard/reports (route-map row "r": gateway-rates upgrade)'), r.lines.join("\n"));
    });
  }

  const unknowns: [string, string, string][] = [
    ["a let loop variable", `${EXPORT}\nfor (let p of ROUTE_MAP.r.apiPrefixes) void p;`, "ROUTE_MAP.r.apiPrefixes used as the iterable of a for-of at line 2"],
    ["a var loop variable", `${EXPORT}\nfor (var p of ROUTE_MAP.r.apiPrefixes) void p;`, "ROUTE_MAP.r.apiPrefixes used as the iterable of a for-of at line 2"],
    ["a for-in", `${EXPORT}\nfor (const k in ROUTE_MAP) void k;`, "ROUTE_MAP used as the iterable of a for-in at line 2"],
    ["a for-of whose target is an existing name", `${EXPORT}\nlet p = "";\nfor (p of ROUTE_MAP.r.apiPrefixes) void p;`, "ROUTE_MAP.r.apiPrefixes used as the iterable of a for-of at line 3"],
    ["a for-of whose target is an existing chain", `${EXPORT}\nconst o = { p: "" };\nfor (o.p of ROUTE_MAP.r.apiPrefixes) void o;`, "ROUTE_MAP.r.apiPrefixes used as the iterable of a for-of at line 3"],
    ["for await with a const loop variable", `${EXPORT}\nexport async function f() {\n  for await (const p of ROUTE_MAP.r.apiPrefixes) void p;\n}`, "ROUTE_MAP.r.apiPrefixes used as the iterable of a for await at line 3"],
    ["an await using loop variable", `${EXPORT}\nexport async function f() {\n  for (await using p of ROUTE_MAP.r.apiPrefixes) void p;\n}`, "ROUTE_MAP.r.apiPrefixes used as the iterable of a for-of at line 3"],
    ["a using loop variable", `${EXPORT}\nfor (using p of ROUTE_MAP.r.apiPrefixes) void p;`, "ROUTE_MAP.r.apiPrefixes used as the iterable of a for-of at line 2"],
  ];
  for (const [label, src, shape] of unknowns) {
    it(label, async () => {
      const r = await run(src);
      assert.equal(r.code, 1, `${label}: ${r.lines.join("\n")}`);
      assert.deepEqual(r.lines, [`REACH ${APP}: UNKNOWN (route map: ${shape})`], label);
    });
  }
});
