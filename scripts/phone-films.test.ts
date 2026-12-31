/**
 * tools/phone-films (HA-2411): a film's proof belongs to the plan it was made from, and a step that isn't in order ends with
 * 1. The three scripts that read proofs run here as they are, over made-up folders. make.py's picture libraries are empty
 * stand-ins: it must get as far as drawing only where a film has to be made, and drawing then fails.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { after, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const TOOL = resolve(dirname(fileURLToPath(import.meta.url)), "..", "tools", "phone-films");
const dirs: string[] = [];
after(() => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
});

const digest = (s: string): string => createHash("sha256").update(s).digest("hex");
const PLAN = '{"moves": [{"at": 1}]}';
/** The same number of moves, somewhere else. */
const OTHER_PLAN = '{"moves": [{"at": 2}]}';

interface Folders {
  root: string;
  clone: string;
  work: string;
  out: string;
  put: (path: string, text: string) => void;
}
function folders(): Folders {
  const root = mkdtempSync(join(tmpdir(), "help-phone-"));
  dirs.push(root);
  const put = (path: string, text: string): void => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  };
  for (const d of ["clone/videos/rello", "clone/articles/rello", "work/plans", "work/all", "out/proof", "out/films", "out/posters"]) mkdirSync(join(root, d), { recursive: true });
  return { root, clone: join(root, "clone"), work: join(root, "work"), out: join(root, "out"), put };
}

/** A plan with its film made and proved, everything in order; `over` changes what the proof says. */
function proved(f: Folders, slug: string, over: Record<string, unknown> = {}): void {
  const [own, film] = [`computer ${slug}`, `phone ${slug}`];
  f.put(`work/plans/${slug}.plan`, PLAN);
  f.put(`work/all/${slug}.read`, '{"app": "rello"}');
  f.put(`clone/videos/rello/${slug}.mp4`, own);
  f.put(`clone/articles/rello/${slug}.md`, `---\nvideo:\n  src: ${slug}.mp4\n  chapters:\n    - { id: a }\n---\n`);
  f.put(`out/films/rello--${slug}-phone.mp4`, film);
  f.put(`out/posters/rello--${slug}-phone.webp`, "poster");
  const q = { plan: digest(PLAN), app: "rello", slug, good: true, sha256: digest(film), madeFrom: digest(own).slice(0, 8), moves: 1, frames: [3, 3], length: ["1.0", "1.0"], sound: ["a", "a"], bytes: [20, 10], ...over };
  f.put(`out/proof/${slug}.json`, JSON.stringify(q));
}

interface Ran {
  code: number | null;
  said: string;
}
function python(args: string[], env: Record<string, string> = {}): Ran {
  const r = spawnSync("python3", ["-B", ...args], { encoding: "utf8", env: { ...process.env, ...env } });
  assert.equal(r.error, undefined, "python3 is needed for these tests");
  return { code: r.status, said: `${r.stdout}${r.stderr}` };
}
const proof = (f: Folders): Ran => python([join(TOOL, "proof.py"), f.clone, f.work, f.out, join(f.out, "films")]);
const put = (f: Folders, ...slugs: string[]): Ran => python([join(TOOL, "put.py"), f.clone, f.work, f.out, ...slugs]);
const placed = (f: Folders, slug: string): boolean => existsSync(join(f.clone, `videos/rello/${slug}-phone.mp4`));
function make(f: Folders): Ran {
  f.put("stubs/numpy.py", "");
  f.put("stubs/cv2.py", "");
  f.put("stubs/PIL/__init__.py", "");
  f.put("stubs/PIL/ImageFont.py", "def truetype(*a): return None\n");
  return python([join(TOOL, "make.py"), f.clone, f.work, f.out, "9"], { PYTHONPATH: join(f.root, "stubs") });
}

