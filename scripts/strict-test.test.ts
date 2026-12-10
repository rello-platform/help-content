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

  it("HA-181: a suite NAME containing # TODO (escaped by Node as \\#) is no directive: strict-test exits 1", () => {
    const plain = run([TSX, "--test", "scripts/fixtures/describe-throws-todo-name.ts"]);
    assert.equal(plain.status, 0, "control: the hole is real on this Node");
    assert.match(plain.stdout, /^not ok \d+ - a suite whose setup throws \\# TODO later$/m);
    assert.doesNotMatch(plain.stdout, /never registers/);
    const strict = run([process.execPath, "scripts/strict-test.mjs", TSX, "--test", "scripts/fixtures/describe-throws-todo-name.ts"]);
    assert.equal(strict.status, 1, strict.stderr);
    assert.match(strict.stderr, /not ok \d+ - a suite whose setup throws \\# TODO later/);
  });

  it("HA-181: only an unescaped # TODO / # SKIP directive (any case, then whitespace or end of line) is excepted", () => {
    const cases: [string, number][] = [
      ["not ok 1 - pending # TODO later", 0],
      ["not ok 1 - pending # TODO", 0],
      ["not ok 1 - pending #TODO", 0],
      ["not ok 1 - pending # todo later", 0],
      ["not ok 1 - pending # Skip not on this OS", 0],
      ["  not ok 2 - nested # SKIP", 0],
      ["not ok 1 - a\\\\ # TODO", 0], // an escaped backslash, then a real directive
      ["not ok 1 - name \\# TODO later", 1], // Node's escaped # in a name
      ["not ok 1 - a\\\\\\# TODO", 1], // an escaped backslash, then an escaped #
      ["not ok 1 - pending # TODOLIST", 1],
      ["not ok 1 - pending # SKIPPED", 1],
      ["not ok 1 - pending # later TODO", 1],
      ["not ok 1 - a # b # TODO", 1], // the directive is only what follows the FIRST unescaped #
      ["not ok 1 - plain", 1],
      ["ok 1 - fine # TODO", 0],
    ];
    for (const [line, want] of cases) {
      const strict = run([process.execPath, "scripts/strict-test.mjs", process.execPath, "-e", `console.log(${JSON.stringify(line)})`]);
      assert.equal(strict.status, want, `${line} → ${strict.stderr}`);
    }
  });

  it("HA-182: one line buffer per stream: unterminated stdout, then a not-ok line on stderr, refuses", () => {
    const child = "process.stdout.write('ordinary output'); setTimeout(() => process.stderr.write('not ok 1 - lost suite\\n'), 100);";
    const plain = run([process.execPath, "-e", child]);
    assert.equal(plain.status, 0, "control: the child itself exits 0");
    const strict = run([process.execPath, "scripts/strict-test.mjs", process.execPath, "-e", child]);
    assert.equal(strict.status, 1, strict.stderr);
    assert.match(strict.stderr, /refusing:\n {2}not ok 1 - lost suite/);
    // And the other way round: unterminated stderr, then not-ok on stdout; and an unterminated not-ok at close.
    const swapped = "process.stderr.write('ordinary output'); setTimeout(() => process.stdout.write('not ok 1 - lost suite\\n'), 100);";
    assert.equal(run([process.execPath, "scripts/strict-test.mjs", process.execPath, "-e", swapped]).status, 1);
    const tails = "process.stdout.write('ordinary'); process.stderr.write('not ok 1 - unterminated');";
    assert.equal(run([process.execPath, "scripts/strict-test.mjs", process.execPath, "-e", tails]).status, 1);
  });

  it("a failing command's exit code passes through", () => {
    const strict = run([process.execPath, "scripts/strict-test.mjs", process.execPath, "-e", "process.exit(3)"]);
    assert.equal(strict.status, 3);
  });
});
