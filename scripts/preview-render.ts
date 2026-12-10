/**
 * The preview's server render (P-8). esbuild bundles this file (React, react-dom/server, the published rello-ui
 * components and scripts/preview-app.ts) into one CommonJS module that scripts/preview-core.ts loads, so `next/link`
 * can be aliased to scripts/preview-next-link.ts the same way as in the browser bundle.
 */
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import type { HelpBundle, HelpSearchHit } from "../src/types.js";
import { PreviewRoot } from "./preview-app.js";
import type { PreviewPageData } from "./preview-page.js";

export function renderPreview(bundle: HelpBundle, data: PreviewPageData, search: (query: string) => HelpSearchHit[]): string {
  return renderToString(createElement(PreviewRoot, { bundle, data, search }));
}
