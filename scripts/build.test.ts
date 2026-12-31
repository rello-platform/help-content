/**
 * P-2: the content build (platform spec §4.2, §6 P-2). Every refusal has a fixture that the build refuses, and the
 * allowed cases have a fixture the build accepts, so a guard broken either way turns a named test red.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import MiniSearch from "minisearch";
import { PLATFORM_BRAND } from "@rello-platform/slugs";
import { COMPILER, emitBundle, type Compiler } from "../src/build/bundle.js";
import { outlinesClearOf } from "../src/build/outlines.js";
import type { HelpArticle, HelpBlock, HelpBundle, HelpInline, HelpMarker } from "../src/types.js";
import { buildApp, readGit, writeBuild, type AppBuild, type GitInfo } from "./build.js";
import { todayUtc } from "./load-content.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const TODAY = "2026-12-09";
const GIT: GitInfo = {
  commit: "0123456789abcdef0123456789abcdef01234567",
  commitTime: "2026-12-09T23:11:57.000Z",
  updatedAt: () => "2026-12-09T20:00:00.000Z",
};

// ─── Fixture tree ────────────────────────────────────────────────────────────────────────────────────────────────

const dirs: string[] = [];
after(() => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
});

/** Rallyroo's five roles, typed here so a change to the build's list shows red. */
const RALLYROO_ROLES = ["lo-owner", "lo-invited", "sponsored-agent", "agent-owner", "broker-owner"];
function roleLines(keys: string[]): string {
  return keys.map((k) => `  - key: ${k}\n`).join("");
}

const APP_FILES: Record<string, string> = {
  "pathfinder-pro": "app: pathfinder-pro\nname: PathfinderPro\nhelpTitle: PathfinderPro Help\nplans:\n  rates:\n    name: Rates\n    onSale: true\n  signature:\n    name: Signature\n    onSale: true\n",
  rello: `app: rello\nname: Rallyroo\nhelpTitle: Rallyroo Help\nplans:\n  core:\n    name: Core\n    onSale: true\nroles:\n${roleLines(RALLYROO_ROLES)}`,
  "home-ready": "app: home-ready\nname: HomeReady\nhelpTitle: HomeReady Help\nplans:\n  basic:\n    name: Basic\n    onSale: true\n",
};

interface ArticleOpts {
  title?: string;
  type?: string;
  plans?: string;
  roles?: string;
  routes?: string;
  shots?: string;
  quickAnswer?: string;
  body: string;
}

function article(o: ArticleOpts): string {
  return [
    "---",
    `title: ${o.title ?? "Save your rate widget"}`,
    `type: ${o.type ?? "how-to"}`,
    "topic: rates",
    `plans: ${o.plans ?? "[rates]"}`,
    ...(o.roles ? [`roles: ${o.roles}`] : []),
    `routes: ${o.routes ?? "[/dashboard/rate-widget]"}`,
    "audience: everyone",
    'lastChecked: "2026-12-09"',
    'checkedAt: "f2fc9ff5cb"',
    `quickAnswer: ${o.quickAnswer ?? "Open the page and press Save."}`,
    ...(o.shots ? [o.shots] : []),
    "video: coming-soon",
    "---",
    "",
    o.body,
    "",
  ].join("\n");
}

interface FixtureOpts {
  app?: string;
  articles: Record<string, string>;
  otherApps?: string[];
  appFile?: string;
  glossary?: string;
  synonyms?: string;
  manifest?: { json: unknown; files: Record<string, Buffer> };
}

function fixture(o: FixtureOpts): string {
  const app = o.app ?? "pathfinder-pro";
  const dir = mkdtempSync(join(tmpdir(), "help-content-build-"));
  dirs.push(dir);
  for (const d of ["apps", "topics", "glossary", "synonyms", `articles/${app}`]) mkdirSync(join(dir, d), { recursive: true });
  writeFileSync(join(dir, `apps/${app}.yaml`), o.appFile ?? APP_FILES[app] ?? "");
  for (const other of o.otherApps ?? []) writeFileSync(join(dir, `apps/${other}.yaml`), APP_FILES[other] ?? "");
  writeFileSync(join(dir, `topics/${app}.yaml`), `app: ${app}\ntopics:\n  - key: rates\n    title: Rates\n    blurb: Your lenders\n    order: 1\n`);
  writeFileSync(
    join(dir, `glossary/${app}.yaml`),
    o.glossary ?? `app: ${app}\nterms:\n  - term: Default Assumptions\n    meaning: "The sample borrower behind your rates."\n    aliases: [sample borrower]\n`,
  );
  writeFileSync(join(dir, "synonyms/_shared.yaml"), "synonyms:\n  sign in: [log in]\n");
  writeFileSync(join(dir, `synonyms/${app}.yaml`), o.synonyms ?? `app: ${app}\nsynonyms:\n  website rates: [rate widget]\n`);
  for (const [slug, md] of Object.entries(o.articles)) writeFileSync(join(dir, `articles/${app}/${slug}.md`), md);
  if (o.manifest) {
    mkdirSync(join(dir, `images/${app}`), { recursive: true });
    writeFileSync(join(dir, `images/${app}/manifest.json`), JSON.stringify(o.manifest.json));
    for (const [name, bytes] of Object.entries(o.manifest.files)) writeFileSync(join(dir, `images/${app}/${name}`), bytes);
  }
  return dir;
}

function build(o: FixtureOpts): AppBuild {
  return buildApp(fixture(o), o.app ?? "pathfinder-pro", { today: TODAY, git: GIT });
}

/** One article with this body, built. */
function buildBody(body: string, extra: Partial<FixtureOpts> = {}): AppBuild {
  return build({ articles: { "save-your-widget": article({ body }) }, ...extra });
}

function refusedBy(b: AppBuild, rule: string, message: RegExp): void {
  const hit = b.issues.find((i) => i.rule === rule && message.test(i.message));
  assert.ok(hit, `expected a "${rule}" refusal matching ${message}; got ${JSON.stringify(b.issues, null, 1)}`);
  assert.equal(b.bundle, null, "a refused build writes no bundle");
}

function accepted(b: AppBuild): HelpBundle {
  assert.deepEqual(b.issues, [], "expected 0 refusals");
  assert.ok(b.bundle, "expected a bundle");
  return b.bundle;
}

function inlineText(c: HelpInline[]): string {
  return c.map((i) => ("v" in i ? i.v : "c" in i ? inlineText(i.c) : "")).join("");
}

function blocksText(blocks: HelpBlock[]): string {
  return blocks
    .map((b) => {
      switch (b.t) {
        case "p":
        case "h2":
          return inlineText(b.c);
        case "ul":
        case "ol":
          return b.items.map(inlineText).join(" ");
        case "steps":
          return b.items.map((s) => `${s.title} ${blocksText(s.body)}`).join(" ");
        case "callout":
          return blocksText(b.c);
        case "qa":
          return `${inlineText(b.q)} ${blocksText(b.a)}`;
        case "figure":
          return b.caption ? inlineText(b.caption) : "";
      }
    })
    .join(" ");
}

function onlyArticle(bundle: HelpBundle): HelpArticle {
  assert.equal(bundle.articles.length, 1);
  const a = bundle.articles[0];
  assert.ok(a);
  return a;
}

