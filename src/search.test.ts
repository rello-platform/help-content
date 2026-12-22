/**
 * P-4 search tests (platform spec §4.4 "Search", §8 "Search with 1 character, emoji or a 500-character paste").
 * The typo and synonym proofs run on a bundle the real build makes from a fixture library (R-41: never the live
 * library); the AND/OR and cap tests run on an index from the build's own `buildSearch`.
 */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, afterEach, before, beforeEach, describe, it, mock } from "node:test";
import { buildApp } from "../scripts/build.js";
import { buildSearch } from "./build/search.js";
import { createHelpSearch } from "./search.js";
import type { HelpArticle, HelpBundle } from "./types.js";

const APP = "pathfinder-pro";

const dirs: string[] = [];
after(() => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
});

/** One fixture article's markdown (the build's own front-matter shape). */
function md(o: { title: string; plans: string; routes: string; quickAnswer: string; body: string }): string {
  return [
    "---",
    `title: ${o.title}`,
    "type: how-to",
    "topic: rates",
    `plans: ${o.plans}`,
    `routes: ${o.routes}`,
    "audience: everyone",
    'lastChecked: "2026-12-09"',
    'checkedAt: "f2fc9ff5cb"',
    `quickAnswer: ${o.quickAnswer}`,
    "video: coming-soon",
    "---",
    "",
    o.body,
    "",
  ].join("\n");
}

/**
 * A fixture library through the real build (R-41: search ranking is tested on a fixture, never the live library, so
 * a new article can't change these answers): a signature article and a Rate Widget article, the app, one topic, one
 * glossary term and the synonym "website rates" → "rate widget".
 */
function realBundle(): HelpBundle {
  const dir = mkdtempSync(join(tmpdir(), "help-content-search-"));
  dirs.push(dir);
  for (const d of ["apps", "topics", "glossary", "synonyms", `articles/${APP}`]) mkdirSync(join(dir, d), { recursive: true });
  writeFileSync(
    join(dir, `apps/${APP}.yaml`),
    `app: ${APP}\nname: PathfinderPro\nhelpTitle: PathfinderPro Help\nplans:\n  rates:\n    name: Rates\n    onSale: true\n  signature:\n    name: Signature\n    onSale: true\n`,
  );
  writeFileSync(join(dir, `topics/${APP}.yaml`), `app: ${APP}\ntopics:\n  - key: rates\n    title: Rates\n    blurb: Your lenders\n    order: 1\n`);
  writeFileSync(
    join(dir, `glossary/${APP}.yaml`),
    `app: ${APP}\nterms:\n  - term: Default Assumptions\n    meaning: "The sample borrower behind your rates."\n    aliases: [sample borrower]\n`,
  );
  writeFileSync(join(dir, "synonyms/_shared.yaml"), "synonyms:\n  sign in: [log in]\n");
  writeFileSync(join(dir, `synonyms/${APP}.yaml`), `app: ${APP}\nsynonyms:\n  website rates: [rate widget]\n`);
  writeFileSync(
    join(dir, `articles/${APP}/create-and-design-your-email-signature.md`),
    md({
      title: "Create and design your email signature",
      plans: "[signature]",
      routes: "[/dashboard/signature]",
      quickAnswer: "Open the page and press Save.",
      body: "Open Email Signature from your account menu. Pick a layout and your photo, then press Copy.",
    }),
  );
  writeFileSync(
    join(dir, `articles/${APP}/put-your-rates-on-your-website.md`),
    md({
      title: "Put your rates on your website",
      plans: "[rates]",
      routes: "[/dashboard/rate-widget]",
      quickAnswer: "Open Rate Widget, press Copy code, and paste it on your website.",
      body: "Open Rate Widget from your account menu. Pick your loans, then press **Copy code**. Paste it once on your website.",
    }),
  );
  const b = buildApp(dir, APP, {
    today: "2026-12-09",
    git: { commit: "0123456789abcdef0123456789abcdef01234567", commitTime: "2026-12-09T23:11:57.000Z", updatedAt: () => "2026-12-09T20:00:00.000Z" },
  });
  assert.deepEqual(b.issues, [], "the fixture must build with 0 refusals");
  assert.ok(b.bundle);
  // As an app gets it: parsed from the JSON the loader read.
  return JSON.parse(b.bundleJson ?? "") as HelpBundle;
}

function art(slug: string, title: string, body = "Open the page and press Save."): HelpArticle {
  return {
    slug, title, type: "how-to", topic: "rates", plans: ["rates"], routes: ["/dashboard/rates"], audience: "everyone",
    lastChecked: "2026-12-09", checkedAt: "f2fc9ff5cb", readMinutes: 1, updatedAt: "2026-12-09T00:00:00.000Z",
    quickAnswer: [{ t: "text", v: title }], path: [], body: [{ t: "p", c: [{ t: "text", v: body }] }], video: null, related: [], shortLink: null,
  };
}

function bundleOf(articles: HelpArticle[]): Pick<HelpBundle, "app" | "search"> {
  return JSON.parse(JSON.stringify({ app: APP, search: buildSearch(articles, [], []) })) as Pick<HelpBundle, "app" | "search">;
}

