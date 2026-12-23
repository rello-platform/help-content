/**
 * Prompt 426: a picture has one set of outlines, so when several steps show it, the outline can be on the wrong thing for
 * some of them. `check:content` prints those steps for a person to look at. It refuses nothing.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { loadApp, todayUtc } from "./load-content.js";
import { outlinedPictures, sharedOutlineLines, sharedOutlines } from "./shared-outlines.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const step = (title: string, shot: string) => `:::step{title="${title}" shot="${shot}"}\nPress it.\n:::\n`;
const guide = (file: string, body: string, bodyLine = 1) => ({ file, body, bodyLine });

describe("an outlined picture that several steps show", () => {
  it("is one line, naming every step with its file and line", () => {
    const lines = sharedOutlines("demo", [guide("a.md", `Words.\n\n${step("Open it", "x.menu.open")}\n${step("Save it", "x.menu.open")}`, 11), guide("b.md", step("Look", "x.menu.open"), 5)], new Set(["x.menu.open"]));
    assert.deepEqual(lines, ['LOOK demo x.menu.open: one outline for 3 steps · a.md:13 "Open it" · a.md:17 "Save it" · b.md:5 "Look"']);
  });

  it("is found inside a callout, and by the parser, so a step in a comment isn't one", () => {
    const body = `::::callout{kind="tip"}\n${step("In a callout", "x.a.b")}::::\n\n<!--\n${step("Not shown", "x.a.b")}-->\n\n${step("After", "x.a.b")}`;
    assert.deepEqual(sharedOutlines("demo", [guide("a.md", body)], new Set(["x.a.b"])), ['LOOK demo x.a.b: one outline for 2 steps · a.md:2 "In a callout" · a.md:13 "After"']);
  });

  it("is not named when it has no outline, when one step shows it, or when the other use is a figure", () => {
    const twice = guide("a.md", `${step("One", "x.no.outline")}\n${step("Two", "x.no.outline")}`);
    const once = guide("b.md", `${step("One", "x.is.outlined")}\n::figure{image="x.is.outlined"}\n`);
    assert.deepEqual(sharedOutlines("demo", [twice, once], new Set(["x.is.outlined"])), []);
  });

  it("counts a picture as outlined from the manifest or from a guide's own marks", () => {
    const box = { kind: "box" as const, x: 0.1, y: 0.1, w: 0.1, h: 0.1 };
    const manifest = { "x.a.b": { markers: [box] }, "x.c.d": { markers: [] }, "x.e.f": {} };
    assert.deepEqual([...outlinedPictures(manifest, [{ id: "x.c.d", markers: [box] }, { id: "x.e.f" }])].sort(), ["x.a.b", "x.c.d"]);
  });

  it("is printed for the real guides, and check:content still passes", () => {
    const out = execFileSync(process.execPath, ["--import", "tsx", "scripts/check-content.ts"], { cwd: ROOT, encoding: "utf8" }); // a failing exit throws
    const printed = out.split("\n").filter((l) => l.startsWith("LOOK "));
    assert.deepEqual(printed, ["pathfinder-pro", "rello"].flatMap((app) => sharedOutlineLines(ROOT, loadApp(ROOT, app, todayUtc()))));
    assert.ok(printed.length > 0, "the real guides have outlined pictures that several steps show");
  });
});
