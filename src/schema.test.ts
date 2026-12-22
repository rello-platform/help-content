/**
 * Schema refusals (platform spec §4.1, §6 P-1). Every refusal has a positive control beside it: the same input minus
 * the defect passes, so a test can't go green because the validator refuses everything.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  validateAppConfig,
  validateFrontMatter,
  validateGlossaryFile,
  validateHelpEvent,
  validateLibrary,
  validateSynonymsFile,
  validateTopicsFile,
  validateGoTo,
  type FrontMatterContext,
  type HelpLibrary,
  type SchemaIssue,
} from "./schema.js";
import type { HelpAppConfig, HelpArticleFrontMatter } from "./types.js";

/** The app file as YAML gives it: an app with no roles leaves the key out. */
const APP_FILE = {
  app: "pathfinder-pro",
  name: "PathfinderPro",
  helpTitle: "PathfinderPro Help",
  otherBrandsAllowed: [],
  plans: {
    signature: { name: "Signature", onSale: true },
    rates: { name: "Rates", onSale: true },
    full: { name: "Full PathfinderPro", onSale: false },
  },
};

const APP: HelpAppConfig = { ...APP_FILE, roles: [], screens: [] };

/** The shape v0.7.1 published: a caller that builds its own config has neither key (HA-1139). */
const OLD_SHAPE: HelpAppConfig = APP_FILE;
const OLD_FRONT: HelpArticleFrontMatter = {
  title: "Put your rates on your website", type: "how-to", topic: "rates", plans: ["rates"], routes: ["/dashboard/rate-widget"],
  audience: "everyone", lastChecked: "2026-12-09", checkedAt: "f2fc9ff5cb", quickAnswer: "Open Rate Widget.", path: [], shots: [],
  video: "coming-soon", related: [], shortLink: null,
};

const CTX: FrontMatterContext = { app: APP, topicKeys: new Set(["rates", "plan-billing"]), today: "2026-12-09" };

/** A valid how-to front matter; each test changes one thing. */
function fm(over: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    title: "Put your rates on your website",
    type: "how-to",
    topic: "rates",
    plans: ["rates"],
    routes: ["/dashboard/rate-widget"],
    audience: "everyone",
    lastChecked: "2026-12-09",
    checkedAt: "f2fc9ff5cb",
    quickAnswer: "Open your account menu and choose **Rate Widget**. Press **Copy code** and paste it into your website.",
    path: ["Your name", "Rate Widget", "Copy code"],
    shots: [{ id: "pfp.account-menu.open", standIn: true }],
    video: "coming-soon",
    related: [],
    ...over,
  };
}

function refused(issues: SchemaIssue[], pathPart: string, message: RegExp): void {
  const hit = issues.find((i) => i.path.startsWith(pathPart) && message.test(i.message));
  assert.ok(hit, `expected an issue at "${pathPart}" matching ${message}; got ${JSON.stringify(issues)}`);
}

function frontIssues(over: Record<string, unknown>): SchemaIssue[] {
  const r = validateFrontMatter(fm(over), "articles/pathfinder-pro/x.md", CTX);
  return r.ok ? [] : r.issues;
}

function library(articles: { slug: string; front?: Record<string, unknown> }[], extra: Partial<HelpLibrary> = {}): HelpLibrary {
  return {
    app: APP,
    topics: { app: "pathfinder-pro", topics: [{ key: "rates", title: "Rates", blurb: "Your lenders", order: 1, featured: [] }] },
    glossary: { app: "pathfinder-pro", terms: [] },
    synonyms: [],
    articles: articles.map((a) => {
      const r = validateFrontMatter(fm(a.front), `articles/pathfinder-pro/${a.slug}.md`, CTX);
      if (!r.ok) throw new Error(`fixture front matter invalid: ${JSON.stringify(r.issues)}`);
      return { file: `articles/pathfinder-pro/${a.slug}.md`, slug: a.slug, frontMatter: r.value };
    }),
    ...extra,
  };
}

