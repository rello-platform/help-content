/**
 * HA-1950: what is left of a press once the page has heard its start. Real Chromium, and pages that change under the press: a menu that opens,
 * a button that goes. What reached the app is what was worked, whatever the film looks like.
 */
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, afterEach, beforeEach, describe, test } from "node:test";
import type { HelpVideoAction } from "../scripts/record-core.js";
import { startFixture, type Fixture } from "./fixture-app/server.js";
import { film, sceneOf, shotList } from "./record-kit.js";

let fixture: Fixture;
let work: string;
const roots: string[] = [];
beforeEach(async () => {
  fixture = await startFixture();
  work = mkdtempSync(join(tmpdir(), "help-release-"));
  roots.push(work);
});
afterEach(async () => {
  await fixture.close();
});
after(() => {
  for (const r of roots) rmSync(r, { recursive: true, force: true });
});

const press = (path: string, actions: HelpVideoAction[]) => film(work, shotList(fixture.port), [sceneOf(path, actions)]);
/** What was worked, by the app's own word. */
const pressed = (): string[] => fixture.writes.map((w) => w.replace("POST /api/pressed/", ""));

/** A page of a test's own. */
const given = (html: string): string => {
  fixture.pages["/given"] = html;
  return "/given";
};
/** Buttons and boxes laid exactly on each other, the last one on top. */
const STACK = "<style>.on{position:absolute;left:90px;top:90px;width:150px;height:44px;margin:0;box-sizing:border-box}</style>";
/** An element that hears a release, and says which part. */
const RELEASED = `onpointerup="tell('other-pointerup')" onmouseup="tell('other-mouseup')" onclick="tell('other-click')"`;
/** A list as Radix's Select 2.2.6 opens it: on pointerdown, with an option under the pointer. The document calls the release off when the pointer hasn't moved. */
const LIST = (option: string, callsOff = "e.preventDefault()"): string => `${STACK}<button type="button" class="on" id="it" onclick="tell('it')">Utah</button><div id="list" role="listbox" tabindex="-1" class="on" hidden><div id="option" role="option" tabindex="-1" style="height:44px" onpointerup="${option}"><span>Idaho</span></div></div><script>
var it = document.getElementById("it"), list = document.getElementById("list"), at;
it.addEventListener("pointerdown", function (e) { e.preventDefault(); at = e.clientX; tell("opened"); list.hidden = false; list.style.top = "91px";
  document.addEventListener("pointerup", function (e) { if (Math.abs(e.clientX - at) <= 10) ${callsOff}; }, { capture: true, once: true }); });
</script>`;

