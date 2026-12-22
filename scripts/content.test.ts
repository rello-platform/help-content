/**
 * The repo's real content passes the schema, and the loader points each issue at the right line.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { APP_READER_ROLES } from "../src/build/app-roles.js";
import { listApps, loadApp, pathKeys, splitFrontMatter, todayUtc } from "./load-content.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
/** Fixture tests only: their articles carry this date. */
const TODAY = "2026-12-09";

/**
 * FACTS-PFP-HELP-261209 §4.5's 30 glossary terms, by name, less "Reprice": the live app can't show those words (HELP
 * PAGES KA, prompt 328 amendment of 2026-12-22). The live glossary must hold every one; it may hold more (R-41: a
 * subset check, so adding a term never edits this test).
 */
const FACTS_TERMS = [
  "APR", "Borrower-paid (BPC)", "Check Your Rate", "Company look", "Contact for pricing", "Custom Assumptions",
  "Default Assumptions", "Extra signature", "Late", "Lender-paid (LPC)", "LLPA (price adjustment)", "Lock period", "LTV",
  "Main page", "Market average", "Markup", "NMLS", "Page on", "Par", "Points", "Rate Check by Text", "Rate sheet",
  "Rate Watch", "Rate Widget", "Ready to quote", "Setup Guide", "Standard lender", "Standard assumptions",
  "Web address",
] as const;

/** The live library's article slugs: the .md files on disk (R-41: counts come from the content, never a constant). */
function articleSlugsOnDisk(app: string): string[] {
  return readdirSync(join(ROOT, "articles", app)).filter((f) => f.endsWith(".md")).map((f) => f.slice(0, -3)).sort();
}

// R-41: the live library is checked against today's UTC date (the date the build and check:content use), so an
// article checked today passes and one dated tomorrow is refused. Fixture tests keep their pinned TODAY.
describe("the repo's content", () => {
  it("has two apps today, pathfinder-pro and rello", () => {
    assert.deepEqual(listApps(ROOT), ["pathfinder-pro", "rello"]);
  });

  for (const app of listApps(ROOT)) {
    it(`passes the schema with 0 issues: ${app}`, () => {
      const c = loadApp(ROOT, app, todayUtc());
      assert.deepEqual(c.issues, []);
      assert.ok(c.library);
      assert.deepEqual(c.library.articles.map((a) => a.slug).sort(), articleSlugsOnDisk(app));
    });
  }

  // R-121 lets an app whose plans are all off sale through, so PathfinderPro, which sells today, is held to it by name.
  it("keeps PathfinderPro on sale, and every Rallyroo plan off sale until sales open (R-121)", () => {
    const plansOf = (app: string) => Object.values(loadApp(ROOT, app, todayUtc()).library?.app.plans ?? {});
    assert.ok(plansOf("pathfinder-pro").some((p) => p.onSale));
    assert.ok(plansOf("rello").length > 0);
    assert.deepEqual(plansOf("rello").filter((p) => p.onSale), []);
  });

  it("lists Rallyroo's pages, and /dashboard is not one of them: an owner's dashboard is /mlo or /broker", () => {
    // src/lib/auth/dashboard-path.ts @ Rello 9920c58fa; /dashboard answers 404.
    const lib = loadApp(ROOT, "rello", todayUtc()).library;
    assert.ok(lib);
    const screens = lib.app.screens ?? [];
    assert.ok(screens.includes("/mlo") && screens.includes("/broker"));
    assert.equal(screens.includes("/dashboard"), false);
    assert.deepEqual(lib.articles.filter((a) => a.frontMatter.routes.includes("/mlo") !== a.frontMatter.routes.includes("/broker")).map((a) => a.slug), []);
  });

  it("declares Rallyroo's five roles as Rello's GUIDE_ROLES has them, and a broker-owner reads what a lo-owner reads", () => {
    // The build's own list (HA-1138), so this test and the build can't hold two.
    const roles = loadApp(ROOT, "rello", todayUtc()).library?.app.roles ?? [];
    assert.deepEqual(roles.map((r) => r.key), APP_READER_ROLES.rello);
    assert.deepEqual(roles.filter((r) => r.alsoReads.length > 0), [{ key: "broker-owner", alsoReads: ["lo-owner"] }]);
  });

  it("holds 29 of FACTS-PFP §4.5's 30 glossary terms by name (all but Reprice), M1's 6 topics in order, and every article on disk", () => {
    const lib = loadApp(ROOT, "pathfinder-pro", todayUtc()).library;
    assert.ok(lib);
    assert.equal(FACTS_TERMS.length, 29);
    const names = new Set(lib.glossary.terms.map((t) => t.term));
    assert.deepEqual(FACTS_TERMS.filter((t) => !names.has(t)), [], "FACTS §4.5 terms missing from glossary/pathfinder-pro.yaml");
    assert.deepEqual(
      lib.topics.topics.map((t) => t.title),
      ["Your plan & billing", "Email Signature", "Rates", "Check Your Rate Add-on", "Leads & pipeline", "Account & settings"],
    );
    const onDisk = articleSlugsOnDisk("pathfinder-pro");
    assert.deepEqual(lib.articles.map((a) => a.slug).sort(), onDisk);
    assert.ok(onDisk.includes("put-your-rates-on-your-website"), "M2's sample article");
  });

  it("names no support address or support team in the app file (R-15)", () => {
    const lib = loadApp(ROOT, "pathfinder-pro", todayUtc()).library;
    assert.ok(lib);
    assert.deepEqual(Object.keys(lib.app).sort(), ["app", "helpTitle", "name", "otherBrandsAllowed", "plans", "roles", "screens"]);
    assert.deepEqual(lib.app.roles, []);
    assert.deepEqual(lib.app.screens, []);
  });
});

