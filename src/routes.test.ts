/**
 * P-4 route tests: "Help for this page" (platform spec §4.4 "Routes", R-6). The route map is the bundle's; the
 * matcher strips the query, hash and trailing slash, matches `[name]` segments the way Next.js routes (a literal
 * segment beats a dynamic one), and reads `?tab=` only from the `search` argument.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { articlesForPath, normalizeRoute } from "./routes.js";
import type { HelpArticle, HelpBundle } from "./types.js";

function art(slug: string): HelpArticle {
  return {
    slug, title: slug, type: "how-to", topic: "rates", plans: ["rates"], routes: [], audience: "everyone", lastChecked: "2026-12-09",
    checkedAt: "f2fc9ff5cb", readMinutes: 1, updatedAt: "2026-12-09T00:00:00.000Z", quickAnswer: [], path: [], body: [], video: null,
    related: [], shortLink: null,
  };
}

const ROUTES: Record<string, string[]> = {
  // The build orders each list by type, then title; the matcher keeps that order.
  "/dashboard/rate-widget": ["put-your-rates-on-your-website", "change-your-widget-colors", "why-is-my-widget-blank"],
  "/dashboard/loan-programs/[slug]": ["edit-a-loan-program"],
  "/dashboard/loan-programs/new": ["create-a-loan-program"],
  "/dashboard/leads/[leadId]/notes/[noteId]": ["edit-a-note"],
  "/dashboard/settings": ["change-your-plan", "settings-overview"],
  "/dashboard/settings?tab=billing": ["update-your-card", "change-your-plan"],
  "/dashboard/settings?tab=team": ["invite-a-loan-officer"],
  "/dashboard/reports/[id]?tab=export": ["export-a-report"],
  "/dashboard/ghost": ["missing-from-articles", "settings-overview"],
};
const SLUGS = [...new Set(Object.values(ROUTES).flat())].filter((s) => s !== "missing-from-articles");
const BUNDLE: Pick<HelpBundle, "articles" | "routes"> = { articles: SLUGS.map(art), routes: ROUTES };

const slugs = (pathname: string, search?: Parameters<typeof articlesForPath>[2]): string[] =>
  articlesForPath(BUNDLE, pathname, search).map((a) => a.slug);

describe("articlesForPath", () => {
  it("an exact path returns that route's articles in the route map's order, as HelpArticle objects", () => {
    const got = articlesForPath(BUNDLE, "/dashboard/rate-widget");
    assert.deepEqual(got.map((a) => a.slug), ["put-your-rates-on-your-website", "change-your-widget-colors", "why-is-my-widget-blank"]);
    assert.equal(got[0]?.title, "put-your-rates-on-your-website");
  });

  it("strips a trailing slash, the query and the hash", () => {
    const want = ["put-your-rates-on-your-website", "change-your-widget-colors", "why-is-my-widget-blank"];
    assert.deepEqual(slugs("/dashboard/rate-widget/"), want);
    assert.deepEqual(slugs("/dashboard/rate-widget?ref=menu"), want);
    assert.deepEqual(slugs("/dashboard/rate-widget/#step-2"), want);
  });

  it("[name] matches any one segment", () => {
    assert.deepEqual(slugs("/dashboard/loan-programs/fha-30-year"), ["edit-a-loan-program"]);
    assert.deepEqual(slugs("/dashboard/leads/cl9x/notes/42/"), ["edit-a-note"]);
  });

  it("[name] matches exactly one segment: not zero, not two", () => {
    assert.deepEqual(slugs("/dashboard/loan-programs"), []);
    assert.deepEqual(slugs("/dashboard/loan-programs/fha/30"), []);
    assert.deepEqual(slugs("/dashboard/leads/cl9x/notes"), []);
  });

  it("a literal segment beats [name], as Next.js routes it: /loan-programs/new is the new page, not a program", () => {
    assert.deepEqual(slugs("/dashboard/loan-programs/new"), ["create-a-loan-program"]);
  });

  it("?tab= patterns match only through the search argument, first, then the page's own, each slug once", () => {
    const billing = ["update-your-card", "change-your-plan", "settings-overview"];
    assert.deepEqual(slugs("/dashboard/settings", "?tab=billing"), billing);
    assert.deepEqual(slugs("/dashboard/settings", "tab=billing"), billing);
    assert.deepEqual(slugs("/dashboard/settings/", new URLSearchParams({ tab: "billing", other: "x" })), billing);
    assert.deepEqual(slugs("/dashboard/settings", "?tab=team"), ["invite-a-loan-officer", "change-your-plan", "settings-overview"]);
  });

  it("?tab= without the search argument, or with another tab: only the page's own articles", () => {
    const own = ["change-your-plan", "settings-overview"];
    assert.deepEqual(slugs("/dashboard/settings"), own);
    assert.deepEqual(slugs("/dashboard/settings?tab=billing"), own, "a query inside pathname is stripped, never read");
    assert.deepEqual(slugs("/dashboard/settings", "?tab=nope"), own);
    assert.deepEqual(slugs("/dashboard/settings", ""), own);
  });

  it("?tab= on a [name] route", () => {
    assert.deepEqual(slugs("/dashboard/reports/r-17", "?tab=export"), ["export-a-report"]);
    assert.deepEqual(slugs("/dashboard/reports/r-17"), []);
  });

  it("an unknown path returns [] (the HelpTab then shows search and Browse, never an error)", () => {
    for (const p of ["/dashboard/nowhere", "/", "", "dashboard/rate-widget", "/Dashboard/rate-widget", "/dashboard/rate-widget-x"]) {
      assert.deepEqual(slugs(p), [], JSON.stringify(p));
    }
    assert.deepEqual(articlesForPath({ articles: [], routes: {} }, "/dashboard/rate-widget"), []);
  });

  it("a slug in the route map with no article is left out; the rest still show", () => {
    assert.deepEqual(slugs("/dashboard/ghost"), ["settings-overview"]);
  });
});

describe("normalizeRoute", () => {
  it("strips query, hash and trailing slashes; collapses doubled slashes; keeps the root", () => {
    assert.equal(normalizeRoute("/dashboard/rates/"), "/dashboard/rates");
    assert.equal(normalizeRoute("/dashboard//rates///"), "/dashboard/rates");
    assert.equal(normalizeRoute("/dashboard/rates?tab=x#y"), "/dashboard/rates");
    assert.equal(normalizeRoute("/"), "/");
    assert.equal(normalizeRoute("/?x=1"), "/");
  });

  it("anything that isn't a path gives \"\"", () => {
    assert.equal(normalizeRoute(""), "");
    assert.equal(normalizeRoute("dashboard/rates"), "");
    assert.equal(normalizeRoute("https://example.test/dashboard"), "");
    assert.equal(normalizeRoute(undefined as unknown as string), "");
  });
});
