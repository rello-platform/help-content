// The R2 layout and cache headers of platform spec §4.3, in ONE place. The Worker (worker/index.ts) serves these
// paths and scripts/publish-ci.mjs writes them, so the two can't disagree on a key or a Cache-Control value.
// Plain ESM with JSDoc so both a Node script (publish-ci.mjs) and the Worker bundle can import it.

/** The R2 bucket (B-1 / R-17: created in account 714dcfa0). The Worker's binding points at the same name in wrangler.jsonc. */
export const BUCKET = "rello-help-content";

/** Cache-Control per path kind (spec §4.3 table). */
export const CACHE = Object.freeze({
  /** `/<app>/v/<commit>/bundle.json`: written once per commit. */
  bundle: "public, max-age=31536000, immutable",
  /** `/<app>/img/<sha8>.webp`: content-addressed. */
  image: "public, max-age=31536000, immutable",
  /** `/<app>/current.json`: the pointer, moved last. */
  pointer: "public, max-age=30, must-revalidate",
  /** `/health`, and every error response. */
  none: "no-store",
  /** `/<app>/img/index.json`: publish-ci's own list of uploaded images. Not served by the Worker. */
  imageIndex: "no-store",
});

export const CONTENT_TYPE = Object.freeze({
  json: "application/json; charset=utf-8",
  webp: "image/webp",
});

/** An app key as it appears in a path: lowercase words joined by single hyphens (APP_SLUGS shape). */
export const APP_KEY = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** A full commit SHA. Bundles are keyed by the 40-hex commit the build names. */
export const COMMIT = /^[0-9a-f]{40}$/;
/** An image name: the first 8 hex of the picture's sha256 (scripts/build.ts readManifest). */
export const SHA8 = /^[0-9a-f]{8}$/;

/** @param {string} app */
export const pointerKey = (app) => `${app}/current.json`;
/** @param {string} app @param {string} commit */
export const bundleKey = (app, commit) => `${app}/v/${commit}/bundle.json`;
/** @param {string} app @param {string} sha8 */
export const imageKey = (app, sha8) => `${app}/img/${sha8}.webp`;
/** @param {string} app */
export const imageIndexKey = (app) => `${app}/img/index.json`;
