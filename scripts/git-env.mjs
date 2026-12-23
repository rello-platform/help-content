/**
 * The environment for a git (or anything that starts git, like npm) that works in ANOTHER folder than this repo.
 *
 * Git gives a hook in a linked worktree `GIT_DIR` (a commit hook gets `GIT_INDEX_FILE` too) naming the real
 * repository, and they beat `cwd` and `-C`: a test's `git init` / `add` / `commit` in its temporary folder then lands
 * on the real branch. So every such start takes its environment from here (scripts/git-env.test.ts).
 */
import { execFileSync } from "node:child_process";

// These two carry `git -c` settings, not a place; a build machine may pass its sign-in that way, so they stay.
const CARRIES_SETTINGS = new Set(["GIT_CONFIG_PARAMETERS", "GIT_CONFIG_COUNT"]);

/** @type {string[] | undefined} */
let names;

/** Git's own list of the variables that say where the repository is. */
function locationVars() {
  if (names) return names;
  const listed = execFileSync("git", ["rev-parse", "--local-env-vars"], { encoding: "utf8" }).split("\n");
  // A git that doesn't know the option can echo it back and succeed (HA-1641): a list without these two protects nothing.
  const missing = ["GIT_DIR", "GIT_INDEX_FILE"].filter((n) => !listed.includes(n));
  if (missing.length > 0) {
    throw new Error(
      `git rev-parse --local-env-vars did not list ${missing.join(" or ")}, so git can't safely be started in another folder. Check which git is first on PATH.`,
    );
  }
  names = listed.filter((n) => n !== "" && !CARRIES_SETTINGS.has(n));
  return names;
}

/**
 * A copy of `env` without git's location variables. `env` itself is not changed.
 *
 * @param {Record<string, string | undefined>} [env]
 * @returns {Record<string, string | undefined>}
 */
export function withoutGitLocation(env = process.env) {
  const out = { ...env };
  for (const n of locationVars()) delete out[n];
  return out;
}