describe("the loader", () => {
  it("splits front matter and reads list paths", () => {
    assert.deepEqual(pathKeys("shots[0].markers[1].x"), ["shots", 0, "markers", 1, "x"]);
    assert.equal(splitFrontMatter("no front matter"), null);
    const s = splitFrontMatter("---\na: 1\nb: 2\n---\nBody\n");
    assert.ok(s);
    assert.equal(s.body, "Body\n");
    assert.equal(s.bodyLine, 5);
  });

  it("points an unknown key, a bad related slug and a YAML error at their lines", () => {
    const dir = mkdtempSync(join(tmpdir(), "help-content-loader-"));
    try {
      for (const d of ["apps", "topics", "glossary", "synonyms", "articles/pathfinder-pro"]) mkdirSync(join(dir, d), { recursive: true });
      writeFileSync(join(dir, "apps/pathfinder-pro.yaml"), "app: pathfinder-pro\nname: PathfinderPro\nhelpTitle: PathfinderPro Help\nplans:\n  rates:\n    name: Rates\n    onSale: true\n");
      writeFileSync(join(dir, "topics/pathfinder-pro.yaml"), "app: pathfinder-pro\ntopics:\n  - key: rates\n    title: Rates\n    blurb: Your lenders\n    order: 1\n");
      writeFileSync(join(dir, "glossary/pathfinder-pro.yaml"), "app: pathfinder-pro\nterms: []\n");
      writeFileSync(join(dir, "synonyms/_shared.yaml"), "synonyms:\n  sign in: [log in]\n");
      writeFileSync(join(dir, "synonyms/pathfinder-pro.yaml"), "app: pathfinder-pro\nsynonyms:\n  comp: [lender-paid]\n");
      const article = [
        "---", // 1
        "title: Add a lender to your rates", // 2
        "type: how-to", // 3
        "topic: rates", // 4
        "plans: [rates]", // 5
        "routes: [/dashboard/rates]", // 6
        "audience: everyone", // 7
        'lastChecked: "2026-12-09"', // 8
        'checkedAt: "f2fc9ff5cb"', // 9
        "quickAnswer: Open My Rates and press Add.", // 10
        "video: coming-soon", // 11
        "related:", // 12
        "  - no-such-article", // 13
        "---",
        "Body.",
      ].join("\n");
      writeFileSync(join(dir, "articles/pathfinder-pro/add-a-lender.md"), article);
      // An article with an unknown key fails on its own and stays out of the cross-file check.
      writeFileSync(join(dir, "articles/pathfinder-pro/colour.md"), article.replace("video: coming-soon", "video: coming-soon\ncolour: blue"));
      writeFileSync(join(dir, "articles/pathfinder-pro/broken.md"), "---\ntitle: [unclosed\n---\nBody.\n");
      const c = loadApp(dir, "pathfinder-pro", TODAY);
      const at = (file: string, path: string) => c.issues.find((i) => i.file.endsWith(file) && i.path === path)?.line;
      assert.equal(at("colour.md", "colour"), 12);
      assert.equal(at("add-a-lender.md", "related[0]"), 13);
      const yamlIssue = c.issues.find((i) => i.file.endsWith("broken.md"));
      assert.ok(yamlIssue && /^YAML:/.test(yamlIssue.message), JSON.stringify(c.issues));
      assert.equal(yamlIssue.line >= 2, true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("a synonym word with outer spaces (HA-41)", () => {
  it("is refused, naming the file and the line", () => {
    const dir = mkdtempSync(join(tmpdir(), "help-content-synonyms-"));
    try {
      for (const d of ["apps", "topics", "glossary", "synonyms", "articles/pathfinder-pro"]) mkdirSync(join(dir, d), { recursive: true });
      writeFileSync(join(dir, "apps/pathfinder-pro.yaml"), "app: pathfinder-pro\nname: PathfinderPro\nhelpTitle: PathfinderPro Help\nplans:\n  rates:\n    name: Rates\n    onSale: true\n");
      writeFileSync(join(dir, "topics/pathfinder-pro.yaml"), "app: pathfinder-pro\ntopics:\n  - key: rates\n    title: Rates\n    blurb: Your lenders\n    order: 1\n");
      writeFileSync(join(dir, "glossary/pathfinder-pro.yaml"), "app: pathfinder-pro\nterms: []\n");
      writeFileSync(join(dir, "synonyms/pathfinder-pro.yaml"), "app: pathfinder-pro\nsynonyms:\n  comp: [lender-paid]\n");
      const shared = [
        "synonyms:", // 1
        "  sign in:", // 2
        "    - log on", // 3
        '    - " log in "', // 4
      ].join("\n");
      writeFileSync(join(dir, "synonyms/_shared.yaml"), shared + "\n");
      const c = loadApp(dir, "pathfinder-pro", TODAY);
      const hit = c.issues.filter((i) => i.file.endsWith("synonyms/_shared.yaml"));
      assert.equal(hit.length, 1, JSON.stringify(c.issues));
      assert.equal(hit[0]?.path, "synonyms.sign in[1]");
      assert.equal(hit[0]?.line, 4);
      assert.match(hit[0]?.message ?? "", /outer spaces/);
      // The refused file is not kept: only the app's own synonyms reach the library.
      assert.deepEqual(c.library?.synonyms.map((f) => f.app), ["pathfinder-pro"]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("the pre-push hook is wired (a clone without it pushes ungated)", () => {
  it("has core.hooksPath = .husky", { skip: process.env.GITHUB_ACTIONS === "true" ? "GitHub Actions checkout: hooks are a local-machine gate" : false }, () => {
    let value = "";
    try {
      value = execFileSync("git", ["config", "--get", "core.hooksPath"], { cwd: ROOT, encoding: "utf8" }).trim();
    } catch {
      value = "";
    }
    assert.equal(value, ".husky", "run `npm run hooks` (git config core.hooksPath .husky) in this clone");
  });
});
