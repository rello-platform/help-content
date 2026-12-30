#!/usr/bin/env node
// A stand-in for `npm run build -- --all --out <dir>` in scripts/publish-ci.test.ts. It writes the same two files per
// app that scripts/build.ts writeBuild does (bundle.json, current.json), shaped like HelpBundle / HelpPointer and
// naming the cwd's git HEAD, so publish-ci's checks run against realistic output without compiling content.
//   $FAKE_BUILD = {"refuse": true}                   prints a refusal and exits 1, writing nothing
//   $FAKE_BUILD = {"refuse": true, "apps": [...]}    writes those apps, THEN prints a refusal and exits 1
//   $FAKE_BUILD = {"apps": [{"app", "articles", "images": [<sha8>...], "corruptSha"?: true, "pointerPatch"?: {...},
//                   "video"?: {"src": "<sha8>.mp4", "captions": "<sha8>.vtt", "poster"?: "<sha8>.webp",
//                               "phone"?: {"src": "<sha8>.mp4", "poster": "<sha8>.webp"}}}]}   (R-111, R-208: on article-0)
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { withoutGitLocation } from "../scripts/git-env.mjs";

const argv = process.argv.slice(2);
const out = argv[argv.indexOf("--out") + 1];
const spec = JSON.parse(process.env.FAKE_BUILD ?? "{}");
const refuse = () => {
  process.stderr.write("articles/x/y.md:3  brand  a refusal (fake)\nBUILD x: 0 articles, 0 terms, 0 shots (0 stand-in), grade max 0.0, 1 refusals\n");
  process.exit(1);
};
// Refusing with no apps: nothing written. Refusing WITH apps: those are written first and then the run exits 1, as
// scripts/build.ts main() does when one app passes and another is refused.
if (spec.refuse && !spec.apps) refuse();
if (!out || argv.indexOf("--out") < 0 || !argv.includes("--all")) {
  process.stderr.write(`fake-build: expected --all --out <dir>, got ${argv.join(" ")}\n`);
  process.exit(2);
}
const git = (...args) => execFileSync("git", args, { env: withoutGitLocation(), encoding: "utf8" }).trim();
const commit = git("rev-parse", "HEAD");
const commitTime = new Date(git("log", "-1", "--format=%cI", "HEAD")).toISOString();
/** Every file name as its address; the phone's film is an object of its own. */
const onHost = (app, files) => Object.fromEntries(Object.entries(files).map(([k, v]) => [k, typeof v === "string" ? `/${app}/video/${v}` : onHost(app, v)]));
for (const a of spec.apps ?? []) {
  const images = Object.fromEntries(
    (a.images ?? []).map((sha8, i) => [`shot-${i}`, { id: `shot-${i}`, alt: "A screen", standIn: false, desktop: { src: `/${a.app}/img/${sha8}.webp`, w: 10, h: 10 }, markers: [], shotAt: commitTime }]),
  );
  const bundle = {
    schemaVersion: 1,
    app: a.app,
    commit,
    commitTime,
    builtAt: commitTime,
    articles: Array.from({ length: a.articles ?? 1 }, (_, i) => ({
      slug: `article-${i}`,
      ...(i === 0 && a.video
        ? {
            video: {
              status: "ready",
              ...onHost(a.app, a.video),
              transcript: [],
              durationSeconds: 60,
              chapters: [],
            },
          }
        : {}),
    })),
    images,
  };
  const bundleJson = JSON.stringify(bundle);
  const pointer = {
    schemaVersion: 1,
    app: a.app,
    commit,
    commitTime,
    builtAt: commitTime,
    bundlePath: `/${a.app}/v/${commit}/bundle.json`,
    bundleSha256: a.corruptSha ? "0".repeat(64) : createHash("sha256").update(bundleJson).digest("hex"),
    articleCount: bundle.articles.length,
  };
  // "pointerPatch": fields to set on current.json; a null value deletes that field (a partial pointer, HA-101).
  for (const [k, v] of Object.entries(a.pointerPatch ?? {})) {
    if (v === null) delete pointer[k];
    else pointer[k] = v;
  }
  mkdirSync(join(out, a.app), { recursive: true });
  writeFileSync(join(out, a.app, "bundle.json"), bundleJson);
  writeFileSync(join(out, a.app, "current.json"), JSON.stringify(pointer));
}
if (spec.refuse) refuse();
process.exit(0);
