/**
 * @rello-platform/help-content — root entry: the canonical help types and the content schema.
 * Pure: no file system, no network, no React (server- and browser-safe). Also `articlesForPath` / `normalizeRoute`
 * ("Help for this page"). Other entries: `./search` (createHelpSearch, browser) and `./server` (createHelpLoader).
 */
export * from "./types.js";
export * from "./schema.js";
export { articlesForPath, normalizeRoute } from "./routes.js";
//# sourceMappingURL=index.d.ts.map