let errors: ReturnType<typeof mock.method>;
beforeEach(() => {
  errors = mock.method(console, "error", () => undefined);
});
afterEach(() => errors.mock.restore());

describe("buildSearch: step titles (prompt 370)", () => {
  const steps = { t: "steps" as const, items: [{ title: "Press Proceed", body: [{ t: "p" as const, c: [{ t: "text" as const, v: "Now." }] }] }] };
  const indexed = (body: HelpArticle["body"]): string => JSON.stringify(buildSearch([{ ...art("copy-it", "Copy it"), body }], [], []));
  it("a step under a ### heading is indexed by its title, as a top-level step is", () => {
    assert.match(indexed([steps]), /"proceed"/);
    assert.match(indexed([{ t: "qa", q: [{ t: "text", v: "Copy" }], a: [steps] }]), /"proceed"/);
    assert.doesNotMatch(indexed([{ t: "p", c: [{ t: "text", v: "Now." }] }]), /"proceed"/);
  });
});

describe("createHelpSearch", () => {
  // In before(), never at registration: if the fixture build refused, a throw here would silently drop all 9 tests
  // (DISCOVERED-HELP-CONTENT-DESCRIBE-THROW-DROPS-TESTS-EXIT-0); from before() it fails them, exit 1.
  let real: HelpBundle;
  before(() => {
    real = realBundle();
  });

  it('"signture" (a typo) finds the signature article first', () => {
    const hits = createHelpSearch(real)("signture");
    assert.equal(hits.reason, "ok");
    assert.equal(hits[0]?.slug, "create-and-design-your-email-signature");
    assert.equal(hits[0]?.title, "Create and design your email signature");
    assert.equal(hits[0]?.topic, "rates");
    assert.ok((hits[0]?.score ?? 0) > 0);
    assert.ok(hits[0]?.matchedTerms.includes("signature"), JSON.stringify(hits[0]?.matchedTerms));
  });

  it('"website rates" (an everyday phrase) finds the Rate Widget article first', () => {
    const hits = createHelpSearch(real)("website rates");
    assert.equal(hits[0]?.slug, "put-your-rates-on-your-website");
  });

  it('"a" is too short: [] with reason "too-short"; so are "", spaces, and one emoji', () => {
    const search = createHelpSearch(real);
    for (const q of ["a", "", "   ", " a ", "😀"]) {
      const hits = search(q);
      assert.deepEqual([...hits], [], q);
      assert.equal(hits.reason, "too-short", q);
    }
    assert.equal(search(" sig ").reason, "ok", "trimmed, 3 characters is searched");
  });

  it("a word that matches nothing: [] with reason no-match (not too-short, not unavailable)", () => {
    const hits = createHelpSearch(real)("zzqqxxvv");
    assert.deepEqual([...hits], []);
    assert.equal(hits.reason, "no-match");
  });

  it("returns at most 8 hits", () => {
    const many = Array.from({ length: 12 }, (_, i) => art(`lender-guide-${String(i).padStart(2, "0")}`, `Lender guide number ${i}`));
    const hits = createHelpSearch(bundleOf(many))("lender");
    assert.equal(hits.length, 8);
    assert.equal(hits.reason, "ok");
  });

  it("AND first: when every word matches somewhere, only articles holding all of them", () => {
    const b = bundleOf([art("rate-widget-colors", "Rate widget colors"), art("upload-a-rate-sheet", "Upload a rate sheet"), art("widget-sizes", "Widget sizes")]);
    const slugs = createHelpSearch(b)("rate widget").map((h) => h.slug);
    assert.deepEqual(slugs, ["rate-widget-colors"]);
  });

  it("OR fallback when AND finds nothing", () => {
    const b = bundleOf([art("rate-widget-colors", "Rate widget colors"), art("upload-a-rate-sheet", "Upload a rate sheet")]);
    const hits = createHelpSearch(b)("upload zzqqxxvv");
    assert.deepEqual(hits.map((h) => h.slug), ["upload-a-rate-sheet"]);
    assert.equal(hits.reason, "ok");
  });

  it("a 500-character paste is cut to 100 characters before search", () => {
    const b = bundleOf([art("upload-a-rate-sheet", "Upload a rate sheet")]);
    const search = createHelpSearch(b);
    assert.equal(search(`${"x".repeat(99)} upload`).reason, "no-match", "a word starting past character 100 is not searched");
    assert.deepEqual(search(`upload ${"x".repeat(493)}`).map((h) => h.slug), ["upload-a-rate-sheet"]);
  });

  it("an index that can't be read: every query → [] with reason unavailable, logged once", () => {
    const search = createHelpSearch({ app: APP, search: { index: { nonsense: true }, options: real.search.options } });
    for (const q of ["signature", "rates", "widget"]) {
      const hits = search(q);
      assert.deepEqual([...hits], [], q);
      assert.equal(hits.reason, "unavailable", q);
    }
    assert.equal(search("a").reason, "unavailable", "a broken index shows as broken whatever the query");
    const logged = errors.mock.calls.filter((c) => c.arguments[0] === "[help-search]");
    assert.equal(logged.length, 1);
  });
});
