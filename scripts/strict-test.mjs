#!/usr/bin/env node
/**
 * `node scripts/strict-test.mjs <command> [args…]` — runs a test command, streams its output, and refuses (exit 1)
 * when the command fails OR when any line of its output is a TAP `not ok` (TODO lines excepted).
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

const NOT_OK = /^\s*not ok\b(?!.*#\s*TODO)/;
const found = [];
let tail = "";

function scan(chunk, out) {
  out.write(chunk);
  const text = tail + chunk.toString("utf8");
  const lines = text.split("\n");
  tail = lines.pop() ?? "";
  for (const line of lines) if (NOT_OK.test(line)) found.push(line.trim());
}

const child = spawn(cmd, args, { stdio: ["inherit", "pipe", "pipe"] });
child.stdout.on("data", (c) => scan(c, process.stdout));
child.stderr.on("data", (c) => scan(c, process.stderr));
child.on("error", (err) => {
  console.error(`strict-test: could not start ${cmd}: ${err.message}`);
  process.exit(1);
});
child.on("close", (code, signal) => {
  if (NOT_OK.test(tail)) found.push(tail.trim());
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
