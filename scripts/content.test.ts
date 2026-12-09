/**
 * The repo's real content passes the schema, and the loader points each issue at the right line.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { listApps, loadApp, pathKeys, splitFrontMatter } from "./load-content.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const TODAY = "2026-12-09";

describe("the repo's content", () => {
  it("has exactly one app today, pathfinder-pro", () => {
    assert.deepEqual(listApps(ROOT), ["pathfinder-pro"]);
  });

  it("passes the schema with 0 issues", () => {
    const c = loadApp(ROOT, "pathfinder-pro", TODAY);
    assert.deepEqual(c.issues, []);
    assert.ok(c.library);
  });

  it("holds FACTS-PFP §4.5's 30 glossary terms, M1's 6 topics in order, and M2's sample article", () => {
    const lib = loadApp(ROOT, "pathfinder-pro", TODAY).library;
    assert.ok(lib);
    assert.equal(lib.glossary.terms.length, 30);
    assert.deepEqual(
      lib.topics.topics.map((t) => t.title),
      ["Your plan & billing", "Email Signature", "Rates", "Check Your Rate Add-on", "Leads & pipeline", "Account & settings"],
    );
    assert.deepEqual(lib.articles.map((a) => a.slug), ["put-your-rates-on-your-website"]);
  });

  it("names no support address or support team in the app file (R-15)", () => {
    const lib = loadApp(ROOT, "pathfinder-pro", TODAY).library;
    assert.ok(lib);
    assert.deepEqual(Object.keys(lib.app).sort(), ["app", "helpTitle", "name", "otherBrandsAllowed", "plans"]);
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