describe("front matter: the P-1 refusals", () => {
  it("accepts the valid how-to (positive control)", () => {
    const r = validateFrontMatter(fm(), "articles/pathfinder-pro/x.md", CTX);
    assert.ok(r.ok, JSON.stringify(r.ok ? [] : r.issues));
    const v: HelpArticleFrontMatter = r.value;
    assert.deepEqual(v.related, []);
    assert.equal(v.shortLink, null);
  });

  it("refuses an unknown front-matter key", () => {
    refused(frontIssues({ colour: "blue" }), "colour", /unknown key/);
  });

  it("refuses a wrong type (type: guide)", () => {
    refused(frontIssues({ type: "guide" }), "type", /one of/);
  });

  it("refuses a how-to with no routes", () => {
    refused(frontIssues({ routes: [] }), "routes", /at least one route/);
    // An explainer may have none.
    assert.deepEqual(frontIssues({ type: "explainer", routes: [], video: null }), []);
  });

  it("refuses an article whose plans are all off sale", () => {
    refused(frontIssues({ plans: ["full"] }), "plans", /on sale/);
    assert.deepEqual(frontIssues({ plans: ["full", "rates"] }), []);
  });

  it("refuses a plan key the app does not have", () => {
    refused(frontIssues({ plans: ["starter"] }), "plans[0]", /not a plan/);
    assert.deepEqual(frontIssues({ plans: ["all"] }), []);
  });

  it("refuses a plan named like something every object has (HA-1141): only the app file's own keys are plans", () => {
    for (const name of ["constructor", "valueOf", "toString", "hasOwnProperty"]) {
      refused(frontIssues({ plans: [name] }), "plans[0]", /is not a plan/);
      refused(frontIssues({ plans: ["rates", name] }), "plans[1]", /is not a plan/);
      assert.equal(frontIssues({ plans: [name] }).length, 1, "it is not a plan, so nothing is said about its sale");
    }
  });

  it("validates a config in v0.7.1's shape, with no roles and no screens, as v0.7.1 did (HA-1139)", () => {
    const front = (over: Record<string, unknown>) => validateFrontMatter(fm(over), "articles/pathfinder-pro/x.md", { ...CTX, app: OLD_SHAPE });
    const plain = front({});
    assert.ok(plain.ok, JSON.stringify(plain.ok ? [] : plain.issues));
    const anyPage = front({ routes: ["/anything", "/dashboard/settings?tab=billing"] });
    assert.ok(anyPage.ok, "no screens listed = no page is checked");
    const role = front({ roles: ["lo-owner"] });
    refused(role.ok ? [] : role.issues, "roles[0]", /not a role/);
    const lib = library([{ slug: "rate-widget" }], { app: OLD_SHAPE });
    assert.deepEqual(validateLibrary({ ...lib, articles: [{ file: "articles/pathfinder-pro/rate-widget.md", slug: "rate-widget", frontMatter: OLD_FRONT }] }), []);
  });
});

// ─── R-121 point 1: an app whose plans are all still off sale ────────────────────────────────────────────────────

const PRE_SALE: HelpAppConfig = {
  ...APP,
  plans: { signature: { name: "Signature", onSale: false }, rates: { name: "Rates", onSale: false } },
};