// ─── R-15 brand words (R-8 as amended), a fixture each way ───────────────────────────────────────────────────────

describe("brand words in a separately sold app (PathfinderPro): refused", () => {
  it("refuses the legacy name Rello, naming the file and line", () => {
    const body = "Open the menu and press Save.\n\nAsk Rello for more.";
    const b = buildBody(body);
    refusedBy(b, "brand", /"Rello"/);
    const md = article({ body });
    const want = md.split("\n").findIndex((l) => l.includes("Ask Rello")) + 1;
    const hit = b.issues.find((i) => i.rule === "brand");
    assert.equal(hit?.file, "articles/pathfinder-pro/save-your-widget.md");
    assert.equal(hit?.line, want);
  });

  it("refuses the legacy domain hellorello", () => {
    refusedBy(buildBody("Open hellorello.com and press Save."), "brand", /hellorello/);
  });

  it("refuses a bare Rallyroo", () => {
    refusedBy(buildBody("Rallyroo saves your widget when you press Save."), "brand", /"Rallyroo"/);
  });

  it("refuses hellorallyroo.com typed in the text (the address comes from the template)", () => {
    refusedBy(buildBody("Write to support@hellorallyroo.com if Save fails."), "brand", /hellorallyroo/);
  });

  it("refuses another app's name, read from that app's apps/<app>.yaml", () => {
    refusedBy(buildBody("Your HomeReady page shows the same rates.", { otherApps: ["home-ready"] }), "brand", /"HomeReady"/);
  });

  it("refuses a brand word outside articles: a glossary meaning", () => {
    const glossary = "app: pathfinder-pro\nterms:\n  - term: Par\n    meaning: \"The rate Rallyroo shows with no points.\"\n";
    refusedBy(buildBody("Open the page and press Save.", { glossary }), "brand", /"Rallyroo"/);
  });
});

describe("brand words: allowed", () => {
  it("allows the exact phrase Rallyroo Support, typed or through {{support}}", () => {
    const bundle = accepted(buildBody("Still stuck? Ask Rallyroo Support.\n\n{{support}} answers within a day."));
    assert.match(blocksText(onlyArticle(bundle).body), /Ask Rallyroo Support\. Rallyroo Support answers within a day\./);
  });

  it("allows the template-supplied support address: names carries PLATFORM_BRAND.supportEmail", () => {
    const bundle = accepted(buildBody("Open the page and press Save."));
    assert.equal(bundle.names.supportEmail, PLATFORM_BRAND.supportEmail);
    assert.equal(bundle.names.supportName, `${PLATFORM_BRAND.name} Support`);
    assert.equal(bundle.names.app, "PathfinderPro");
  });

  it("allows Rallyroo in the hub's own bundle (rello), and still refuses Rello there", () => {
    const md = (body: string) => article({ body, plans: "[core]", routes: "[/dashboard/settings]" });
    accepted(build({ app: "rello", articles: { "save-your-widget": md("Rallyroo saves your settings when you press Save.") } }));
    const b = build({ app: "rello", articles: { "save-your-widget": md("Rello saves your settings when you press Save.") } });
    refusedBy(b, "brand", /"Rello"/);
  });

  it("allows another app's name listed in otherBrandsAllowed", () => {
    const appFile = `${APP_FILES["pathfinder-pro"]}otherBrandsAllowed: [HomeReady]\n`;
    accepted(buildBody("Your HomeReady page shows the same rates.", { otherApps: ["home-ready"], appFile }));
  });
});

describe("roles in the bundle (R-121): the app file's alsoReads is applied once, here", () => {
  const appFile = `${APP_FILES["pathfinder-pro"]}roles:\n  - key: lo-owner\n  - key: broker-owner\n    alsoReads: [lo-owner]\n  - key: agent-owner\n`;
  const bundleFor = (roles?: string, file = appFile) =>
    build({ articles: { "save-your-widget": article({ body: "Open the page and press Save.", roles }) }, appFile: file });

  it("gives a broker-owner every article a lo-owner has, without the article listing it", () => {
    assert.deepEqual(onlyArticle(accepted(bundleFor("[lo-owner]"))).roles, ["lo-owner", "broker-owner"]);
  });

  it("does not work the other way, and leaves other roles alone", () => {
    assert.deepEqual(onlyArticle(accepted(bundleFor("[broker-owner]"))).roles, ["broker-owner"]);
    assert.deepEqual(onlyArticle(accepted(bundleFor("[agent-owner]"))).roles, ["agent-owner"]);
  });

  it("writes no roles key for an article that names none, so an app without roles builds the same bytes", () => {
    assert.equal("roles" in onlyArticle(accepted(bundleFor())), false);
    const without = bundleFor(undefined, APP_FILES["pathfinder-pro"]);
    assert.equal(bundleFor().bundleJson, without.bundleJson);
    assert.ok(without.bundleJson && !without.bundleJson.includes('"roles"'));
  });

  it("refuses an undeclared role at its line", () => {
    const b = bundleFor("[lo-invited]");
    assert.equal(b.bundle, null);
    assert.match(b.issues.map((i) => `${i.line} ${i.message}`).join("\n"), /^6 roles\[0\]: "lo-invited" is not a role/m);
  });
});

describe("an article's plans in the bundle: one key for each plan name", () => {
  const plan = (key: string, name: string): string => `  ${key}:\n    name: ${name}\n    onSale: true\n`;
  const appFile = `app: pathfinder-pro\nname: PathfinderPro\nhelpTitle: PathfinderPro Help\nplans:\n${plan("one-250", "One 500")}${plan("one-1000", "One 1,000")}${plan("two-250", "One 500")}${plan("two-1000", "One 1,000")}${plan("pro", "Pro")}`;
  const built = (plans: string): HelpBundle => accepted(build({ appFile, articles: { "save-your-widget": article({ body: "Open the page and press Save.", plans }) } }));
  const plansOf = (plans: string): string[] | undefined => built(plans).articles[0]?.plans;

  it("keeps the first key in the app file for a name two plans share, and every name", () => {
    assert.deepEqual(plansOf("[one-250, one-1000, two-250, two-1000, pro]"), ["one-250", "one-1000", "pro"]);
  });

  it("goes by the app file's order, not the article's", () => {
    assert.deepEqual(plansOf("[two-250, pro, one-250]"), ["pro", "one-250"]);
  });

  it("leaves alone a list with no shared name, a second plan listed without the first, and [all]", () => {
    assert.deepEqual(plansOf("[pro, one-250]"), ["pro", "one-250"]);
    assert.deepEqual(plansOf("[two-250, pro]"), ["two-250", "pro"]);
    assert.deepEqual(plansOf("[all]"), ["all"]);
  });

  it("still lists every plan of the app in the bundle's own plans", () => {
    assert.deepEqual(built("[one-250, two-250]").plans.map((p) => p.key), ["one-250", "one-1000", "two-250", "two-1000", "pro"]);
  });
});

