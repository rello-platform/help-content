#!/usr/bin/env node
/**
 * Refuses a release tag whose name disagrees with package.json "version" (rello-ui's check, same rule).
 * Consumers pin `github:rello-platform/help-content#vX.Y.Z` and resolve the TAG'S TREE, so the only moment that
 * protects them is before the tag exists: .husky/pre-push runs this on a tag push, and publish.yml runs it again as
 * a backstop for a tag made in the web UI.
 *
 * Usage: node scripts/check-version-tag.mjs <tag>   (or GITHUB_REF_NAME)
 * Exit 0 = agree · 1 = disagree · 2 = could not tell (never a pass).
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const tag = process.argv[2] ?? process.env.GITHUB_REF_NAME;
let version;
try {
  version = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "package.json"), "utf8")).version;
} catch (err) {
  console.error(`check-version-tag: could not read package.json: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(2);
}
if (!tag || !/^v\d+\.\d+\.\d+$/.test(tag)) {
  console.error(`check-version-tag: "${tag ?? ""}" is not a vX.Y.Z tag`);
  process.exit(2);
}
if (typeof version !== "string" || tag !== `v${version}`) {
  console.error(`check-version-tag: tag ${tag} disagrees with package.json version ${version}`);
  process.exit(1);
}
console.log(`check-version-tag: ${tag} = package.json ${version}`);