describe("on sale: an app with no plan on sale yet passes, an app with one is checked as before (R-121)", () => {
  const plansOf = (app: HelpAppConfig, plans: string[]): SchemaIssue[] => {
    const r = validateFrontMatter(fm({ plans }), "articles/pathfinder-pro/x.md", { ...CTX, app });
    return r.ok ? [] : r.issues;
  };
  const config = (plans: Record<string, unknown>) => validateAppConfig({ ...APP_FILE, plans }, "apps/pathfinder-pro.yaml");

  it("accepts an app file whose plans are all off sale, and keeps each plan marked off sale", () => {
    const r = config(PRE_SALE.plans);
    assert.ok(r.ok, JSON.stringify(r.ok ? [] : r.issues));
    assert.deepEqual(Object.values(r.value.plans).map((p) => p.onSale), [false, false]);
  });

  it("accepts an article naming only off-sale plans in that app", () => {
    assert.deepEqual(plansOf(PRE_SALE, ["rates"]), []);
    assert.deepEqual(plansOf(PRE_SALE, ["rates", "signature"]), []);
  });

  it("refuses the same article once one plan of the app is on sale", () => {
    const oneOnSale: HelpAppConfig = { ...PRE_SALE, plans: { ...PRE_SALE.plans, signature: { name: "Signature", onSale: true } } };
    refused(plansOf(oneOnSale, ["rates"]), "plans", /only plans that are not on sale/);
    assert.deepEqual(plansOf(oneOnSale, ["rates", "signature"]), []);
  });

  it("still refuses an unknown plan, no plan and a plan with no onSale in an app with none on sale", () => {
    refused(plansOf(PRE_SALE, ["starter"]), "plans[0]", /not a plan/);
    refused(plansOf(PRE_SALE, ["constructor"]), "plans[0]", /not a plan/);
    refused(plansOf(PRE_SALE, []), "plans", /at least one plan/);
    const none = config({});
    refused(none.ok ? [] : none.issues, "plans", /at least one plan/);
    const unsaid = config({ rates: { name: "Rates" } });
    refused(unsaid.ok ? [] : unsaid.issues, "plans.rates.onSale", /true or false/);
  });
});

// ─── The app's screens: a route no page answers ──────────────────────────────────────────────────────────────────

describe("screens: an app that lists its pages has every article route held to them", () => {
  const config = (screens: unknown) => validateAppConfig({ ...APP_FILE, ...(screens === undefined ? {} : { screens }) }, "apps/pathfinder-pro.yaml");
  const front = (screens: unknown, routes: string[]): SchemaIssue[] => {
    const app = config(screens);
    assert.ok(app.ok, JSON.stringify(app.ok ? [] : app.issues));
    const r = validateFrontMatter(fm({ routes }), "articles/pathfinder-pro/x.md", { ...CTX, app: app.value });
    return r.ok ? [] : r.issues;
  };

  it("accepts a listed page, with or without a tab, and refuses any other at its place in the list", () => {
    assert.deepEqual(front(["/mlo", "/leads"], ["/mlo", "/leads?tab=home-insight"]), []);
    refused(front(["/mlo", "/leads"], ["/mlo", "/dashboard"]), "routes[1]", /"\/dashboard" is not a page listed under screens in apps\/pathfinder-pro\.yaml/);
    refused(front(["/leads"], ["/leads/invites"]), "routes[0]", /not a page listed/);
  });

  it("checks nothing when the app lists no screens", () => {
    assert.deepEqual(front(undefined, ["/anything"]), []);
  });

  it("refuses a screen list that is empty, repeated, or holds something that is no plain page path", () => {
    const issues = (v: unknown) => {
      const r = config(v);
      return r.ok ? [] : r.issues;
    };
    refused(issues([]), "screens", /at least one page/);
    refused(issues(["/mlo", "/mlo"]), "screens[1]", /repeated|duplicate/);
    refused(issues(["mlo"]), "screens[0]", /not an app path/);
    refused(issues(["/leads?tab=home-insight"]), "screens[0]", /without its tab/);
  });
});

// ─── R-121 point 3: who an article is for ────────────────────────────────────────────────────────────────────────

const ROLES = [
  { key: "lo-owner" },
  { key: "broker-owner", alsoReads: ["lo-owner"] },
  { key: "agent-owner" },
];

