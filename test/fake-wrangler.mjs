#!/usr/bin/env node
// A stand-in for `wrangler` in scripts/publish-ci.test.ts. It keeps an R2 bucket as files under $FAKE_R2_DIR and
// appends every call it gets to $FAKE_R2_LOG (one JSON line each), so a test can assert what was written and in
// which order. It answers the way wrangler 4.168.0 does (node_modules/wrangler/wrangler-dist/cli.js):
//   r2 object get <bucket>/<key> --remote --pipe   object bytes on stdout, exit 0; a missing key prints
//                                                  "The specified key does not exist." and exits 1
//   r2 object put <bucket>/<key> --file <f> ...    stores the file and its --content-type / --cache-control
//   deploy ...                                     records the call; prints the workers.dev URL as wrangler does
// Failure knobs (regexes over the key): $FAKE_R2_FAIL_GET makes a get fail as an API error would (exit 1, not the
// missing-key message); $FAKE_R2_FAIL_PUT does the same for a put. $FAKE_DEPLOY_FAIL=1 fails the deploy.
// $FAKE_R2_FAIL_STATUS is the status such an answer names (default 500), or any other words in its place.
// Calls that run at the same time: $FAKE_R2_SPANS is a file that gets one line when a get or a put starts and one when it ends,
// whatever its answer. $FAKE_R2_HOLD (a regex over the key) makes such a call wait, after its start line, until the file
// $FAKE_R2_GATE exists, so a test decides what finishes after what and no clock does. A gate that isn't opened in 60 s ends it (exit 3).
import { appendFileSync, copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const argv = process.argv.slice(2);
const store = process.env.FAKE_R2_DIR;
const logFile = process.env.FAKE_R2_LOG;
if (!store || !logFile) {
  process.stderr.write("fake-wrangler: FAKE_R2_DIR and FAKE_R2_LOG must be set\n");
  process.exit(2);
}

const flag = (name) => {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : undefined;
};
const record = (entry) => appendFileSync(logFile, `${JSON.stringify(entry)}\n`);
const fails = (envName, key) => {
  const re = process.env[envName];
  return typeof re === "string" && re !== "" && new RegExp(re).test(key);
};
const apiError = (what) => {
  process.stderr.write(`\n✘ [ERROR] A request to the Cloudflare API (${what}) failed.\n\n  Failed to fetch ${what} - ${process.env.FAKE_R2_FAIL_STATUS ?? 500}: words of the answer;\n`);
  process.exit(1);
};

const [a, b, c] = argv;
if (a === "r2" && b === "object" && (c === "get" || c === "put")) {
  const path = argv[3] ?? "";
  const slash = path.indexOf("/");
  const bucket = path.slice(0, slash);
  const key = path.slice(slash + 1);
  const spans = process.env.FAKE_R2_SPANS;
  if (spans) {
    const span = (at) => appendFileSync(spans, `${JSON.stringify({ at, op: c, key, pid: process.pid })}\n`);
    span("start");
    process.on("exit", () => span("end"));
  }
  if (fails("FAKE_R2_HOLD", key)) {
    for (const until = Date.now() + 60_000; !existsSync(process.env.FAKE_R2_GATE ?? ""); await new Promise((done) => setTimeout(done, 10))) {
      if (Date.now() > until) {
        process.stderr.write(`fake-wrangler: the gate for ${key} was never opened\n`);
        process.exit(3);
      }
    }
  }
  const remote = argv.includes("--remote");
  if (c === "get") {
    record({ op: "get", bucket, key, remote, pipe: argv.includes("--pipe") });
    if (fails("FAKE_R2_FAIL_GET", key)) apiError(`/r2/buckets/${bucket}/objects/${key}`);
    const file = join(store, bucket, key);
    if (!existsSync(file)) {
      process.stderr.write("\n✘ [ERROR] The specified key does not exist.\n\n");
      process.exit(1);
    }
    process.stdout.write(readFileSync(file));
    process.exit(0);
  }
  const src = flag("--file");
  const entry = { op: "put", bucket, key, remote, contentType: flag("--content-type"), cacheControl: flag("--cache-control") };
  record(entry);
  if (fails("FAKE_R2_FAIL_PUT", key)) apiError(`/r2/buckets/${bucket}/objects/${key}`);
  if (!src || !existsSync(src)) {
    process.stderr.write(`fake-wrangler: put needs --file (got ${String(src)})\n`);
    process.exit(1);
  }
  const dest = join(store, bucket, key);
  mkdirSync(dirname(dest), { recursive: true });
  copyFileSync(src, dest);
  writeFileSync(`${dest}.meta.json`, JSON.stringify({ contentType: entry.contentType, cacheControl: entry.cacheControl }));
  process.exit(0);
}
if (a === "deploy") {
  record({ op: "deploy", args: argv.slice(1) });
  if (process.env.FAKE_DEPLOY_FAIL === "1") {
    process.stderr.write(`✘ [ERROR] deploy failed (fake) ${process.env.FAKE_R2_FAIL_STATUS ?? ""}\n`);
    process.exit(1);
  }
  // wrangler 4.168.0 prints the Worker's URLs after "Deployed <name> triggers".
  process.stdout.write("Uploaded help-content (1.00 sec)\nDeployed help-content triggers (0.50 sec)\n  https://help-content.test-account.workers.dev\nCurrent Version ID: 00000000-0000-0000-0000-000000000000\n");
  process.exit(0);
}
record({ op: "unknown", args: argv });
process.stderr.write(`fake-wrangler: unexpected call ${argv.join(" ")}\n`);
process.exit(2);
