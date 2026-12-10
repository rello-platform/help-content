import type { HelpBundle, HelpSearchFn } from "./types.js";
/** A search over one app's bundle. Create it once per bundle (it loads the index), then call it per query. */
export declare function createHelpSearch(bundle: Pick<HelpBundle, "app" | "search">): HelpSearchFn;
//# sourceMappingURL=search.d.ts.map