describe("roles: the app declares them, an article may name them (R-121)", () => {
  const config = (roles: unknown) => {
    const r = validateAppConfig({ ...APP_FILE, roles }, "apps/pathfinder-pro.yaml");
    return r.ok ? { issues: [] as SchemaIssue[], roles: r.value.roles } : { issues: r.issues, roles: null };
  };
  const declared = config(ROLES).roles ?? [];
  const front = (roles: unknown, app: HelpAppConfig = { ...APP, roles: declared }) =>
    validateFrontMatter(fm(roles === undefined ? {} : { roles }), "articles/pathfinder-pro/x.md", { ...CTX, app });
  const frontRoleIssues = (roles: unknown, app?: HelpAppConfig): SchemaIssue[] => {
    const r = front(roles, app);
    return r.ok ? [] : r.issues;
  };

  it("reads declared roles in order, and an app that declares none has none", () => {
    assert.deepEqual(config(ROLES), {
      issues: [],
      roles: [
        { key: "lo-owner", alsoReads: [] },
        { key: "broker-owner", alsoReads: ["lo-owner"] },
        { key: "agent-owner", alsoReads: [] },
      ],
    });
    assert.deepEqual(config(undefined), { issues: [], roles: [] });
  });

  it("refuses a role list that is empty, repeated, misspelled or has an unknown key", () => {
    refused(config([]).issues, "roles", /at least one role/);
    refused(config("lo-owner").issues, "roles", /must be a list/);
    refused(config(null).issues, "roles", /must be a list/);
    refused(config([{ key: "lo-owner" }, { key: "lo-owner" }]).issues, "roles[1].key", /duplicate role "lo-owner"/);
    refused(config([{ key: "LO Owner" }]).issues, "roles[0].key", /lowercase-hyphenated/);
    refused(config([{ key: "lo-owner", sees: ["x"] }]).issues, "roles[0].sees", /unknown key/);
    refused(config(["lo-owner"]).issues, "roles[0]", /must be \{ key, alsoReads\? \}/);
  });

  it("refuses alsoReads that names itself, an undeclared role, or a role that has its own alsoReads", () => {
    refused(config([{ key: "lo-owner", alsoReads: ["lo-owner"] }]).issues, "roles[0].alsoReads[0]", /itself/);
    refused(config([{ key: "lo-owner", alsoReads: ["boss"] }]).issues, "roles[0].alsoReads[0]", /not a role/);
    refused(
      config([...ROLES, { key: "admin", alsoReads: ["broker-owner"] }]).issues,
      "roles[3].alsoReads[0]",
      /has its own alsoReads/,
    );
  });

  it("keeps an article's roles; none named means everyone", () => {
    const named = front(["lo-owner"]);
    assert.ok(named.ok);
    assert.deepEqual(named.value.roles, ["lo-owner"]);
    const everyone = front(undefined);
    assert.ok(everyone.ok);
    assert.deepEqual(everyone.value.roles, []);
  });

  it("refuses a role the app doesn't declare, and any role in an app that declares none", () => {
    refused(frontRoleIssues(["lo-owner", "lo-invited"]), "roles[1]", /"lo-invited" is not a role in apps\/pathfinder-pro.yaml/);
    refused(frontRoleIssues(["lo-owner"], APP), "roles[0]", /not a role/);
  });

  it("refuses an empty or blank role list: leaving roles out is how an article says everyone", () => {
    refused(frontRoleIssues([]), "roles", /leave roles out/);
    refused(frontRoleIssues(null), "roles", /must be a list/);
  });

  it("refuses listing a role beside the one it already reads with", () => {
    refused(frontRoleIssues(["lo-owner", "broker-owner"]), "roles[1]", /already reads what "lo-owner" reads/);
    assert.deepEqual(frontRoleIssues(["broker-owner"]), []);
    assert.deepEqual(frontRoleIssues(["lo-owner", "agent-owner"]), []);
  });
});

