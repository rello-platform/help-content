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
export declare function normalizeRoute(pathname: string): string;
/** The articles for the screen at `pathname` (plus `search` for `?tab=` routes), ordered; `[]` for an unknown path. */
export declare function articlesForPath(bundle: Pick<HelpBundle, "articles" | "routes">, pathname: string, search?: HelpRouteSearch): HelpArticle[];
/** Why `route` can't be used in this app, or null. The tab is not checked: only the page file is known. Internal: not exported from the package. */
export declare function unlistedScreen(route: string, app: Pick<HelpAppConfig, "app" | "screens">): string | null;
//# sourceMappingURL=routes.d.ts.map