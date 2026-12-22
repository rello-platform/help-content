/**
 * "Help for this page" (platform spec §4.4 "Routes", R-6): which of a bundle's articles belong to the screen the
 * person is on. The bundle's route map (built from article front matter) is the one source; the app keeps no list.
 *
 * Pure, browser- and server-safe: no network, no file system, no dependency.
 *
 * Matching:
 *   - `pathname` loses its query, hash and trailing slash (`normalizeRoute`). A query inside `pathname` is never read.
 *   - A `[name]` pattern segment matches exactly one path segment.
 *   - A literal segment beats `[name]`, left to right, as Next.js routes a request: when `/x/new` and `/x/[id]` are both
 *     patterns, `/x/new` is the "new" page and `/x/[id]`'s articles don't belong to it. Only the most specific matching
 *     path wins.
 *   - `<path>?tab=<t>` matches only when the app passes `search` and its `tab` is `<t>`. Those articles come first, then
 *     the page's own. Each article appears once, in the route map's order (the build orders it by type, then title).
 *   - A path with no pattern gives `[]`: the HelpTab then shows search and "Browse the Help Center" (M3), never an error.
 */
import type { HelpAppConfig, HelpArticle, HelpBundle, HelpRouteSearch } from "./types.js";

/**
 * A pathname without query, hash, doubled or trailing slashes. `/` stays `/`. Anything that does not start with `/`
 * (a full URL, a relative path, a non-string) gives `""`, which matches no route.
 */
export function normalizeRoute(pathname: string): string {
  if (typeof pathname !== "string" || !pathname.startsWith("/")) return "";
  const cut = pathname.search(/[?#]/);
  const path = (cut === -1 ? pathname : pathname.slice(0, cut)).replace(/\/{2,}/g, "/");
  return path.length > 1 ? path.replace(/\/+$/, "") || "/" : path;
}

function tabOf(search: HelpRouteSearch | undefined): string | null {
  if (search === undefined || search === null) return null;
  if (typeof search === "string") return new URLSearchParams(search.startsWith("?") ? search.slice(1) : search).get("tab");
  return typeof search.get === "function" ? search.get("tab") : null;
}

const isParam = (segment: string): boolean => segment.length > 2 && segment.startsWith("[") && segment.endsWith("]");

/**
 * How specifically a pattern path matches `segments`: one rank per segment, 0 for a literal and 1 for `[name]`.
 * null when it doesn't match. Lower ranks, compared left to right, are more specific.
 */
function rank(patternPath: string, segments: string[]): number[] | null {
  const parts = patternPath === "/" ? [] : patternPath.slice(1).split("/");
  if (parts.length !== segments.length) return null;
  const out: number[] = [];
  for (let i = 0; i < parts.length; i += 1) {
    const p = parts[i] as string;
    const s = segments[i] as string;
    if (isParam(p)) {
      if (s.length === 0) return null;
      out.push(1);
    } else if (p === s) {
      out.push(0);
    } else {
      return null;
    }
  }
  return out;
}

function compareRank(a: number[], b: number[]): number {
  for (let i = 0; i < a.length; i += 1) {
    const d = (a[i] as number) - (b[i] as number);
    if (d !== 0) return d;
  }
  return 0;
}

/** The articles for the screen at `pathname` (plus `search` for `?tab=` routes), ordered; `[]` for an unknown path. */
export function articlesForPath(bundle: Pick<HelpBundle, "articles" | "routes">, pathname: string, search?: HelpRouteSearch): HelpArticle[] {
  const path = normalizeRoute(pathname);
  if (path === "" || !bundle || typeof bundle.routes !== "object" || bundle.routes === null || !Array.isArray(bundle.articles)) return [];
  const segments = path === "/" ? [] : path.slice(1).split("/");

  // Every pattern, split into its path and its tab; keep those whose path matches.
  const matches: { key: string; path: string; tab: string | null; rank: number[] }[] = [];
  for (const key of Object.keys(bundle.routes)) {
    const q = key.indexOf("?tab=");
    const patternPath = q === -1 ? key : key.slice(0, q);
    const r = rank(patternPath, segments);
    if (r) matches.push({ key, path: patternPath, tab: q === -1 ? null : key.slice(q + "?tab=".length), rank: r });
  }
  if (matches.length === 0) return [];

  // The most specific matching path is the page (Next.js: literal beats dynamic), whether or not its tab is open.
  const best = matches.reduce((a, b) => (compareRank(b.rank, a.rank) < 0 ? b : a));
  const tab = tabOf(search);
  const keys = [
    ...matches.filter((m) => compareRank(m.rank, best.rank) === 0 && m.tab !== null && m.tab === tab).map((m) => m.key),
    ...matches.filter((m) => compareRank(m.rank, best.rank) === 0 && m.tab === null).map((m) => m.key),
  ];

  const bySlug = new Map(bundle.articles.map((a) => [a.slug, a] as const));
  const seen = new Set<string>();
  const out: HelpArticle[] = [];
  for (const key of keys) {
    const list = bundle.routes[key];
    if (!Array.isArray(list)) continue;
    for (const slug of list) {
      const article = bySlug.get(slug);
      // A slug with no article can't come from the build (the map is made from the articles). It is left out rather
      // than thrown, so one bad entry never empties "Help for this page".
      if (!article || seen.has(slug)) continue;
      seen.add(slug);
      out.push(article);
    }
  }
  return out;
}

/** Why `route` can't be used in this app, or null. The tab is not checked: only the page file is known. Internal: not exported from the package. */
export function unlistedScreen(route: string, app: Pick<HelpAppConfig, "app" | "screens">): string | null {
  const page = route.split("?")[0] ?? route;
  const screens = app.screens ?? [];
  if (screens.length === 0 || screens.includes(page)) return null;
  return `"${page}" is not a page listed under screens in apps/${app.app}.yaml`;
}