describe("role names (HA-1138): the build refuses an app file whose roles aren't the ones its app has", () => {
  const head = (APP_FILES.rello ?? "").split("roles:\n")[0] ?? "";
  const rallyroo = (keys: string[], roles?: string) =>
    build({ app: "rello", appFile: `${head}roles:\n${roleLines(keys)}`, articles: { "save-your-widget": article({ body: "Open the page and press Save.", plans: "[core]", roles }) } });
  const at = (b: AppBuild) => b.issues.map((i) => `${i.file}:${i.line} ${i.rule} ${i.message}`).join("\n");

  it("accepts Rallyroo's five", () => {
    assert.deepEqual(onlyArticle(accepted(rallyroo(RALLYROO_ROLES, "[lo-owner]"))).roles, ["lo-owner"]);
  });

  it("refuses a misspelled role at its line, though no article names it, and says which role is missing", () => {
    const b = rallyroo([...RALLYROO_ROLES.slice(0, 4), "broker-owenr"], "[lo-owner]");
    assert.equal(b.bundle, null);
    assert.equal(b.bundleJson, null);
    assert.match(at(b), /^apps\/rello\.yaml:13 schema .*"broker-owenr" is not a role in Rallyroo/m);
    assert.match(at(b), /^apps\/rello\.yaml:\d+ schema .*"broker-owner" is missing/m);
  });

  it("refuses a role left out, one too many, and an app file with no roles at all", () => {
    assert.match(at(rallyroo(RALLYROO_ROLES.slice(1))), /"lo-owner" is missing/);
    assert.match(at(rallyroo([...RALLYROO_ROLES, "assistant"])), /"assistant" is not a role in Rallyroo/);
    const none = build({ app: "rello", appFile: head, articles: { "save-your-widget": article({ body: "Open the page and press Save.", plans: "[core]" }) } });
    assert.equal(none.bundle, null);
    assert.equal(none.issues.length, RALLYROO_ROLES.length);
  });

  it("leaves an app with no list free to declare its own", () => {
    const appFile = `${APP_FILES["pathfinder-pro"]}roles:\n  - key: any-word\n`;
    accepted(buildBody("Open the page and press Save.", { appFile }));
    accepted(buildBody("Open the page and press Save."));
  });
});

describe("brand words: the Full PathfinderPro offer's two phrases, in PathfinderPro articles only (R-109)", () => {
  // The words PathfinderPro shows (#1289, full-pfp-availability.ts:40, :43 @ 7f27f118), typed here so a change to them shows red.
  const COMES = "Full PathfinderPro comes with every Rallyroo plan";
  const SEE = "See Rallyroo plans";

  it("allows both phrases in an article's body and quick answer, bold or plain, before a full stop", () => {
    const body = `Where a button would be, it says **${COMES}**, with a **${SEE}** link.\n\n${COMES}. ${SEE}.`;
    const md = article({ body, quickAnswer: `It says ${COMES}, with a ${SEE} link.` });
    const bundle = accepted(build({ articles: { "save-your-widget": md } }));
    const a = onlyArticle(bundle);
    assert.match(blocksText(a.body), new RegExp(`it says ${COMES}, with a ${SEE} link\\.`));
    assert.match(inlineText(a.quickAnswer), new RegExp(`It says ${COMES}, with a ${SEE} link\\.`));
  });

  it("refuses a lone Rallyroo plan in the same article: only the whole phrases are allowed", () => {
    refusedBy(buildBody(`It says **${SEE}**.\n\nEvery Rallyroo plan includes it.`), "brand", /"Rallyroo"/);
  });

  it("refuses a phrase run into another word: See Rallyroo plansX", () => {
    refusedBy(buildBody(`Press **${SEE}X** to open them.`), "brand", /"Rallyroo"/);
  });

  it("refuses a phrase in another case: see rallyroo plans", () => {
    refusedBy(buildBody("Press see rallyroo plans to open them."), "brand", /"Rallyroo"/);
  });

  it("refuses hellorallyroo beside the phrase", () => {
    refusedBy(buildBody(`Press **${SEE}**. It opens hellorallyroo.com/pricing.`), "brand", /hellorallyroo/);
  });

  it("refuses the phrases outside articles: a PathfinderPro glossary meaning", () => {
    const glossary = `app: pathfinder-pro\nterms:\n  - term: Full plan\n    meaning: "${COMES}. ${SEE}."\n`;
    refusedBy(buildBody("Open the page and press Save.", { glossary }), "brand", /"Rallyroo"/);
  });

  it("refuses the phrase in another app's article (HomeReady)", () => {
    const md = article({ body: `Press **${SEE}** to compare.`, plans: "[basic]", routes: "[/dashboard/settings]" });
    refusedBy(build({ app: "home-ready", articles: { "save-your-widget": md } }), "brand", /"Rallyroo"/);
  });
});

// ─── Tokens, HTML, links ─────────────────────────────────────────────────────────────────────────────────────────

