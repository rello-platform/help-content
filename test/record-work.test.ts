/**
 * HA-1947: the work folder is checked by where it really lies, links followed, before anything is deleted or written: the recorder deletes
 * what an earlier run left, and a link could make that a folder of the repository.
 */
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, beforeEach, describe, test } from "node:test";
import { assembleVideo } from "../scripts/record-core.js";
import { film, sceneOf, shotList, SLUG } from "./record-kit.js";

let base: string;
let repo: string;
const folders: string[] = [];
beforeEach(() => {
  base = realpathSync(mkdtempSync(join(tmpdir(), "help-work-")));
  folders.push(base);
  repo = join(base, "Repo");
  // What an earlier run would have left, were the repository a work folder.
  mkdirSync(join(repo, "kept", SLUG, "scene-1"), { recursive: true });
  writeFileSync(join(repo, "kept", SLUG, "failed-step-1.png"), "ours");
  writeFileSync(join(repo, "kept", SLUG, "scene-1", "scene.json"), "{}");
  mkdirSync(join(base, "out"));
});
after(() => {
  for (const f of folders) rmSync(f, { recursive: true, force: true });
});
const link = (to: string, at: string): string => {
  symlinkSync(to, join(base, at));
  return join(base, at);
};
const untouched = (): void => {
  assert.equal(readFileSync(join(repo, "kept", SLUG, "failed-step-1.png"), "utf8"), "ours");
  assert.equal(existsSync(join(repo, "kept", SLUG, "scene-1", "scene.json")), true);
};

/** [what, the work folder, the repository as the run is given it] */
const INTO: [string, () => string, (() => string)?][] = [
  ["the work folder is a link into the repository", () => link(join(repo, "kept"), "work")],
  ["a folder above the work folder is", () => join(link(repo, "way"), "kept")],
  ["the article's folder is", () => (link(join(repo, "kept", SLUG), `out/${SLUG}`), join(base, "out"))],
  ["a link after a link", () => link(link(join(repo, "kept"), "one"), "two")],
  ["the link leads to a folder that isn't there yet", () => link(join(repo, "not-yet"), "work")],
  ["a folder that isn't there yet, under a link", () => join(link(repo, "way"), "not", "yet")],
  ["a folder that isn't there yet, under a link to a folder in the repository", () => join(link(join(repo, "kept"), "way"), "not", "yet")],
  ["the repository is given by a link, and the work folder without one", () => join(repo, "kept"), () => link(repo, "alias")],
  ["the repository itself", () => link(repo, "work")],
];

describe("a work folder that lies in the repository (HA-1947)", { concurrency: false }, () => {
  for (const [what, work, root] of INTO) {
    test(`${what}: refused before a browser opens, and nothing goes`, async () => {
      const run = await film(work(), shotList(9), [sceneOf("/", [{ hold: 0.2 }])], { root: root?.() ?? repo, fetch: () => Promise.reject(new Error("nothing may be asked")), launch: () => Promise.reject(new Error("no browser may start")) });
      assert.match(run.refused ?? "", /--work must be outside the repo/);
      untouched();
      assert.equal(existsSync(join(repo, "not-yet")) || existsSync(join(repo, "not")), false);
    });
  }
  test("in other letters, where the disk takes them for the same", { skip: existsSync(tmpdir().toUpperCase()) ? false : "this disk tells letter cases apart" }, async () => {
    const run = await film(join(base, "REPO", "kept"), shotList(9), [sceneOf("/", [{ hold: 0.2 }])], { root: repo });
    assert.match(run.refused ?? "", /--work must be outside the repo/);
    untouched();
  });
  test("putting the video together is refused too, and a link in the place of its list of frames", async () => {
    const plan = { article: SLUG, scenes: [sceneOf("/", [{ hold: 0.2, poster: true }])] };
    const make = (work: string) => assembleVideo({ root: repo, app: "fixture", article: SLUG, plan, titles: ["Step"], work, ffmpeg: "false" });
    assert.match((await make(link(join(repo, "kept"), "work"))).lines.join("\n"), /--work must be outside the repo/);
    mkdirSync(join(base, "out", SLUG, "scene-1"), { recursive: true });
    writeFileSync(join(base, "out", SLUG, "scene-1", "scene.json"), JSON.stringify({ step: 1, frames: [{ file: "f.png", ms: 1000 }], cues: [], poster: "f.png" }));
    symlinkSync(join(repo, "kept", SLUG, "failed-step-1.png"), join(base, "out", SLUG, "frames.txt"));
    assert.match((await make(join(base, "out"))).lines.join("\n"), /--work must be outside the repo/);
    untouched();
  });
  test("control: a link that leads somewhere else is a work folder like any other, and so is a folder beside the repository", async () => {
    for (const work of [link(join(base, "out"), "work"), `${repo}-work`]) {
      const run = await film(work, shotList(9), [sceneOf("/", [{ hold: 0.2 }])], { root: repo, fetch: () => Promise.reject(new Error("no app here")) });
      assert.match(run.refused ?? "", /got no answer/);
    }
  });
});
