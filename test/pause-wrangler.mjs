#!/usr/bin/env node
// Wraps test/fake-wrangler.mjs for the interleaving tests (HA-100, the auditor's probe shape). When $PAUSE_FILE is set,
// a put of a pointer object (<app>/current.json, or a record under <app>/pointers/) first writes $PAUSE_FILE and then
// waits until $RELEASE_FILE exists, so a test can run another publish to completion in between. Everything else is
// passed through to the fake unchanged.
import { existsSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const key = (args[3] ?? "").replace(/^[^/]+\//, "");
const pointerPut = args[0] === "r2" && args[2] === "put" && (/\/current\.json$/.test(key) || /\/pointers\//.test(key));
if (pointerPut && process.env.PAUSE_FILE && process.env.RELEASE_FILE) {
  writeFileSync(process.env.PAUSE_FILE, "paused");
  const deadline = Date.now() + 60_000;
  while (!existsSync(process.env.RELEASE_FILE)) {
    if (Date.now() > deadline) {
      process.stderr.write("pause-wrangler: never released\n");
      process.exit(2);
    }
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20);
  }
}
const fake = join(dirname(fileURLToPath(import.meta.url)), "fake-wrangler.mjs");
const r = spawnSync(process.execPath, [fake, ...args], { stdio: "inherit", env: process.env });
process.exit(r.status ?? 2);