describe("name tokens", () => {
  it("substitutes {{app}} and {{plan:<key>}}", () => {
    const bundle = accepted(buildBody("{{app}} keeps it on the {{plan:rates}} plan."));
    assert.match(blocksText(onlyArticle(bundle).body), /^PathfinderPro keeps it on the Rates plan\.$/);
  });

  it("refuses a {{ left after substitution", () => {
    refusedBy(buildBody("Press {{app to start."), "token", /\{\{/);
  });

  it("refuses an unknown token", () => {
    refusedBy(buildBody("Today's {{price}} shows here."), "token", /unknown token \{\{price\}\}/);
  });

  it("refuses a plan key the app does not have", () => {
    refusedBy(buildBody("It comes with the {{plan:gold}} plan."), "token", /plan:gold/);
  });

  it("turns {{term:…}} into a glossary term, and refuses a term the glossary lacks", () => {
    const bundle = accepted(buildBody("Priced for your {{term:Default Assumptions|sample borrower}}."));
    const p = onlyArticle(bundle).body[0];
    assert.ok(p && p.t === "p");
    assert.deepEqual(p.c[1], { t: "term", term: "Default Assumptions", c: [{ t: "text", v: "sample borrower" }] });
    refusedBy(buildBody("Priced for your {{term:Par rate}}."), "token", /glossary/);
  });
});

describe("raw HTML", () => {
  it("refuses inline HTML", () => {
    refusedBy(buildBody("Press <b>Save</b> now."), "html", /raw HTML/);
  });

  it("refuses an HTML block", () => {
    refusedBy(buildBody("<div>Press Save.</div>"), "html", /raw HTML/);
  });
});

describe("links: the allowlist", () => {
  it("refuses a javascript: link", () => {
    refusedBy(buildBody("[Open it](javascript:alert(1)) now."), "link", /javascript:/);
  });

  it("refuses http:, a protocol-relative link and a data: link", () => {
    refusedBy(buildBody("[Open it](http://example.com) now."), "link", /http:/);
    refusedBy(buildBody("[Open it](//example.com/x) now."), "link", /example\.com/);
    refusedBy(buildBody("[Open it](data:text/html,hi) now."), "link", /data:/);
  });

  it("allows https:, mailto:, tel:, an app path and [[slug]]", () => {
    const other = article({ title: "Turn on your lenders", body: "Open My Rates and press Turn on." });
    const body =
      "See [the guide](https://example.com/guide), [write](mailto:help@example.com), [call](tel:+18015550100), " +
      "[your rates](/dashboard/rates) and [[turn-on-your-lenders]].";
    const bundle = accepted(build({ articles: { "save-your-widget": article({ body }), "turn-on-your-lenders": other } }));
    const a = bundle.articles.find((x) => x.slug === "save-your-widget");
    const p = a?.body[0];
    assert.ok(p && p.t === "p");
    const links = p.c.filter((i) => i.t === "link" || i.t === "article");
    assert.deepEqual(
      links.map((l) => (l.t === "link" ? [l.href, l.external] : [l.slug, inlineText(l.c)])),
      [
        ["https://example.com/guide", true],
        ["mailto:help@example.com", false],
        ["tel:+18015550100", false],
        ["/dashboard/rates", false],
        ["turn-on-your-lenders", "Turn on your lenders"],
      ],
    );
  });

  it("refuses [[slug]] for an article that does not exist", () => {
    refusedBy(buildBody("Next, read [[no-such-article]]."), "article-link", /no-such-article/);
  });
});

// ─── Reading level and banned words (PLAN line 81) ───────────────────────────────────────────────────────────────

describe("reading level and banned words", () => {
  it("refuses a banned word in the body", () => {
    refusedBy(buildBody("Just press Save."), "banned-word", /"just"/i);
  });

  it("refuses a banned word anywhere: a glossary meaning", () => {
    const glossary = "app: pathfinder-pro\nterms:\n  - term: Par\n    meaning: \"Simply the rate with no points.\"\n";
    refusedBy(buildBody("Open the page and press Save.", { glossary }), "banned-word", /"simply"/i);
  });

  it("refuses an article of 80+ words above grade 8", () => {
    const hard =
      "Comprehensive documentation regarding institutional configuration necessitates considerable organizational deliberation. ";
    refusedBy(buildBody(hard.repeat(12)), "reading-level", /grade/);
  });

  it("leaves out an article under 80 words, however hard", () => {
    accepted(buildBody("Comprehensive documentation necessitates considerable organizational deliberation."));
  });
});

// ─── Shots and the image manifest ────────────────────────────────────────────────────────────────────────────────

describe("shots", () => {
  const stepWith = (shot: string) => `:::step{title="Open the page" shot="${shot}"}\nPress **Save**.\n:::`;

  it("refuses a step shot the front matter does not list", () => {
    refusedBy(buildBody(stepWith("pfp.rate-widget.list")), "shot", /pfp\.rate-widget\.list/);
  });

  it("refuses a listed shot that is neither in images/<app>/manifest.json nor a stand-in", () => {
    const md = article({ body: stepWith("pfp.rate-widget.list"), shots: "shots:\n  - id: pfp.rate-widget.list" });
    refusedBy(build({ articles: { "save-your-widget": md } }), "shot", /manifest/);
  });

  it("carries a stand-in with no picture yet, and a real shot from the manifest with a content-addressed src", () => {
    const webp = Buffer.from("RIFF fake webp bytes for the test");
    const sha8 = createHash("sha256").update(webp).digest("hex").slice(0, 8);
    const manifest = {
      json: {
        shots: {
          "pfp.rate-widget.list": {
            alt: "The Rate Widget page with one widget.",
            shotAt: "2026-12-09T18:00:00.000Z",
            markers: [{ n: 1, kind: "circle", x: 0.5, y: 0.25 }],
            desktop: { file: "pfp.rate-widget.list.desktop.abcd1234.webp", w: 2880, h: 1800 },
          },
        },
      },
      files: { "pfp.rate-widget.list.desktop.abcd1234.webp": webp },
    };
    // The mark is numbered, so the words call it by its number (prompt 365).
    const body = `${stepWith("pfp.rate-widget.list")}\n\n${stepWith("pfp.account-menu.open")}\n\nLook for number 1.`;
    const shots = "shots:\n  - id: pfp.rate-widget.list\n  - id: pfp.account-menu.open\n    standIn: true";
    const bundle = accepted(build({ articles: { "save-your-widget": article({ body, shots }) }, manifest }));
    assert.deepEqual(bundle.images["pfp.rate-widget.list"], {
      id: "pfp.rate-widget.list",
      alt: "The Rate Widget page with one widget.",
      desktop: { src: `/pathfinder-pro/img/${sha8}.webp`, w: 2880, h: 1800 },
      markers: [{ n: 1, kind: "circle", x: 0.5, y: 0.25 }],
      standIn: false,
      shotAt: "2026-12-09T18:00:00.000Z",
    });
    assert.deepEqual(bundle.images["pfp.account-menu.open"], {
      id: "pfp.account-menu.open",
      alt: null,
      desktop: null,
      markers: [],
      standIn: true,
      shotAt: null,
    });
  });
});

// ─── R-19: a step's goTo ─────────────────────────────────────────────────────────────────────────────────────────

describe("a step's goTo (R-19)", () => {
  it("passes goTo into the bundle", () => {
    const body = ':::step{title="Start a new widget" goTo="/dashboard/rate-widget" guide="rate-widget-new"}\nPress **+ New rate widget**.\n:::';
    const bundle = accepted(buildBody(body));
    const steps = onlyArticle(bundle).body[0];
    assert.ok(steps && steps.t === "steps");
    assert.deepEqual(steps.items[0]?.goTo, { path: "/dashboard/rate-widget", guide: "rate-widget-new" });
    assert.deepEqual(steps.items[0]?.body, [{ t: "p", c: [{ t: "text", v: "Press " }, { t: "ui", v: "+ New rate widget" }, { t: "text", v: "." }] }]);
  });

  it("refuses a goTo whose path is not an app route, or with no guide", () => {
    refusedBy(buildBody(':::step{title="Start" goTo="https://evil.example" guide="x"}\nPress Save.\n:::'), "go-to", /app path/);
    refusedBy(buildBody(':::step{title="Start" goTo="/dashboard/rates"}\nPress Save.\n:::'), "go-to", /guide/);
  });
});

describe("a step's goTo in an app that lists its screens", () => {
  const appFile = `${APP_FILES["pathfinder-pro"]}screens: [/dashboard/rate-widget]\n`;
  const to = (path: string, file = appFile) =>
    build({ articles: { "save-your-widget": article({ body: `:::step{title="Start" goTo="${path}" guide="x"}\nPress Save.\n:::` }) }, appFile: file });

  it("passes a listed page, tab or not, and writes no screens into the bundle", () => {
    const b = to("/dashboard/rate-widget?tab=look");
    accepted(b);
    assert.ok(b.bundleJson && !b.bundleJson.includes('"screens"'));
    assert.equal(to("/dashboard/rate-widget").bundleJson, to("/dashboard/rate-widget", APP_FILES["pathfinder-pro"]).bundleJson);
  });

  it("refuses a page the app doesn't list", () => {
    refusedBy(to("/dashboard/nowhere"), "go-to", /"\/dashboard\/nowhere" is not a page listed under screens/);
  });
});

// ─── Search (M1's two examples) ──────────────────────────────────────────────────────────────────────────────────

describe("search", () => {
  function searchSlugs(bundle: HelpBundle, q: string): string[] {
    const o = bundle.search.options;
    const ms = MiniSearch.loadJSON(JSON.stringify(bundle.search.index), { idField: o.idField, fields: o.fields, storeFields: o.storeFields });
    let hits = ms.search(q, o.searchOptions);
    if (hits.length === 0) hits = ms.search(q, { ...o.searchOptions, combineWith: "OR" });
    return hits.map((h) => String(h.id));
  }

  const signature = article({
    title: "Create and design your email signature",
    plans: "[signature]",
    routes: "[/dashboard/signature]",
    body: "Open Email Signature from your account menu. Pick a layout and your photo, then press Copy.",
  });
  // R-41: a fixture Rate Widget article, never the live one, so a new article or a changed related list can't move
  // these answers.
  const real = article({
    title: "Put your rates on your website",
    routes: "[/dashboard/rate-widget]",
    quickAnswer: "Open Rate Widget, press Copy code, and paste it on your website.",
    body: "Open Rate Widget from your account menu. Pick your loans, then press **Copy code**. Paste it once on your website.",
  });

  it('finds the signature article for the typo "signture", from the serialized index', () => {
    const bundle = accepted(build({ articles: { "create-and-design-your-email-signature": signature, "put-your-rates-on-your-website": real } }));
    assert.equal(searchSlugs(bundle, "signture")[0], "create-and-design-your-email-signature");
  });

  it('finds the Rate Widget article for "website rates"', () => {
    const bundle = accepted(build({ articles: { "create-and-design-your-email-signature": signature, "put-your-rates-on-your-website": real } }));
    assert.equal(searchSlugs(bundle, "website rates")[0], "put-your-rates-on-your-website");
  });
});

// ─── The repo's own content, determinism, the pointer ────────────────────────────────────────────────────────────

/** The live library's article count: the .md files on disk (R-41: counts come from the content, never a constant). */
function articlesOnDisk(app: string): number {
  return readdirSync(join(ROOT, "articles", app)).filter((f) => f.endsWith(".md")).length;
}

describe("the repo's content", () => {
  // In before(), never at registration: a throw here fails these tests (exit 1) instead of silently dropping them
  // (DISCOVERED-HELP-CONTENT-DESCRIBE-THROW-DROPS-TESTS-EXIT-0; a checkout with no commit makes readGit throw).
  // R-41: the live library builds against today's UTC date (as `npm run build` does), never the fixtures' TODAY.
  let git: GitInfo;
  let today: string;
  before(() => {
    git = readGit(ROOT);
    today = todayUtc();
  });

  it("builds pathfinder-pro with 0 refusals: every article on disk, M2's sample article in the route map", () => {
    const bundle = accepted(buildApp(ROOT, "pathfinder-pro", { today, git }));
    assert.equal(bundle.articles.length, articlesOnDisk("pathfinder-pro"));
    assert.ok(bundle.routes["/dashboard/rate-widget"]?.includes("put-your-rates-on-your-website"), JSON.stringify(bundle.routes["/dashboard/rate-widget"]));
    assert.equal(bundle.commit, git.commit);
    assert.equal(bundle.builtAt, git.commitTime);
  });

  it("is deterministic: two runs give byte-identical bundle.json and current.json", () => {
    const one = buildApp(ROOT, "pathfinder-pro", { today, git: readGit(ROOT) });
    const two = buildApp(ROOT, "pathfinder-pro", { today, git: readGit(ROOT) });
    assert.ok(one.bundleJson && one.pointerJson);
    assert.equal(one.bundleJson, two.bundleJson);
    assert.equal(one.pointerJson, two.pointerJson);
  });

  it("writes dist/<app>/{bundle,current}.json; the pointer names the bundle's sha256 and path", () => {
    const b = buildApp(ROOT, "pathfinder-pro", { today, git });
    assert.ok(b.bundle, JSON.stringify(b.issues));
    const out = mkdtempSync(join(tmpdir(), "help-content-out-"));
    dirs.push(out);
    writeBuild(out, b);
    const bundleBytes = readFileSync(join(out, "pathfinder-pro/bundle.json"));
    assert.equal(bundleBytes.toString("utf8"), b.bundleJson);
    const pointer = JSON.parse(readFileSync(join(out, "pathfinder-pro/current.json"), "utf8")) as Record<string, unknown>;
    assert.deepEqual(pointer, {
      schemaVersion: 1,
      app: "pathfinder-pro",
      commit: git.commit,
      commitTime: git.commitTime,
      builtAt: git.commitTime,
      bundlePath: `/pathfinder-pro/v/${git.commit}/bundle.json`,
      bundleSha256: createHash("sha256").update(bundleBytes).digest("hex"),
      articleCount: articlesOnDisk("pathfinder-pro"),
    });
  });
});

// ─── HA-4 fixes (R-23): the scan reads what a reader reads; every emitted string is substituted; manifest markers ──

/** A real shot in images/<app>/manifest.json, with `entry` laid over a valid one; the article lists and uses it. */
function withShot(entry: Record<string, unknown>, extra: Partial<FixtureOpts> = {}): AppBuild {
  const webp = Buffer.from("RIFF fake webp bytes for the test");
  const manifest = {
    json: {
      shots: {
        "pfp.rate-widget.list": {
          alt: "The Rate Widget page with one widget.",
          shotAt: "2026-12-09T18:00:00.000Z",
          markers: [],
          desktop: { file: "pfp.rate-widget.list.desktop.abcd1234.webp", w: 2880, h: 1800 },
          ...entry,
        },
      },
    },
    files: { "pfp.rate-widget.list.desktop.abcd1234.webp": webp },
  };
  // Its words name the numbers a test's marks may carry: a number no words use is refused (prompt 365).
  const body = ':::step{title="Open the page" shot="pfp.rate-widget.list"}\nPress **Save**. It is numbers 1 and 2.\n:::';
  const md = article({ body, shots: "shots:\n  - id: pfp.rate-widget.list" });
  return build({ articles: { "save-your-widget": md }, manifest, ...extra });
}

/** The 1-based file line of the first article line containing `needle`. */
function lineOfText(md: string, needle: string): number {
  return md.split("\n").findIndex((l) => l.includes(needle)) + 1;
}

describe("HA-42: the brand and banned-word scan reads the rendered text", () => {
  it("refuses a brand word split across emphasis or strong, naming the file and line", () => {
    const body = "Open the menu and press Save.\n\nAsk Ral**lyroo** for more.";
    const b = buildBody(body);
    refusedBy(b, "brand", /"Rallyroo"/);
    const hit = b.issues.find((i) => i.rule === "brand");
    assert.equal(hit?.file, "articles/pathfinder-pro/save-your-widget.md");
    assert.equal(hit?.line, lineOfText(article({ body }), "Ask Ral"));
    refusedBy(buildBody("Ask Ral*lyroo* for more."), "brand", /"Rallyroo"/);
  });

  it("refuses a brand word split across an on-screen label inside a step", () => {
    refusedBy(buildBody(':::step{title="Open the page"}\nPress Ral**lyroo**.\n:::'), "brand", /"Rallyroo"/);
  });

  it("refuses a brand word in a custom glossary-term label", () => {
    refusedBy(buildBody("Priced for your {{term:Default Assumptions|Rallyroo}} borrower."), "brand", /"Rallyroo"/);
  });

  it("refuses a brand word in a custom article-link label", () => {
    refusedBy(buildBody("Next, read [[save-your-widget|Rallyroo]]."), "brand", /"Rallyroo"/);
  });

  it("refuses a brand word in an https link's label, and one split across the label's edge (control)", () => {
    refusedBy(buildBody("Open [Rallyroo](https://example.com/guide) now."), "brand", /"Rallyroo"/);
    refusedBy(buildBody("Open Ral[lyroo](https://example.com/guide) now."), "brand", /"Rallyroo"/);
  });

  it("refuses a banned word in a custom term label and split across emphasis", () => {
    refusedBy(buildBody("Priced for your {{term:Default Assumptions|obviously}} borrower."), "banned-word", /"obviously"/);
    refusedBy(buildBody("Ob*viously* press Save."), "banned-word", /"obviously"/);
    refusedBy(buildBody("Ju**st** press Save."), "banned-word", /"just"/);
  });

  it("refuses a split brand word in the quick answer, naming its front-matter line", () => {
    const md = article({ body: "Open the page and press Save.", quickAnswer: "Ask Ral*lyroo* to save it." });
    const b = build({ articles: { "save-your-widget": md } });
    refusedBy(b, "brand", /"Rallyroo"/);
    assert.equal(b.issues.find((i) => i.rule === "brand")?.line, lineOfText(md, "quickAnswer:"));
  });

  it("allows formatted Rallyroo Support (positive control): bold, split bold, emphasis, in a step and in a heading", () => {
    accepted(buildBody("Still stuck? Ask **Rallyroo Support**."));
    accepted(buildBody("Still stuck? Ask **Rallyroo** Support."));
    accepted(buildBody("Still stuck? Ask Rallyroo *Support*."));
    accepted(buildBody(':::step{title="Ask for help"}\nPress **Rallyroo Support**.\n:::'));
    accepted(buildBody("## Ask Rallyroo Support\n\nThey answer within a day."));
  });
});

describe("HA-43: the Rallyroo Support allowance matches whole words", () => {
  it('refuses "Rallyroo Supporter"', () => {
    refusedBy(buildBody("Ask Rallyroo Supporter for more."), "brand", /"Rallyroo"/);
  });

  it('allows "Rallyroo Support Team" (the exact phrase as whole words, R-23)', () => {
    accepted(buildBody("Ask the Rallyroo Support Team for more."));
  });
});

describe("HA-44: every emitted customer string is substituted and refused on a leftover token", () => {
  it("refuses an unknown token in names.helpTitle, naming apps/<app>.yaml", () => {
    const appFile = APP_FILES["pathfinder-pro"]?.replace("helpTitle: PathfinderPro Help", 'helpTitle: "{{unknown}} Help"') ?? "";
    const b = buildBody("Open the page and press Save.", { appFile });
    refusedBy(b, "token", /unknown token \{\{unknown\}\}/);
    assert.equal(b.issues.find((i) => i.rule === "token")?.file, "apps/pathfinder-pro.yaml");
  });

  it("substitutes {{app}} in names.helpTitle", () => {
    const appFile = APP_FILES["pathfinder-pro"]?.replace("helpTitle: PathfinderPro Help", 'helpTitle: "{{app}} Help"') ?? "";
    assert.equal(accepted(buildBody("Open the page and press Save.", { appFile })).names.helpTitle, "PathfinderPro Help");
  });

  it("refuses a leftover token in a plan name", () => {
    const appFile = APP_FILES["pathfinder-pro"]?.replace("name: Rates", 'name: "{{rates"') ?? "";
    refusedBy(buildBody("Open the page and press Save.", { appFile }), "token", /\{\{/);
  });

  it("refuses an unknown token in a glossary term and in an alias", () => {
    const g = (term: string, alias: string) => `app: pathfinder-pro\nterms:\n  - term: "${term}"\n    meaning: "The sample borrower."\n    aliases: ["${alias}"]\n`;
    refusedBy(buildBody("Open the page and press Save.", { glossary: g("{{price}} Assumptions", "sample borrower") }), "token", /\{\{price\}\}/);
    refusedBy(buildBody("Open the page and press Save.", { glossary: g("Default Assumptions", "{{price}} borrower") }), "token", /\{\{price\}\}/);
  });

  it("refuses an unknown token in a manifest shot's alt text, naming the manifest", () => {
    const b = withShot({ alt: "{{unknown}}" });
    refusedBy(b, "token", /unknown token \{\{unknown\}\}/);
    assert.equal(b.issues.find((i) => i.rule === "token")?.file, "images/pathfinder-pro/manifest.json");
  });

  it("substitutes {{app}} in a manifest shot's alt text", () => {
    const bundle = accepted(withShot({ alt: "The {{app}} Rate Widget page." }));
    assert.equal(bundle.images["pfp.rate-widget.list"]?.alt, "The PathfinderPro Rate Widget page.");
  });
});

describe("HA-45: manifest markers pass the front-matter marker rules", () => {
  it("refuses a circle outside the picture (x 2, y −1), naming the manifest and the marker", () => {
    const b = withShot({ markers: [{ n: 1, kind: "circle", x: 0.5, y: 0.5 }, { kind: "circle", x: 2, y: -1 }] });
    refusedBy(b, "shot", /shots\.pfp\.rate-widget\.list\.markers\[1\]\.x/);
    refusedBy(b, "shot", /shots\.pfp\.rate-widget\.list\.markers\[1\]\.y/);
    assert.ok(b.issues.every((i) => i.file === "images/pathfinder-pro/manifest.json"), JSON.stringify(b.issues));
  });

  it("refuses a box that runs off the picture, a circle with a size, and an unknown key", () => {
    refusedBy(withShot({ markers: [{ kind: "box", x: 0.8, y: 0.1, w: 0.5, h: 0.2 }] }), "shot", /markers\[0\]: the box must sit inside the picture/);
    refusedBy(withShot({ markers: [{ kind: "circle", x: 0.5, y: 0.5, w: 0.1 }] }), "shot", /markers\[0\]: a circle has no w or h/);
    refusedBy(withShot({ markers: [{ kind: "circle", x: 0.5, y: 0.5, colour: "red" }] }), "shot", /markers\[0\]\.colour/);
  });

  it("carries valid manifest markers into the bundle (positive control)", () => {
    const markers: HelpMarker[] = [{ n: 1, kind: "circle", x: 0.5, y: 0.25 }, { n: 2, kind: "box", x: 0.1, y: 0.1, w: 0.3, h: 0.2 }];
    const image = accepted(withShot({ markers })).images["pfp.rate-widget.list"];
    assert.ok(image?.desktop);
    assert.deepEqual(image.markers, outlinesClearOf(markers, image.desktop)); // the box drawn clear of what it marks (prompt 365)
    assert.deepEqual(image.markers.map((m) => [m.n, m.kind]), [[1, "circle"], [2, "box"]]);
  });
});

describe("R-23: an https link with a username or password", () => {
  it("refuses https://user:password@host and https://user@host", () => {
    refusedBy(buildBody("[Open it](https://demo:placeholder@example.invalid/x) now."), "link", /username or password/);
    refusedBy(buildBody("[Open it](https://demo@example.invalid/x) now."), "link", /username or password/);
  });

  it("still allows an https link with @ in its path (positive control)", () => {
    accepted(buildBody("[Open it](https://example.com/people/@sam) now."));
  });
});

describe("HA-46: a link's address never breaks the visible run around it", () => {
  it("refuses a brand word split across a link's right edge", () => {
    refusedBy(buildBody("Ask [Ral](https://example.invalid/guide)lyroo for help."), "brand", /"Rallyroo"/);
  });

  it("refuses a banned word split across a link's right edge", () => {
    refusedBy(buildBody("This is [ob](https://example.invalid/guide)viously clear."), "banned-word", /"obviously"/);
  });

  it("allows Rallyroo Support when the link ends after Rallyroo (it reads as the allowed phrase)", () => {
    accepted(buildBody("Ask [Rallyroo](https://example.invalid/guide) Support."));
  });

  it("refuses a brand word split across a link's left edge (auditor's control)", () => {
    refusedBy(buildBody("Ask Ral[lyroo](https://example.invalid/guide) for help."), "brand", /"Rallyroo"/);
  });

  it("allows a link labelled Rallyroo Support (auditor's control)", () => {
    accepted(buildBody("Ask [Rallyroo Support](https://example.invalid/guide)."));
  });

  it("still scans the address on its own: a brand word in the host is refused", () => {
    refusedBy(buildBody("Open [the guide](https://rallyroo.example.invalid/guide) now."), "brand", /"Rallyroo"/);
  });
});

// ─── The build checks its own output before writing (R-31, DISCOVERED-HELP-CONTENT-BUILD-DOES-NOT-ASSERT-ITS-OWN-BLOCKS) ─

describe("the build checks every block and inline it emits (R-31)", () => {
  let good: HelpBundle;
  before(() => {
    good = accepted(buildBody("A plain paragraph."));
  });
  const clone = (b: HelpBundle): HelpBundle => JSON.parse(JSON.stringify(b)) as HelpBundle;
  const text = (v: string): HelpInline => ({ t: "text", v });
  /** One article holding every block and inline kind, each well formed. */
  const everyKind = (): Partial<HelpArticle> => ({
    quickAnswer: [text("Quick."), { t: "strong", c: [text("bold")] }, { t: "code", v: "x" }, { t: "ui", v: "Save" }],
    body: [
      { t: "p", c: [text("p"), { t: "em", c: [text("em")] }, { t: "link", href: "https://example.com", c: [text("l")], external: true }] },
      { t: "h2", id: "a-heading", c: [text("A heading")] },
      { t: "ul", items: [[text("one")], [{ t: "article", slug: "other", c: [text("other")] }]] },
      { t: "ol", items: [[{ t: "term", term: "comp", c: [text("comp")] }]] },
      { t: "steps", items: [{ title: "Open it", body: [{ t: "p", c: [text("Open.")] }], shotId: "pfp.a.b", goTo: { path: "/dashboard/rates", guide: "rates" } }, { title: "Close it", body: [] }] },
      { t: "callout", kind: "tip", title: "Tip", c: [{ t: "p", c: [text("t")] }] },
      { t: "callout", kind: "good-to-know", c: [] },
      { t: "qa", q: [text("Why?")], a: [{ t: "p", c: [text("Because.")] }] },
      { t: "figure", imageId: "pfp.a.b", caption: [text("cap")] },
      { t: "figure", imageId: "pfp.a.c" },
    ],
    video: {
      status: "ready",
      src: "/pathfinder-pro/video/1a2b3c4d.mp4",
      captions: "/pathfinder-pro/video/5e6f7a8b.vtt",
      phone: { src: "/pathfinder-pro/video/2b3c4d5e.mp4", poster: "/pathfinder-pro/video/3c4d5e6f.webp", width: 1080, height: 1350 },
      transcript: [{ t: "p", c: [text("Said.")] }],
      durationSeconds: 30,
      chapters: [{ id: "open-it", title: "Open it", startSeconds: 0 }, { id: "close-it", title: "Close it", startSeconds: 12 }],
    },
  });
  const withArticle = (over: Partial<HelpArticle> | Record<string, unknown>): HelpBundle => {
    const b = clone(good);
    Object.assign(b.articles[0] as object, over);
    return b;
  };
  const fileOf = (b: HelpBundle) => `articles/${b.app}/${b.articles[0]?.slug ?? "?"}.md`;

  it("a hand-made article whose body has one unknown kind and one null is refused, both named; nothing is emitted", () => {
    const body = [...(good.articles[0]?.body ?? [])];
    const n = body.length;
    const bad = withArticle({ body: [...body, { t: "marquee", c: [] }, null] });
    const out = emitBundle(bad);
    assert.equal(out.bundleJson, null);
    assert.equal(out.pointer, null);
    assert.equal(out.pointerJson, null);
    assert.deepEqual(
      out.issues.map((i) => [i.file, i.line, i.path, i.rule]),
      [
        [fileOf(bad), null, `body[${n}]`, "output"],
        [fileOf(bad), null, `body[${n + 1}]`, "output"],
      ],
    );
    assert.match(out.issues[0]?.message ?? "", /unknown block kind "marquee"/);
    assert.match(out.issues[1]?.message ?? "", /null/);
  });

  it("an article with every block and inline kind, well formed, passes (positive control)", () => {
    const out = emitBundle(withArticle(everyKind()));
    assert.deepEqual(out.issues, []);
    assert.ok(out.bundleJson && out.pointerJson);
  });

  it("the real compiled bundle passes, and emitBundle gives the build's own bytes", () => {
    const b = buildBody("A plain paragraph.");
    const out = emitBundle(accepted(b));
    assert.deepEqual(out.issues, []);
    assert.equal(out.bundleJson, b.bundleJson);
    assert.equal(out.pointerJson, b.pointerJson);
  });

  it("refuses a missing or wrong-typed field anywhere: steps, callouts, qa answers, transcripts, inlines", () => {
    type Case = [string, (a: Record<string, any>) => void, string, RegExp];
    const cases: Case[] = [
      ["quick answer text", (a) => (a.quickAnswer[0].v = 3), "quickAnswer[0].v", /string/],
      ["quick answer null", (a) => (a.quickAnswer[1] = null), "quickAnswer[1]", /null/],
      ["unknown inline", (a) => (a.body[0].c[0] = { t: "blink", v: "x" }), "body[0].c[0]", /unknown inline kind "blink"/],
      ["em without c", (a) => delete a.body[0].c[1].c, "body[0].c[1].c", /list/],
      ["link external", (a) => (a.body[0].c[2].external = "yes"), "body[0].c[2].external", /true or false/],
      ["link href", (a) => (a.body[0].c[2].href = null), "body[0].c[2].href", /string/],
      ["h2 id", (a) => delete a.body[1].id, "body[1].id", /string/],
      ["list item", (a) => (a.body[2].items[1] = "one"), "body[2].items[1]", /list/],
      ["article slug", (a) => (a.body[2].items[1][0].slug = 7), "body[2].items[1][0].slug", /string/],
      ["term", (a) => delete a.body[3].items[0][0].term, "body[3].items[0][0].term", /string/],
      ["step title", (a) => delete a.body[4].items[0].title, "body[4].items[0].title", /string/],
      ["step body block", (a) => (a.body[4].items[0].body[0] = { t: "video" }), "body[4].items[0].body[0]", /unknown block kind "video"/],
      ["step shotId", (a) => (a.body[4].items[0].shotId = 1), "body[4].items[0].shotId", /string/],
      ["step goTo", (a) => (a.body[4].items[0].goTo = { path: "/x" }), "body[4].items[0].goTo.guide", /string/],
      ["step null", (a) => (a.body[4].items[1] = null), "body[4].items[1]", /null/],
      ["callout kind", (a) => (a.body[5].kind = "warning"), "body[5].kind", /callout kind/],
      ["callout title", (a) => (a.body[5].title = 5), "body[5].title", /string/],
      ["callout content", (a) => (a.body[6].c = [null]), "body[6].c[0]", /null/],
      ["qa answer", (a) => (a.body[7].a[0] = { t: "p", c: "Because." }), "body[7].a[0].c", /list/],
      ["qa question", (a) => delete a.body[7].q, "body[7].q", /list/],
      ["figure imageId", (a) => (a.body[8].imageId = 2), "body[8].imageId", /string/],
      ["figure caption", (a) => (a.body[8].caption = [null]), "body[8].caption[0]", /null/],
      ["transcript", (a) => (a.video.transcript[0] = { t: "p" }), "video.transcript[0].c", /list/],
      ["video", (a) => (a.video = { status: "ready", src: "x", captions: "y", durationSeconds: 3, chapters: [] }), "video.transcript", /list/],
      // R-111 point 3: the running time is a whole number above 0; chapters start at 0, increase, end before the video.
      ["video durationSeconds 0", (a) => (a.video.durationSeconds = 0), "video.durationSeconds", /whole number of seconds above 0/],
      ["video durationSeconds 2.5", (a) => (a.video.durationSeconds = 2.5), "video.durationSeconds", /whole number/],
      ["video durationSeconds missing", (a) => delete a.video.durationSeconds, "video.durationSeconds", /missing/],
      ["video chapters missing", (a) => delete a.video.chapters, "video.chapters", /list/],
      ["video chapters out of order", (a) => (a.video.chapters[1].startSeconds = 0), "video.chapters[1].startSeconds", /in order/],
      ["video first chapter not 0", (a) => (a.video.chapters[0].startSeconds = 1), "video.chapters[0].startSeconds", /in order/],
      ["video chapter at the end", (a) => (a.video.chapters[1].startSeconds = 30), "video.chapters[1].startSeconds", /before the end/],
      ["video chapter id twice", (a) => (a.video.chapters[1].id = "open-it"), "video.chapters[1].id", /duplicate/],
      ["video status", (a) => (a.video = { status: "soon" }), "video", /coming-soon/],
      ["body not a list", (a) => (a.body = {}), "body", /list/],
      ["video poster (HA-180)", (a) => (a.video.poster = 42), "video.poster", /42 where a string belongs/],
      ["video phone (R-208)", (a) => (a.video.phone = "x"), "video.phone", /"x" where \{ src, poster, width, height \} belongs/],
      ["video phone src", (a) => delete a.video.phone.src, "video.phone.src", /string/],
      ["video phone poster", (a) => delete a.video.phone.poster, "video.phone.poster", /string/],
      ["video phone width", (a) => (a.video.phone.width = 0), "video.phone.width", /whole number above 0/],
      ["video phone height", (a) => (a.video.phone.height = "1350"), "video.phone.height", /whole number above 0/],
    ];
    for (const [name, mutate, path, message] of cases) {
      const a = everyKind() as Record<string, any>;
      mutate(a);
      const out = emitBundle(withArticle(a));
      assert.equal(out.bundleJson, null, name);
      assert.deepEqual(out.issues.map((i) => i.path), [path], name);
      assert.equal(out.issues[0]?.rule, "output", name);
      assert.match(out.issues[0]?.message ?? "", message, name);
    }
  });
});

describe("HA-180: a ready video's poster is a string when present", () => {
  it("a string poster passes; an omitted one passes (the every-kind control above); 42 is refused (the table above)", () => {
    const b = accepted(buildBody("A plain paragraph."));
    const a = b.articles[0] as unknown as Record<string, unknown>;
    a.video = { status: "ready", src: "https://example.com/v.mp4", captions: "https://example.com/v.vtt", poster: "https://example.com/p.jpg", transcript: [], durationSeconds: 5, chapters: [] };
    const out = emitBundle(b);
    assert.deepEqual(out.issues, []);
    assert.match(out.bundleJson ?? "", /"poster":"https:\/\/example\.com\/p\.jpg"/);
  });
});

describe("HA-183: a compiler fault is the named output refusal, never a throw (the walk runs before search and every reader)", () => {
  /** The real compiler with one fault: `fault` corrupts the compiled body of the article. */
  const faulty = (fault: (body: HelpBlock[]) => void): Compiler => ({
    ...COMPILER,
    body: (text, ctx) => {
      const body = COMPILER.body(text, ctx);
      if (ctx.lineOffset > 0) fault(body); // the article body (the transcript compiles with lineOffset 0)
      return body;
    },
  });
  const steps = ':::step{title="Open the page"}\nPress the page in the menu.\n:::\n\n:::step{title="Press Save"}\nIt saves by itself.\n:::';
  const run = (compiler: Compiler) =>
    buildApp(fixture({ articles: { "save-your-widget": article({ body: steps }) } }), "pathfinder-pro", { today: TODAY, git: GIT, compiler });

  it("control: the same article with the real compiler builds with 0 refusals", () => {
    accepted(run(COMPILER));
  });

  it("body.push(null) after compileBody (the auditor's injection): one output refusal naming body[n]; nothing is written", () => {
    let n = -1;
    const b = run(faulty((body) => {
      n = body.length;
      body.push(null as unknown as HelpBlock);
    }));
    assert.ok(n > 0);
    assert.deepEqual(b.issues.map((i) => [i.file, i.rule]), [["articles/pathfinder-pro/save-your-widget.md", "output"]]);
    assert.match(b.issues[0]?.message ?? "", new RegExp(`the build emitted body\\[${n}\\]: null`));
    assert.equal(b.bundle, null);
    assert.equal(b.bundleJson, null);
    assert.equal(b.pointerJson, null);
  });

  it("a null step inside a steps block (search reads step titles): named, not a throw", () => {
    let at = "";
    const b = run(faulty((body) => {
      const i = body.findIndex((x) => x.t === "steps");
      const blk = body[i];
      if (blk?.t !== "steps") return;
      blk.items[0] = null as unknown as (typeof blk.items)[number];
      at = `body[${i}].items[0]`;
    }));
    assert.ok(at, "the fixture has a steps block");
    assert.deepEqual(b.issues.map((i) => i.rule), ["output"]);
    assert.ok(b.issues[0]?.message.includes(`the build emitted ${at}: null`), b.issues[0]?.message);
    assert.equal(b.bundle, null);
  });
});
