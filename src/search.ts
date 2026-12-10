/**
 * @rello-platform/help-content/search — `createHelpSearch(bundle)` (platform spec §4.4 "Search", §8).
 *
 * Runs in the browser: the app hands the bundle's `search` field to its client component. No network, no `node:`
 * import, no env. It loads the MiniSearch index the build serialized (src/build/search.ts), with the options stored
 * beside it, so the reader searches exactly the way the build indexed.
 *
 *   - The query is trimmed. Under 2 characters (counted as characters, so one emoji is one) → `[]`, reason "too-short".
 *   - A longer query is cut to 100 characters (a pasted paragraph), then searched with AND; when AND finds nothing,
 *     with OR. At most 8 hits, best first.
 *   - Searched and found nothing → reason "no-match". An index that can't be read → every query gives `[]` with
 *     reason "unavailable", logged once per search instance. The two are never the same value (`unknown-is-not-absent`).
 */
import MiniSearch, { type AsPlainObject, type SearchResult } from "minisearch";
import type { HelpBundle, HelpSearchFn, HelpSearchHit, HelpSearchReason, HelpSearchResult } from "./types.js";

const MIN_CHARS = 2;
const MAX_CHARS = 100;
const MAX_HITS = 8;

function result(hits: HelpSearchHit[], reason: HelpSearchReason): HelpSearchResult {
  return Object.assign(hits, { reason });
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isStringList = (v: unknown): v is string[] => Array.isArray(v) && v.every((s) => typeof s === "string");

function hit(r: SearchResult): HelpSearchHit {
  return {
    slug: typeof r.slug === "string" ? r.slug : String(r.id),
    title: typeof r.title === "string" ? r.title : "",
    topic: typeof r.topic === "string" ? r.topic : "",
    score: r.score,
    matchedTerms: [...r.terms],
  };
}

/** A search over one app's bundle. Create it once per bundle (it loads the index), then call it per query. */
export function createHelpSearch(bundle: Pick<HelpBundle, "app" | "search">): HelpSearchFn {
  const app = isObject(bundle) && typeof bundle.app === "string" ? bundle.app : "(unknown app)";
  let index: MiniSearch | null = null;
  let searchOptions: { prefix: boolean; fuzzy: number; boost: Record<string, number> } | null = null;
  let logged = false;

  const fail = (detail: string, err?: unknown): void => {
    index = null;
    if (logged) return;
    logged = true;
    console.error("[help-search]", app, detail, err instanceof Error ? err.message : err ?? "");
  };

  try {
    const s: unknown = isObject(bundle) ? bundle.search : undefined;
    const o: unknown = isObject(s) ? s.options : undefined;
    const so: unknown = isObject(o) ? o.searchOptions : undefined;
    if (!isObject(s) || !isObject(o) || !isObject(so) || !isObject(s.index)) {
      fail("the bundle has no search index and options");
    } else if (o.idField !== "slug" || !isStringList(o.fields) || !isStringList(o.storeFields)) {
      fail("the search options are not the build's (idField, fields, storeFields)");
    } else if (typeof so.prefix !== "boolean" || typeof so.fuzzy !== "number" || !isObject(so.boost)) {
      fail("the search options are not the build's (prefix, fuzzy, boost)");
    } else {
      index = MiniSearch.loadJS(s.index as unknown as AsPlainObject, { idField: o.idField, fields: o.fields, storeFields: o.storeFields });
      searchOptions = { prefix: so.prefix, fuzzy: so.fuzzy, boost: so.boost as Record<string, number> };
    }
  } catch (err) {
    fail("the search index could not be loaded", err);
  }

  return (query: string): HelpSearchResult => {
    if (!index || !searchOptions) return result([], "unavailable");
    const chars = [...(typeof query === "string" ? query.trim() : "")];
    if (chars.length < MIN_CHARS) return result([], "too-short");
    const q = chars.slice(0, MAX_CHARS).join("").trim();
    try {
      let found = index.search(q, { ...searchOptions, combineWith: "AND" });
      if (found.length === 0) found = index.search(q, { ...searchOptions, combineWith: "OR" });
      const hits = found.slice(0, MAX_HITS).map(hit);
      return result(hits, hits.length > 0 ? "ok" : "no-match");
    } catch (err) {
      fail("the search index failed on a query", err);
      return result([], "unavailable");
    }
  };
}