describe("front matter: field rules", () => {
  it("refuses a how-to title that does not start with a verb", () => {
    refused(frontIssues({ title: "Your rates on your website" }), "title", /verb/);
  });

  it("refuses a title outside 8–90 characters", () => {
    refused(frontIssues({ title: "Add it" }), "title", /8–90/);
  });

  it("refuses a route that is not an app path", () => {
    refused(frontIssues({ routes: ["dashboard/rates"] }), "routes[0]", /app path/);
    refused(frontIssues({ routes: ["/dashboard/rates?view=x"] }), "routes[0]", /app path/);
    assert.deepEqual(frontIssues({ routes: ["/dashboard/settings?tab=billing", "/dashboard/loan-programs/[slug]"] }), []);
  });

  it("refuses a duplicate route", () => {
    refused(frontIssues({ routes: ["/dashboard/rates", "/dashboard/rates"] }), "routes[1]", /duplicate/);
  });

  it("refuses a topic that topics/<app>.yaml does not list", () => {
    refused(frontIssues({ topic: "billing" }), "topic", /not a topic/);
  });

  it("refuses a quick answer over 60 words", () => {
    refused(frontIssues({ quickAnswer: Array.from({ length: 61 }, () => "word").join(" ") }), "quickAnswer", /60 words/);
  });

  it("refuses checkedAt that is not a commit SHA", () => {
    refused(frontIssues({ checkedAt: "main" }), "checkedAt", /SHA/);
  });

  it("refuses a lastChecked date in the future or not a date", () => {
    refused(frontIssues({ lastChecked: "2026-12-10" }), "lastChecked", /future/);
    refused(frontIssues({ lastChecked: "2026-02-30" }), "lastChecked", /date/);
  });

  it("refuses a marker outside the picture and a box without a size", () => {
    refused(frontIssues({ shots: [{ id: "pfp.a.b", markers: [{ kind: "circle", x: 1.2, y: 0.5 }] }] }), "shots[0].markers[0].x", /0 to 1/);
    refused(frontIssues({ shots: [{ id: "pfp.a.b", markers: [{ kind: "box", x: 0.1, y: 0.1 }] }] }), "shots[0].markers[0]", /w and h/);
    refused(frontIssues({ shots: [{ id: "pfp.a.b", markers: [{ kind: "box", x: 0.8, y: 0.1, w: 0.3, h: 0.1 }] }] }), "shots[0].markers[0]", /inside the picture/);
    assert.deepEqual(frontIssues({ shots: [{ id: "pfp.a.b", markers: [{ n: 1, kind: "circle", x: 0.5, y: 0.5 }, { kind: "box", x: 0.1, y: 0.1, w: 0.2, h: 0.2 }] }] }), []);
  });

  it("refuses a duplicate shot id and a bad shot id", () => {
    refused(frontIssues({ shots: [{ id: "pfp.a.b" }, { id: "pfp.a.b" }] }), "shots[1].id", /duplicate/);
    refused(frontIssues({ shots: [{ id: "Bad Id" }] }), "shots[0].id", /shot id/);
  });

  it("refuses a how-to without a video slot, and (R-111) a video named by a link instead of a file in videos/<app>/", () => {
    refused(frontIssues({ video: undefined }), "video", /how-to/);
    refused(frontIssues({ video: { src: "https://x.test/v.mp4", captions: "c.vtt", chapters: [] } }), "video.src", /must be a file name in videos\/<app>\/ ending \.mp4/);
    refused(frontIssues({ video: { src: "v.mp4", captions: "c.vtt", transcript: "Words.", chapters: [] } }), "video.transcript", /unknown key "transcript"/);
    assert.deepEqual(frontIssues({ video: { src: "v.mp4", captions: "c.vtt", poster: "p.webp", chapters: [{ id: "a", title: "A", startSeconds: 0 }] } }), []);
  });

  it("refuses more than 6 related articles and a bad shortLink", () => {
    refused(frontIssues({ related: ["a1", "a2", "a3", "a4", "a5", "a6", "a7"] }), "related", /0–6/);
    refused(frontIssues({ shortLink: "X!" }), "shortLink", /short link/);
  });
});

