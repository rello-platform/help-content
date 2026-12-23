/**
 * A push from a linked worktree hands the hook's tests `GIT_DIR` of the real repository (prompt 409). Here the
 * repository they are handed is a throwaway one: nothing about it may change.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { withoutGitLocation } from "./git-env.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

/** A repository with one commit and a settings file, made whatever environment this test itself was handed. */
function throwaway(): { dir: string; hostile: NodeJS.ProcessEnv; state: () => Record<string, string> } {
  const dir = mkdtempSync(join(tmpdir(), "help-git-env-"));
  const env = { ...withoutGitLocation(), GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" };
  const git = (...args: string[]) => execFileSync("git", args, { cwd: dir, env, encoding: "utf8" }).trim();
  git("init", "-q", "-b", "mine");
  writeFileSync(join(dir, "kept.txt"), "kept\n");
  git("add", "-A");
  git("-c", "user.name=m", "-c", "user.email=m@example.com", "commit", "-q", "-m", "mine");
  const gitDir = join(dir, ".git");
  return {
    dir,
    hostile: { ...process.env, GIT_DIR: gitDir, GIT_INDEX_FILE: join(gitDir, "index") },
    state: () => ({
      head: readFileSync(join(gitDir, "HEAD"), "utf8"),
      refs: git("for-each-ref", "--format=%(refname) %(objectname)"),
      index: readFileSync(join(gitDir, "index")).toString("base64"),
      config: readFileSync(join(gitDir, "config"), "utf8"),
    }),
  };
}

// The files whose tests start git in a folder of their own, in one inner run so they go side by side.
const GIT_STARTERS = ["publish-ci", "publish-race", "reach", "build"].map((f) => join("scripts", `${f}.test.ts`));

test("the tests that start git, handed another repository's GIT_DIR and GIT_INDEX_FILE, pass and leave it unchanged", () => {
  const t = throwaway();
  try {
    const before = t.state();
    const env = { ...t.hostile };
    delete env.NODE_TEST_CONTEXT; // or the inner run reports to this one instead of printing
    const r = spawnSync(process.execPath, ["--import", "tsx", "--test", ...GIT_STARTERS], {
      cwd: ROOT,
      env,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    });
    const failed = r.stdout.split("\n").filter((l) => /^\s*not ok\b/.test(l));
    assert.deepEqual(t.state(), before, "the repository named by GIT_DIR changed");
    assert.equal(r.status, 0, failed.slice(0, 10).join("\n") || r.stderr);
  } finally {
    rmSync(t.dir, { recursive: true, force: true });
  }
});

test("withoutGitLocation drops every location variable git lists and keeps the rest", () => {
  const listed = execFileSync("git", ["rev-parse", "--local-env-vars"], { encoding: "utf8" }).split("\n").filter(Boolean);
  assert.ok(listed.includes("GIT_DIR") && listed.includes("GIT_INDEX_FILE"), "the control: git lists the two that did the damage");
  const env: Record<string, string> = { ...Object.fromEntries(listed.map((n) => [n, "x"])), PATH: "/p", GIT_AUTHOR_NAME: "t" };
  assert.deepEqual(withoutGitLocation(env), {
    PATH: "/p",
    GIT_AUTHOR_NAME: "t",
    GIT_CONFIG_PARAMETERS: "x",
    GIT_CONFIG_COUNT: "x",
  });
  assert.equal(env.GIT_DIR, "x", "the given environment is not changed");
});

// A new start of git, or of npm, must show where its environment comes from: the helper, or a variable made by it.
test("every start of git or npm in scripts/ and test/ takes its environment from withoutGitLocation", () => {
  // Not in another folder: reads this repository's own setting; runs this repository's own suites.
  const OWN_FOLDER = [/"config", "--get", "core\.hooksPath"/, /= spawn\(cmd, args, \{ stdio: \["inherit"/];
  const starts: string[] = [];
  const bare: string[] = [];
  for (const folder of ["scripts", "test"]) {
    for (const name of readdirSync(join(ROOT, folder), { recursive: true, encoding: "utf8" })) {
      if (!/\.(ts|mjs)$/.test(name) || /git-env\.(test\.ts|mjs)$/.test(name)) continue;
      const source = readFileSync(join(ROOT, folder, name), "utf8");
      const lines = source.split("\n");
      lines.forEach((line, i) => {
        if (!/\b(?:execFileSync|execFile|spawnSync|spawn)\(\s*(?:"(?:git|npm|npx)"|cmd, args)/.test(line)) return;
        if (OWN_FOLDER.some((own) => own.test(line))) return;
        starts.push(`${folder}/${name}:${i + 1}`);
        const clean =
          /env: withoutGitLocation\(/.test(line) ||
          (/env: gitEnv\(/.test(line) && /const gitEnv = \(time: string\) => \(\{\s*\.\.\.withoutGitLocation\(\)/.test(source)) ||
          (/[{ ]env, /.test(line) && /const env = \{ \.\.\.withoutGitLocation\(\)/.test(source));
        if (!clean) bare.push(`${folder}/${name}:${i + 1}`);
      });
    }
  }
  assert.equal(starts.length >= 10, true, `the control: the scan finds the known starts (found ${starts.length}: ${starts.join(", ")})`);
  assert.deepEqual(bare, []);
});
