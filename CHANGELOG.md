# Changelog

## 0.3.0 (P-4: loader, search and routes)

- **`./server`: `createHelpLoader({ appSlug, baseUrl, fetch?, now?, freshMs?, timeoutMs? })`** (spec §4.4, R-4).
  `appSlug` must be in `APP_SLUGS` (else it throws); `baseUrl` must be `https:` or `http://localhost` (a trailing
  slash is stripped; a missing or unusable one gives `unavailable` / `invalid` with no fetch). One module-level cache
  keyed `baseUrl|appSlug`; a check is reused for `freshMs` (60 000), good or failed; single-flight; `current.json` with
  `If-None-Match`, `cache: "no-store"` and a `timeoutMs` (3 000) timeout per request; the bundle is fetched only for a
  new commit and swapped in only after its sha256, `app`, `schemaVersion` and `commit` check out. Returns `ok`,
  `stale` (the last good bundle plus the failure) or `unavailable`; never an empty bundle. `console.error` once per
  change of state. Throws on import in a browser.
- **`./search`: `createHelpSearch(bundle)`** returns `(query) => HelpSearchResult`: the trimmed query, under 2
  characters → `[]` with reason `"too-short"`; cut to 100 characters; AND, then OR; at most 8 hits. Reasons
  `"ok" | "no-match" | "too-short" | "unavailable"` (an unreadable index, logged once). Browser-safe.
- **Root: `articlesForPath(bundle, pathname, search?)` and `normalizeRoute(pathname)`**: query, hash and trailing
  slash stripped; `[name]` segments; a literal segment beats `[name]` as in Next.js routing; `?tab=` patterns only
  through `search`, listed first; route-map order; an unknown path → `[]`. Root runtime exports 27 → 29.
- New types in `src/types.ts`: `HelpLoaderOptions`, `HelpLoader`, `HelpSearchReason`, `HelpSearchResult`,
  `HelpSearchFn`, `HelpRouteSearch`.
- `minisearch` (7.2.0, exact) moves from `devDependencies` to `dependencies`: `./search` loads it at runtime.

## 0.2.0 (P-2: content build)

- `npm run build -- --all` writes a deterministic `dist/<app>/{bundle,current}.json` with the brand, link, banned-word,
  reading-level and shot refusals, the MiniSearch index and the route map. `validateMarkers` exported (27 exports).

## 0.1.0 (P-1: schema, types, first content)

- The canonical help types (`src/types.ts`), the content schema (`src/schema.ts`), pathfinder-pro's app, topics,
  glossary and synonyms, and the first article.