describe("library: refusals across files", () => {
  it("accepts two articles that relate to each other (positive control)", () => {
    const issues = validateLibrary(library([
      { slug: "add-a-lender", front: { title: "Add a lender to your rates", related: ["copy-todays-rates"] } },
      { slug: "copy-todays-rates", front: { title: "Copy today's rates into an email", related: ["add-a-lender"] } },
    ]));
    assert.deepEqual(issues, []);
  });

  it("refuses a duplicate slug", () => {
    const issues = validateLibrary(library([{ slug: "add-a-lender" }, { slug: "add-a-lender" }]));
    refused(issues, "slug", /duplicate slug/);
  });

  it("refuses a slug that is not lowercase-hyphenated", () => {
    refused(validateLibrary(library([{ slug: "Add_A_Lender" }])), "slug", /slug/);
  });

  it("refuses a related slug that does not exist, and an article relating to itself", () => {
    refused(validateLibrary(library([{ slug: "add-a-lender", front: { related: ["no-such-article"] } }])), "related[0]", /no article/);
    refused(validateLibrary(library([{ slug: "add-a-lender", front: { related: ["add-a-lender"] } }])), "related[0]", /itself/);
  });

  it("refuses a duplicate shortLink", () => {
    const issues = validateLibrary(library([
      { slug: "add-a-lender", front: { shortLink: "lenders" } },
      { slug: "copy-todays-rates", front: { title: "Copy today's rates into an email", shortLink: "lenders" } },
    ]));
    refused(issues, "shortLink", /duplicate short link/);
  });

  it("refuses a featured or seeAlso slug that does not exist", () => {
    const lib = library([{ slug: "add-a-lender" }]);
    const topic = lib.topics.topics[0];
    assert.ok(topic);
    topic.featured = ["no-such-article"];
    lib.glossary.terms = [{ term: "Par", meaning: "The rate closest to zero points.", aliases: [], seeAlso: "nope" }];
    const issues = validateLibrary(lib);
    refused(issues, "topics[0].featured[0]", /no article/);
    refused(issues, "terms[0].seeAlso", /no article/);
  });

  it("refuses a topics, glossary or synonyms file for another app", () => {
    const lib = library([{ slug: "add-a-lender" }]);
    lib.glossary = { app: "home-ready", terms: [] };
    refused(validateLibrary(lib), "app", /pathfinder-pro/);
  });
});