describe("phone-films: proof.py", () => {
  it("ends with 0 when every plan has its proved film and every film its plan", () => {
    const f = folders();
    proved(f, "one");
    proved(f, "two");
    const r = proof(f);
    assert.equal(r.code, 0, r.said);
    assert.match(r.said, /2 plans, 2 proved; films without a plan: \[\]; not in order: \[\]/);
  });

  it("a plan changed since the proof, with as many moves as before, is not proved; nor is a proof that names no plan", () => {
    for (const over of [{}, { plan: undefined }]) {
      const f = folders();
      proved(f, "one", over);
      if (!("plan" in over)) f.put("work/plans/one.plan", OTHER_PLAN);
      const r = proof(f);
      assert.equal(r.code, 1, r.said);
      assert.match(r.said, /1 plans, 0 proved; films without a plan: \[\]; not in order: \[\('one', 'a proof of another plan'\)\]/);
    }
  });

  it("a missing, failed or unreadable proof ends with 1, each by its own name, and the other films are still checked", () => {
    const f = folders();
    proved(f, "good");
    proved(f, "failed", { good: false });
    proved(f, "gone");
    rmSync(join(f.out, "proof/gone.json"));
    proved(f, "torn");
    f.put("out/proof/torn.json", '{"plan": ');
    proved(f, "short", { sha256: undefined });
    proved(f, "nofilm");
    rmSync(join(f.out, "films/rello--nofilm-phone.mp4"));
    proved(f, "list");
    f.put("out/proof/list.json", "[]");
    const r = proof(f);
    assert.equal(r.code, 1, r.said);
    assert.match(r.said, /7 plans, 1 proved; films without a plan: \[\];/);
    for (const bad of [/\('failed', 'not good'\)/, /\('gone', 'no proof'\)/, /\('torn', "its proof or its plan can't be read"\)/, /\('short', "its proof or a film can't be read \(KeyError\)"\)/, /\('nofilm', 'no film'\)/, /\('list', 'a proof of another plan'\)/]) {
      assert.match(r.said, bad);
    }
  });

  it("a film without a plan, and nothing to prove at all, end with 1", () => {
    const f = folders();
    proved(f, "one");
    f.put("out/films/rello--stray-phone.mp4", "x");
    const stray = proof(f);
    assert.equal(stray.code, 1, stray.said);
    assert.match(stray.said, /films without a plan: \['rello--stray-phone\.mp4'\]/);
    const none = proof(folders());
    assert.equal(none.code, 1, none.said);
    assert.match(none.said, /0 plans, 0 proved/);
  });
});

describe("phone-films: put.py", () => {
  it("puts a proved film in place", () => {
    const f = folders();
    proved(f, "one");
    const r = put(f);
    assert.equal(r.code, 0, r.said);
    assert.match(r.said, /1 phone films in place/);
    assert.equal(placed(f, "one"), true);
    assert.match(readFileSync(join(f.clone, "articles/rello/one.md"), "utf8"), /src: one-phone\.mp4/);
  });

  it("puts nothing in place when a plan has changed, a proof failed, or there is no proof at all, and ends with 1", () => {
    const changed = folders();
    proved(changed, "a-good-one");
    proved(changed, "one");
    changed.put("work/plans/one.plan", OTHER_PLAN);
    const r = put(changed);
    assert.equal(r.code, 1, r.said);
    assert.match(r.said, /one: a proof of another plan; nothing was put in place/);
    assert.equal(placed(changed, "a-good-one"), false);
    const failed = folders();
    proved(failed, "one", { good: false });
    assert.match(put(failed, "one").said, /one: not good; nothing was put in place/);
    assert.equal(placed(failed, "one"), false);
    const none = put(folders());
    assert.equal(none.code, 1, none.said);
    assert.match(none.said, /no film has a proof; nothing was put in place/);
  });
});

describe("phone-films: make.py", () => {
  it("leaves a film proved for its plan alone, and ends with 0", () => {
    const f = folders();
    proved(f, "one");
    const r = make(f);
    assert.equal(r.code, 0, r.said);
    assert.match(r.said, /0 made now; 1 of 1/);
  });

  it("ends with 1 for a failed proof of this plan, without making the film again", () => {
    const f = folders();
    proved(f, "one", { good: false });
    const r = make(f);
    assert.equal(r.code, 1, r.said);
    assert.match(r.said, /NOT GOOD: \['one'\]/);
    assert.doesNotMatch(r.said, /FAILED render/);
  });

  it("makes a film again when its proof is of another plan, and ends with 1 when that can't be done", () => {
    const f = folders();
    proved(f, "one");
    f.put("work/plans/one.plan", OTHER_PLAN);
    const r = make(f);
    assert.equal(r.code, 1, r.said);
    assert.match(r.said, /FAILED render one/);
    assert.match(r.said, /NOT GOOD: \['one'\]/);
  });
});
