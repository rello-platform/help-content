/**
 * The preview's browser entry (P-8). Reads the page's data, fetches the bundle from the preview server (the only
 * host the page may reach; its Content-Security-Policy says so), and hydrates the server's HTML with the same
 * PreviewRoot, so search, glossary pop-ups, the lightbox and the tab's open/Back work as they do in the app.
 * When it is done it sets `data-preview-hydrated` on <html> (the browser test waits for it).
 */
import { createElement } from "react";
import { hydrateRoot } from "react-dom/client";
import { createHelpSearch } from "../src/search.js";
import type { HelpBundle } from "../src/types.js";
import { PreviewRoot } from "./preview-app.js";
import type { PreviewPageData } from "./preview-page.js";

function fail(what: string, err?: unknown): void {
  console.error("[help-preview]", what, err ?? "");
  document.documentElement.setAttribute("data-preview-hydrated", "failed");
}

async function main(): Promise<void> {
  const root = document.getElementById("root");
  const raw = document.getElementById("help-preview-data")?.textContent;
  if (!root || !raw) return fail("the page has no #root or no #help-preview-data");
  let data: PreviewPageData;
  try {
    data = JSON.parse(raw) as PreviewPageData;
  } catch (err) {
    return fail("the page data is not JSON", err);
  }
  const res = await fetch("/__preview/bundle.json", { cache: "no-store" });
  if (!res.ok) return fail(`GET /__preview/bundle.json answered ${res.status}; restart npm run preview`);
  const bundle = (await res.json()) as HelpBundle;
  const search = createHelpSearch(bundle);
  hydrateRoot(root, createElement(PreviewRoot, { bundle, data, search }), {
    onRecoverableError: (err) => console.error("[help-preview] hydration", err),
  });
  document.documentElement.setAttribute("data-preview-hydrated", "1");
}

main().catch((err: unknown) => fail("could not start", err));