describe("app, topics, glossary and synonyms files", () => {
  it("accepts the app config (positive control) and refuses an app slug the platform does not have", () => {
    assert.ok(validateAppConfig(APP_FILE, "apps/pathfinder-pro.yaml").ok);
    const r = validateAppConfig({ ...APP_FILE, app: "pathfinder" }, "apps/pathfinder.yaml");
    assert.ok(!r.ok);
    refused(r.issues, "app", /APP_SLUGS/);
  });

  it("refuses the reserved plan key 'all' and an app file named for another app", () => {
    const r = validateAppConfig({ ...APP_FILE, plans: { all: { name: "All", onSale: true } } }, "apps/pathfinder-pro.yaml");
    assert.ok(!r.ok);
    refused(r.issues, "plans.all", /reserved/);
    const r2 = validateAppConfig(APP_FILE, "apps/home-ready.yaml");
    assert.ok(!r2.ok);
    refused(r2.issues, "app", /file name/);
  });

  it("refuses a support name or address in the app file (support is PLATFORM_BRAND's, R-15)", () => {
    const r = validateAppConfig({ ...APP_FILE, supportName: "PathfinderPro Support", supportEmail: "support@pathfinder-pro.app" }, "apps/pathfinder-pro.yaml");
    assert.ok(!r.ok);
    refused(r.issues, "supportName", /PLATFORM_BRAND/);
    refused(r.issues, "supportEmail", /PLATFORM_BRAND/);
  });

  it("refuses duplicate topic keys", () => {
    const t = { key: "rates", title: "Rates", blurb: "Your lenders", order: 1, featured: [] };
    const r = validateTopicsFile({ app: "pathfinder-pro", topics: [t, { ...t, order: 2 }] }, "topics/pathfinder-pro.yaml");
    assert.ok(!r.ok);
    refused(r.issues, "topics[1].key", /duplicate/);
  });

  it("refuses a glossary meaning over 30 words and a term that repeats another term or alias", () => {
    const long = Array.from({ length: 31 }, () => "w").join(" ");
    const r = validateGlossaryFile({ app: "pathfinder-pro", terms: [{ term: "Par", meaning: long }] }, "glossary/pathfinder-pro.yaml");
    assert.ok(!r.ok);
    refused(r.issues, "terms[0].meaning", /30 words/);
    const r2 = validateGlossaryFile({ app: "pathfinder-pro", terms: [{ term: "Lender-paid (LPC)", meaning: "x", aliases: ["LPC"] }, { term: "lpc", meaning: "y" }] }, "glossary/pathfinder-pro.yaml");
    assert.ok(!r2.ok);
    refused(r2.issues, "terms[1].term", /repeats/);
  });

  it("refuses a synonym with no words and a key that is not lowercase", () => {
    const r = validateSynonymsFile({ app: "pathfinder-pro", synonyms: { "website rates": [], Comp: ["lender-paid"] } }, "synonyms/pathfinder-pro.yaml");
    assert.ok(!r.ok);
    refused(r.issues, "synonyms.website rates", /at least one/);
    refused(r.issues, "synonyms.Comp", /lowercase/);
    assert.ok(validateSynonymsFile({ synonyms: { "sign in": ["log in"] } }, "synonyms/_shared.yaml").ok);
  });

  it("refuses a synonym word with outer spaces (HA-41), and keeps an inner space", () => {
    const r = validateSynonymsFile({ synonyms: { "sign in": [" log in ", "log on"] } }, "synonyms/_shared.yaml");
    assert.ok(!r.ok);
    refused(r.issues, "synonyms.sign in[0]", /outer spaces/);
    assert.equal(r.issues.length, 1, JSON.stringify(r.issues));
    assert.ok(validateSynonymsFile({ synonyms: { "sign in": ["log in"] } }, "synonyms/_shared.yaml").ok);
  });
});

describe("glossary aliases (DISCOVERED-HELP-CONTENT-GLOSSARY-ALIAS-OUTER-SPACES-261209)", () => {
  it("refuses an alias with outer spaces, and keeps one with an inner space", () => {
    const r = validateGlossaryFile({ app: "pathfinder-pro", terms: [{ term: "Lender-paid (LPC)", meaning: "x", aliases: [" LPC ", "lender paid"] }] }, "glossary/pathfinder-pro.yaml");
    assert.ok(!r.ok);
    refused(r.issues, "terms[0].aliases[0]", /outer spaces/);
    assert.equal(r.issues.length, 1, JSON.stringify(r.issues));
    assert.ok(validateGlossaryFile({ app: "pathfinder-pro", terms: [{ term: "Lender-paid (LPC)", meaning: "x", aliases: ["LPC", "lender paid"] }] }, "glossary/pathfinder-pro.yaml").ok);
  });
});

