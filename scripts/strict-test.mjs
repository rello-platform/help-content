#!/usr/bin/env node
/**
 * `node scripts/strict-test.mjs <command> [args…]` — runs a test command, streams its output, and refuses (exit 1)
 * when the command fails OR when any line of its output is a TAP `not ok` (a real `# TODO` / `# SKIP` directive
 * excepted, see `refuses`).
 *
 * Why: under Node 22's test runner a describe() callback that throws while registering prints `not ok` for the
 * suite, drops its tests, and still exits 0 (DISCOVERED-HELP-CONTENT-DESCRIBE-THROW-DROPS-TESTS-EXIT-0). The exit
 * code can't be trusted for that case; the output can. The pre-push hook runs `npm test` through this.
 */
import { spawn } from "node:child_process";

const [cmd, ...args] = process.argv.slice(2);
if (!cmd) {
  console.error("strict-test: usage: node scripts/strict-test.mjs <command> [args…]");
  process.exit(2);
}

const NOT_OK = /^\s*not ok\b/;
/** A TAP 13 directive, case-insensitive, then whitespace or the end of the line (`# TODOLIST` is no directive). */
const DIRECTIVE = /^\s*(?:todo|skip)(?:\s|$)/i;

/**
 * True for a `not ok` line that is not excepted (HA-181, R-34). The exception is only a directive: the text after the
 * line's first UNESCAPED `#`. Node escapes a `#` in a test name as `\#` (and a backslash as `\\`), so a name that
 * merely contains "# TODO" carries no directive and still refuses.
 */
function refuses(line) {
  if (!NOT_OK.test(line)) return false;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === "\\") i++; // skip the escaped character
    else if (line[i] === "#") return !DIRECTIVE.test(line.slice(i + 1));
  }
  return true;
}

const found = [];
/** One partial-line buffer per stream (HA-182): a line is only ever assembled from its own stream. */
const tails = { stdout: "", stderr: "" };

function scan(stream, chunk, out) {
  out.write(chunk);
  const lines = (tails[stream] + chunk).split("\n");
  tails[stream] = lines.pop() ?? "";
  for (const line of lines) if (refuses(line)) found.push(line.trim());
}

const child = spawn(cmd, args, { stdio: ["inherit", "pipe", "pipe"] });
// Decoded per stream, so a character split across two chunks stays whole.
child.stdout.setEncoding("utf8");
child.stderr.setEncoding("utf8");
child.stdout.on("data", (c) => scan("stdout", c, process.stdout));
child.stderr.on("data", (c) => scan("stderr", c, process.stderr));
child.on("error", (err) => {
  console.error(`strict-test: could not start ${cmd}: ${err.message}`);
  process.exit(1);
});
child.on("close", (code, signal) => {
  for (const tail of [tails.stdout, tails.stderr]) if (refuses(tail)) found.push(tail.trim());
  if (code !== 0) {
    console.error(`strict-test: ${[cmd, ...args].join(" ")} exited ${code ?? signal}`);
    process.exit(code || 1);
  }
  if (found.length > 0) {
    console.error(`strict-test: ${[cmd, ...args].join(" ")} exited 0 but printed ${found.length} "not ok" line(s); refusing:`);
    for (const line of found) console.error(`  ${line}`);
    process.exit(1);
  }
});
