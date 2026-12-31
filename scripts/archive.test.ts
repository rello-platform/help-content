/**
 * R-204: npm installs this package from GitHub's archive of a tag, before package.json's `files` list counts for anything. The
 * help pictures and videos stay out of that archive (.gitattributes, export-ignore), and everything an app loads stays in it.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { withoutGitLocation } from "./git-env.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const git = (args: string[], input?: Buffer): Buffer => execFileSync("git", args, { cwd: ROOT, env: withoutGitLocation(), input, maxBuffer: 1024 * 1024 * 1024, stdio: ["pipe", "pipe", "pipe"] });

/** Every file in the commit's archive, as `git archive` writes it with the attributes in the working tree. */
function archived(): string[] {
  const tar = git(["archive", "--worktree-attributes", "--format=tar", "HEAD"]);
  return execFileSync("tar", ["-tf", "-"], { input: tar, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }).split("\n").filter((f) => f !== "" && !f.endsWith("/"));
}
const tracked = git(["ls-tree", "-r", "--name-only", "-z", "HEAD"]).toString("utf8").split("\0").filter(Boolean);
const isMedia = (f: string) => f.startsWith("images/") || f.startsWith("videos/");

describe("the archive an app installs from (R-204)", () => {
  it("has none of the help pictures and videos, and every other file", () => {
    assert.ok(tracked.some((f) => f.startsWith("images/")) && tracked.some((f) => f.startsWith("videos/")), "the repository itself has pictures and videos");
    assert.deepEqual(archived().sort(), tracked.filter((f) => !isMedia(f)).sort());
  });

  it("nothing the package ships is a picture or a video from those folders", () => {
    const files = (JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as { files: string[] }).files;
    assert.deepEqual(files.filter((f) => /^\/?(\.\/)?(images|videos)\b/.test(f)), []);
  });
});