describe("a step's goTo (R-19)", () => {
  it("accepts an app route and a lowercase-hyphen guide key", () => {
    const r = validateGoTo({ path: "/dashboard/rate-widget", guide: "rate-widget-new" }, "articles/pathfinder-pro/a.md", "step");
    assert.ok(r.ok, JSON.stringify(r));
    assert.deepEqual(r.ok && r.value, { path: "/dashboard/rate-widget", guide: "rate-widget-new" });
    assert.ok(validateGoTo({ path: "/dashboard/settings?tab=billing", guide: "billing" }, "f", "step").ok);
  });

  const goToIssues = (raw: unknown): SchemaIssue[] => {
    const r = validateGoTo(raw, "f", "step");
    return r.ok ? [] : r.issues;
  };

  // R-41: PathfinderPro's real data-guide keys are "<kind>:<value>" (PFP src/lib/setup-guide/keys.ts:15-43 @ 3648dc36:
  // "menu", "nav:<page>", "nav:locked:<seam>", "tab:<tab>", "row:<stepId>", "section:<stepId>"). R-19: help uses them as
  // they are, never a second list.
  it("accepts PathfinderPro's real colon keys (section:, tab:, nav:, nav:locked:, row:) and the bare menu key", () => {
    for (const guide of ["section:sample-borrower", "section:rate-assumptions", "tab:quotes", "tab:billing", "nav:home", "nav:locked:rate-widget", "row:identity", "menu"]) {
      const r = validateGoTo({ path: "/dashboard/rates", guide }, "f", "step");
      assert.ok(r.ok, `${guide}: ${JSON.stringify(r)}`);
      assert.equal(r.ok && r.value.guide, guide);
    }
  });

  it('refuses a leading, trailing or doubled ":", and ":" next to "-"', () => {
    for (const guide of [":lenders", "section:", "section::lenders", "section:-lenders", "section-:lenders", ":", "Section:lenders", "section:Lenders", "section: lenders"]) {
      refused(goToIssues({ path: "/dashboard/rates", guide }), "step.goTo.guide", /lowercase-hyphen/);
    }
  });

  it("refuses a path that is not an app route, a guide that is not lowercase-hyphen, and one without the other", () => {
    refused(goToIssues({ path: "dashboard/rates", guide: "rates" }), "step.goTo.path", /app path/);
    refused(goToIssues({ path: "https://evil.example/x", guide: "rates" }), "step.goTo.path", /app path/);
    refused(goToIssues({ path: "/dashboard/rates", guide: "Rate_Widget" }), "step.goTo.guide", /lowercase-hyphen/);
    refused(goToIssues({ path: "/dashboard/rates" }), "step.goTo.guide", /required/);
    refused(goToIssues({ guide: "rates" }), "step.goTo.path", /required/);
    refused(goToIssues({ path: "/dashboard/rates", guide: "rates", extra: 1 }), "step.goTo.extra", /unknown/);
  });
});

describe("help events (R-10; PFP validates its POST body with this)", () => {
  const ok = { kind: "helpful", app: "pathfinder-pro", slug: "add-a-lender", helpful: false, note: "how to add Wix", bundleCommit: "f2fc9ff5cb0123456789abcdef0123456789abcd", clientEventId: "evt-00001" };

  it("accepts a feedback event and a search miss (positive controls)", () => {
    assert.ok(validateHelpEvent(ok).ok);
    assert.ok(validateHelpEvent({ kind: "search-zero", app: "pathfinder-pro", query: "wix embed", surface: "bubble", bundleCommit: "f2fc9ff5cb0123456789abcdef0123456789abcd", clientEventId: "evt-00002" }).ok);
  });

  it("refuses a note over 1000 characters, an uppercase or long query, and a bad commit", () => {
    const r = validateHelpEvent({ ...ok, note: "x".repeat(1001) });
    assert.ok(!r.ok);
    refused(r.issues, "note", /1000/);
    const q = validateHelpEvent({ kind: "search-zero", app: "pathfinder-pro", query: "Wix", surface: "bubble", bundleCommit: "f2fc9ff5cb0123456789abcdef0123456789abcd", clientEventId: "evt-00003" });
    assert.ok(!q.ok);
    refused(q.issues, "query", /lowercase/);
    const c = validateHelpEvent({ ...ok, bundleCommit: "zzz" });
    assert.ok(!c.ok);
    refused(c.issues, "bundleCommit", /SHA/);
  });

  it("refuses an unknown key and an unknown kind", () => {
    const r = validateHelpEvent({ ...ok, extra: 1 });
    assert.ok(!r.ok);
    refused(r.issues, "extra", /unknown key/);
    const k = validateHelpEvent({ ...ok, kind: "view" });
    assert.ok(!k.ok);
    refused(k.issues, "kind", /one of/);
  });
});
