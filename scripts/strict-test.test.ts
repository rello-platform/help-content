/**
 * scripts/strict-test.mjs (the pre-push hook's `npm test` wrapper) against the describe-throw case it exists for:
 * plain `tsx --test` exits 0 there, the wrapper refuses.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const TSX = join(ROOT, "node_modules/.bin/tsx");
// A child started inside a test run inherits NODE_TEST_CONTEXT and reports in the runner's binary stream, not TAP.
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => k !== "NODE_TEST_CONTEXT"));
const run = (args: string[]) => spawnSync(args[0] ?? "", args.slice(1), { cwd: ROOT, encoding: "utf8", env });

describe("strict-test (the hook's not-ok refusal)", () => {
  it("the describe-throw case: plain tsx --test exits 0 (the hole), strict-test exits 1 and names the suite", () => {
    const plain = run([TSX, "--test", "scripts/fixtures/describe-throws.ts"]);
    assert.equal(plain.status, 0, "control: the hole is real on this Node (if this fails, Node changed; keep the wrapper)");
    assert.match(plain.stdout, /^not ok \d+ - a suite whose setup throws at registration/m);
    assert.match(plain.stdout, /^# fail 0$/m);
    const strict = run([process.execPath, "scripts/strict-test.mjs", TSX, "--test", "scripts/fixtures/describe-throws.ts"]);
    assert.equal(strict.status, 1);
    assert.match(strict.stderr, /exited 0 but printed 1 "not ok" line\(s\); refusing/);
    assert.match(strict.stderr, /not ok \d+ - a suite whose setup throws at registration/);
  });

  it("a passing run exits 0 (positive control)", () => {
    const strict = run([process.execPath, "scripts/strict-test.mjs", TSX, "--test", "scripts/fixtures/all-pass.ts"]);
    assert.equal(strict.status, 0, strict.stderr);
  });

  it("a failing command's exit code passes through", () => {
    const strict = run([process.execPath, "scripts/strict-test.mjs", process.execPath, "-e", "process.exit(3)"]);
    assert.equal(strict.status, 3);
  });
});
