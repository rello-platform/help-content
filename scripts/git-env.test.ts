/**
 * A push from a linked worktree hands the hook's tests `GIT_DIR` of the real repository (prompt 409). Here the
 * repository they are handed is a throwaway one: nothing about it may change.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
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

// HA-1641: a git that answers the question with success but without the two names that did the damage.
for (const [name, answer] of [
  ["echoes the option it doesn't know", "--local-env-vars"],
  ["answers nothing", ""],
  ["leaves GIT_INDEX_FILE out", "GIT_DIR\nGIT_WORK_TREE"],
] as const) {
  test(`withoutGitLocation hands out nothing when git ${name}`, () => {
    const bin = mkdtempSync(join(tmpdir(), "help-git-env-bin-"));
    try {
      writeFileSync(join(bin, "git"), `#!/bin/sh\nprintf '%s\\n' '${answer}'\n`, { mode: 0o755 });
      const run = `const m = await import(${JSON.stringify(new URL("./git-env.mjs", import.meta.url).href)});
        m.withoutGitLocation({ GIT_DIR: "x", GIT_INDEX_FILE: "y" }); console.log("handed out");`;
      const r = spawnSync(process.execPath, ["--input-type=module", "-e", run], {
        env: { ...withoutGitLocation(), PATH: `${bin}${delimiter}${process.env.PATH}` },
        encoding: "utf8",
      });
      assert.equal(r.stdout, "", "an environment was handed out on a list that can't be trusted");
      assert.notEqual(r.status, 0);
      assert.match(r.stderr, /git rev-parse --local-env-vars did not list GIT_/);
    } finally {
      rmSync(bin, { recursive: true, force: true });
    }
  });
}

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

// HA-1640: the line check above knows only some spellings. So every file that can start a program is listed here, with
// what it may start, and a new one is added on purpose.
const STARTERS: Record<string, "helper" | "own folder" | "no git"> = {
  "scripts/build.ts": "helper",
  "scripts/consumer-test.mjs": "helper",
  "scripts/content.test.ts": "own folder", // reads this repository's core.hooksPath
  "scripts/git-env.mjs": "helper",
  "scripts/git-env.test.ts": "helper",
  "scripts/publish-ci.mjs": "helper",
  "scripts/publish-ci.test.ts": "helper",
  "scripts/publish-race.test.ts": "helper",
  "scripts/reach-core.ts": "helper",
  "scripts/reach.test.ts": "helper",
  "scripts/record-core.ts": "no git", // ffmpeg
  "scripts/state-masks.test.ts": "no git", // node
  "scripts/strict-test.mjs": "own folder", // runs this repository's own suites
  "scripts/strict-test.test.ts": "no git", // node
  "test/fake-build.mjs": "helper",
  "test/pause-wrangler.mjs": "no git",
  "test/record.test.ts": "no git", // ffmpeg
  "test/shoot-extra-origin.test.ts": "no git", // openssl
};

const IMPORTS_CHILD_PROCESS = /(?:\bfrom\s*|\brequire\(\s*|\bimport\(\s*|\bimport\s+)["'](?:node:)?child_process["']/;

/** Does a string in the code (a comment doesn't count) run git, npm or npx: "git", 'npm', "cd x && git status"? */
function namesGit(path: string, source: string): boolean {
  let found = false;
  const walk = (node: ts.Node): void => {
    if ((ts.isStringLiteralLike(node) || ts.isTemplateHead(node)) && /(?:^|[\s;&|(])(?:git|npm|npx)(?![a-z])/.test(node.text)) found = true;
    ts.forEachChild(node, walk);
  };
  walk(ts.createSourceFile(path, source, ts.ScriptTarget.Latest, false));
  return found;
}

/** Why a file may not start programs as it stands, or null. */
function startRefusal(path: string, source: string): string | null {
  if (!IMPORTS_CHILD_PROCESS.test(source)) return null;
  const kind = STARTERS[path];
  if (!kind) return `${path}: imports child_process and isn't in STARTERS (scripts/git-env.test.ts)`;
  if (kind === "helper" && !source.includes("withoutGitLocation")) return `${path}: starts git or npm without withoutGitLocation`;
  if (kind === "no git" && namesGit(path, source)) return `${path}: now names git or npm; use withoutGitLocation and list it as "helper"`;
  return null;
}

test("every file that imports child_process is listed, and one that starts git or npm names the helper", () => {
  const seen: string[] = [];
  const refused: string[] = [];
  for (const folder of ["scripts", "test", "src", "worker"]) {
    for (const name of readdirSync(join(ROOT, folder), { recursive: true, encoding: "utf8" })) {
      if (!/\.(?:[cm]?[jt]s|[jt]sx)$/.test(name)) continue;
      const path = `${folder}/${name.replaceAll("\\", "/")}`;
      const source = readFileSync(join(ROOT, path), "utf8");
      if (IMPORTS_CHILD_PROCESS.test(source)) seen.push(path);
      const why = startRefusal(path, source);
      if (why) refused.push(why);
    }
  }
  assert.deepEqual(refused, []);
  assert.deepEqual(seen.sort(), Object.keys(STARTERS).sort(), "the control: the walk finds every listed file");
});

// AUDIT 56's seventeen lines, each as a new file with the import it needs to run.
const AUDIT_56: [string, string][] = [
  ...[
    `execFileSync("git", args, { cwd })`,
    `execFile("npm", args, { cwd })`,
    `spawn("npx", args, { cwd })`,
    `spawnSync("git", args, { cwd })`,
    `exec("git status", { cwd })`,
    `execSync("npm test", { cwd })`,
    `fork("npm-cli.js", args, { cwd })`,
    `spawn("sh", ["-c","git status"], { cwd })`,
    `run("git", args, { cwd })`,
    `spawn(cmd, args, { cwd })`,
    `spawn(tool, args, { cwd })`,
    `spawn('git', args, { cwd })`,
    `spawnSync(ctx.build.cmd, args, { cwd })`,
    `const alias = spawn; alias("git", args, { cwd })`,
    `spawn("git", args, { cwd, env: withoutGitLocation(), ...opts })`,
  ].map((code): [string, string] => ["scripts/probe.ts", code]),
  ["scripts/probe.js", `spawn("git", args, { cwd })`],
  ["src/probe.ts", `spawn("git", args, { cwd })`],
];

test("a new file that starts programs is refused however it spells the start, and so is git in a listed file that had none", () => {
  assert.equal(AUDIT_56.length, 17);
  for (const [path, code] of AUDIT_56) {
    assert.match(startRefusal(path, `import * as cp from "node:child_process";\n${code}\n`) ?? "", /isn't in STARTERS/, code);
  }
  for (const load of [`const cp = require("child_process")`, `const cp = await import('node:child_process')`, `import "node:child_process"`]) {
    assert.match(startRefusal("test/probe.mjs", load) ?? "", /isn't in STARTERS/, load);
  }
  const ffmpeg = `import { spawn } from "node:child_process";\nspawn("ffmpeg", []);\n`;
  for (const code of [`exec("git status")`, `spawn('git', a)`, `spawn("sh", ["-c", "cd x && git status"])`, "exec(`git -C ${dir} status`)", `fork("npm-cli.js")`]) {
    assert.match(startRefusal("scripts/record-core.ts", `${ffmpeg}${code}\n`) ?? "", /now names git or npm/, code);
  }
  assert.match(startRefusal("scripts/build.ts", ffmpeg) ?? "", /without withoutGitLocation/);
  // The controls that stay silent: git in a comment, and a file that starts nothing.
  assert.equal(startRefusal("scripts/record-core.ts", `${ffmpeg}// the hook runs \`git status\`, npm test\n`), null);
  assert.equal(startRefusal("scripts/probe.ts", `const word = "git status";\n`), null);
});
