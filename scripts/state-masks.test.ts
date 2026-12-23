/** R-145: a mask in shots/ names a thing, never its state. The rule and its reader, then the real `check:content` on a made-up shot. */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { checkMasks, stateIn } from "./state-masks.js";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const made: string[] = [];
const tmp = (): string => {
  const dir = mkdtempSync(join(tmpdir(), "help-masks-"));
  writeFileSync(join(dir, "package.json"), `{"type":"module"}`);
  made.push(dir);
  return dir;
};
after(() => {
  for (const d of made) rmSync(d, { recursive: true, force: true });
});

test("each way a mask can name a state is found, by the form it uses", () => {
  for (const [mask, form] of [
    [".rate:not([hidden])", ":not("],
    [".rate[hidden]", "[hidden"],
    ["p[ hidden = '' ]", "[hidden"],
    [".rate:visible", ":visible"],
    ["[aria-expanded='true'] .rate", "[aria-"],
    ["#panel[data-state=open]", "[data-state"],
    [".RATE:NOT(.old)", ":not("],
  ] as const) {
    assert.equal(stateIn(mask), form, mask);
  }
});

test("a mask that names a thing passes", () => {
  for (const mask of ["[data-help-mask='rate']", "[role='row'] time", "#hidden", ".not-now", "[data-home-rate] dd", "[data-help='aria-label']", ".hsrw-date", "[title='Hidden costs']"]) assert.equal(stateIn(mask), null, mask);
});

test("a picture's mask and a video scene's are both read, by file and line; the app's own lists only", async () => {
  const root = tmp();
  mkdirSync(join(root, "shots"));
  writeFileSync(join(root, "shots/demo.shots.ts"), `const OPEN = [".rate:not([hidden])"];\n\nexport default { shots: [\n  { id: "demo.a.b", mask: [".rate"] },\n  { id: "demo.a.c", mask: OPEN },\n] };\n`);
  writeFileSync(join(root, "shots/demo.other.shots.ts"), `export default { shots: [{ id: "demo.other.a", mask: [".rate", "[aria-busy] b"] }] };\n`);
  writeFileSync(join(root, "shots/demo.videos.ts"), `export default { videos: [\n  { article: "look", scenes: [{ step: 1, mask: [] }, { step: 2, mask: ["#a[data-state='open']"] }] },\n] };\n`);
  writeFileSync(join(root, "shots/demo-two.shots.ts"), `export default { shots: [{ id: "demo-two.a.b", mask: [".x:visible"] }] };\n`);
  const { lists, masks, issues } = await checkMasks(root, "demo");
  assert.deepEqual({ lists, masks }, { lists: 3, masks: 5 });
  assert.deepEqual(issues.map((i) => `${i.file}:${i.line} ${i.path}`), ["shots/demo.other.shots.ts:1 demo.other.a mask", "shots/demo.shots.ts:1 demo.a.c mask", "shots/demo.videos.ts:2 look step 2 mask"]);
  assert.match(issues[1]?.message ?? "", /":not\("/);
});

test("a list that can't be read is an issue, never a clean one", async () => {
  const root = tmp();
  mkdirSync(join(root, "shots"));
  writeFileSync(join(root, "shots/demo.shots.ts"), `throw new Error("broken");\n`);
  writeFileSync(join(root, "shots/demo.videos.ts"), `export const videos = [];\n`);
  const { issues } = await checkMasks(root, "demo");
  assert.deepEqual(issues.map((i) => i.file), ["shots/demo.shots.ts", "shots/demo.videos.ts"]);
  assert.match(issues[0]?.message ?? "", /can't be read.*broken/);
});

test("an app with no lists has nothing to refuse", async () => {
  assert.deepEqual(await checkMasks(tmp(), "demo"), { lists: 0, masks: 0, issues: [] });
});

test("check:content reads every list and refuses a made-up shot whose mask names a state", { timeout: 120_000 }, () => {
  const root = tmp();
  for (const f of readdirSync(repo)) if (!["scripts", "src", "shots", ".git", "package.json"].includes(f)) symlinkSync(join(repo, f), join(root, f));
  for (const f of ["scripts", "src", "shots", "package.json"]) cpSync(join(repo, f), join(root, f), { recursive: true });
  const run = () => spawnSync(process.execPath, ["--import", "tsx", "scripts/check-content.ts", "--app", "rello"], { cwd: root, encoding: "utf8" });
  const clean = run();
  assert.equal(clean.status, 0, clean.stderr);
  assert.match(clean.stdout, /MASKS rello: [1-9]\d* in 2 lists, 0 name a state/);
  writeFileSync(join(root, "shots/rello.made-up.shots.ts"), `export default { shots: [{ id: "rallyroo.made.up", mask: [".rate:not([hidden])"] }] };\n`);
  const refused = run();
  assert.equal(refused.status, 1, refused.stdout);
  assert.match(refused.stderr, /^shots\/rello\.made-up\.shots\.ts:1 {2}rallyroo\.made\.up mask {2}.*:not\(/m);
});