describe("the rest of a press goes to the target too, or to no other control (HA-1950)", { concurrency: false }, () => {
  const HALFWAY = /the press was stopped halfway: its release would have gone to <button id="other">, not the target/;
  for (const [what, html, why, heard] of [
    ["a menu that opens on mousedown, its item under the pointer", `${STACK}<button class="on" id="it" onmousedown="tell('opened'); document.getElementById('menu').hidden = false">Menu</button><div id="menu" hidden><button class="on" id="other" ${RELEASED}>Delete</button></div>`, HALFWAY, ["opened"]],
    ["a menu that opens on pointerdown and leaves the release alone", `${STACK}<button class="on" id="it">Menu</button><div id="menu" hidden><button class="on" id="other" ${RELEASED}>Delete</button></div><script>document.getElementById("it").addEventListener("pointerdown", function (e) { e.preventDefault(); tell("opened"); document.getElementById("menu").hidden = false; });</script>`, HALFWAY, ["opened"]],
    ["the target goes on mousedown, with another button under it", `${STACK}<button class="on" id="other" ${RELEASED}>Cancel</button><button class="on" id="it" onmousedown="this.remove()">Save</button>`, HALFWAY, []],
    ["the target is drawn anew on mousedown", `${STACK}<div id="box"><button class="on" id="it" onmousedown="this.outerHTML = document.getElementById('new').innerHTML">Save</button></div><template id="new"><button class="on" id="other" ${RELEASED}>Save</button></template>`, HALFWAY, []],
    ["what comes is a control by its role only", `${STACK}<button class="on" id="it" onmousedown="document.getElementById('item').hidden = false">Menu</button><div class="on" id="item" role="menuitem" hidden ${RELEASED}>Delete</div>`, /its release would have gone to <div id="item">/, []],
    ["what comes has a handler for the release and nothing else", `${STACK}<button class="on" id="it" onmousedown="document.getElementById('bare').hidden = false">Menu</button><div class="on" id="bare" hidden onpointerup="tell('bare')">Delete</div>`, /its release would have gone to <div id="bare">/, []],
    ["the target goes on pointerup, and the card round it gets the mouseup", `${STACK}<div class="on" id="card" role="button" onmouseup="tell('card')"><button class="on" style="left:0;top:0" id="it" onpointerup="tell('saved'); this.remove()">Save</button></div>`, /its release would have gone to <div id="card">/, ["saved"]],
    ["a list in a card calls the release off, and the click goes to the card", `<div id="card" role="button" style="position:absolute;inset:0" onclick="tell('card')">${LIST("tell('picked')")}</div>`, /its click would have gone to <div id="card">/, ["opened"]],
    ["the target goes on the press, and the box that held it acts on a release (HA-1970)", `${STACK}<div class="on" id="box" onpointerup="tell('box')"><button id="it" style="position:absolute;inset:0" onmousedown="tell('saved'); this.style.display = 'none'">Save</button></div>`, /its release would have gone to <div id="box">/, ["saved"]],
    ["the page takes the release for itself on the document, and doesn't call it off", LIST("tell('picked')", "e.stopPropagation()"), /its release would have gone to <div id="option">/, ["opened"]],
  ] as [string, string, RegExp, string[]][]) {
    test(`${what}: it hears nothing and the step fails`, async () => {
      const run = await press(given(html), [{ click: "#it" }]);
      assert.equal(run.code, 1, "the step passed");
      assert.match(run.why, why);
      assert.deepEqual(pressed(), heard);
    });
  }
  test("in an iframe: a menu's item there hears nothing and the step fails", async () => {
    const inner = `${STACK}<script>function tell(w) { fetch('/api/pressed/' + w, { method: 'POST' }); }</script><button class='on' id='it' onmousedown='document.getElementById(&quot;other&quot;).hidden = false'>Menu</button><button class='on' id='other' hidden onpointerup='tell(1)' onmouseup='tell(2)'>Delete</button>`;
    const run = await press(given(`<iframe title="Box" style="width:400px;height:250px" srcdoc="${inner}"></iframe>`), [{ frame: "Box", click: { role: "button", name: "Menu" } }]);
    assert.match(run.why, HALFWAY);
    assert.deepEqual(pressed(), []);
  });
  test("a list that opens on the press and calls the release off opens, picks nothing, and the next press picks", async () => {
    const path = given(LIST("if (!event.defaultPrevented) tell('picked')"));
    const opened = await press(path, [{ click: "#it" }]);
    assert.equal(opened.code, 0, opened.why);
    assert.deepEqual(pressed(), ["opened"]);
    const picked = await press(path, [{ click: "#it" }, { click: "#option" }]);
    assert.equal(picked.code, 0, picked.why);
    assert.deepEqual(pressed(), ["opened", "opened", "picked"]);
  });
  test("the same list, with an option that heeds nothing: it hears nothing all the same", async () => {
    const run = await press(given(LIST("tell('picked')")), [{ click: "#it" }]);
    assert.equal(run.code, 0, run.why);
    assert.deepEqual(pressed(), ["opened"]);
  });
  for (const [what, html, heard] of [
    ["a dialog that opens on the press lies under the release, with no control there", `${STACK}<button class="on" id="it" onmousedown="tell('opened'); document.getElementById('box').hidden = false">Open</button><div class="on" id="box" role="dialog" tabindex="-1" hidden>Words</div>`, ["opened"]],
    ["the target takes itself away on its click", `${STACK}<button class="on" id="other" ${RELEASED}>Cancel</button><button class="on" id="it" onclick="tell('saved'); this.remove()">Save</button>`, ["saved"]],
  ] as [string, string, string[]][]) {
    test(`control: ${what}: an ordinary press`, async () => {
      const run = await press(given(html), [{ click: "#it" }]);
      assert.equal(run.code, 0, run.why);
      assert.deepEqual(pressed(), heard);
    });
  }
});
