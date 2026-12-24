/**
 * HA-1970, HA-1976: a release or a click that lands on something ROUND the target (a card, a table's row), because the target went away or
 * moved under the press, or because a list opened over it. What is round it then does its own thing, in a person's browser too, and the
 * film would show a press of the target. No film here: one browser, one page after another. Plain pages, and real React, built both ways.
 */
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { buildSync } from "esbuild";
import { chromium, type Browser, type ElementHandle, type Page } from "playwright";
import { insteadOf, pressOnly } from "../scripts/record-pointer.js";

let browser: Browser;
let page: Page;
before(async () => {
  browser = await chromium.launch();
  page = await browser.newPage();
});
after(async () => {
  await browser.close();
});

const CSS = "<style>body{margin:0}#card{position:absolute;left:40px;top:40px;width:300px;height:120px;background:#e5e7eb}#aim{position:absolute;left:60px;top:40px;width:140px;height:40px;margin:0}</style>";
const TELL = "<script>window.heard = []; function tell(what) { heard.push(what); }</script>";
/** Presses the middle of #aim (in the frame, when there is one): what the look before it said, what the press said, and what the page did. */
async function pressIt(): Promise<{ look: string | null; press: string | null; heard: string[] }> {
  const doc = page.frames().at(-1)!;
  const el = (await doc.locator("#aim").elementHandle()) as ElementHandle<Element>;
  const box = (await el.boundingBox())!;
  const at = { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) };
  await page.mouse.move(at.x, at.y);
  const look = await insteadOf(el, at);
  const said = await pressOnly(page, el);
  return { look, press: said, heard: await doc.evaluate(() => (window as unknown as { heard: string[] }).heard) };
}
const plain = async (html: string): Promise<Awaited<ReturnType<typeof pressIt>>> => {
  await page.goto("about:blank");
  await page.setContent(CSS + TELL + html);
  return pressIt();
};

/** A small React app: `card` and `aim` are the props of each, `inside` what else is in the card. */
const bundled = new Map<string, string>();
const react = async (jsx: string, minify = false): Promise<Awaited<ReturnType<typeof pressIt>>> => {
  const key = `${minify} ${jsx}`;
  if (!bundled.has(key)) {
    const contents = `import * as React from "react"; import { createRoot } from "react-dom/client"; import { createPortal, flushSync } from "react-dom";
      const tell = window.tell; const other = { stopPropagation() { tell("other"); } }; function App() { const [gone, go] = React.useState(false); const leave = () => flushSync(() => go(true)); return ${jsx}; }
      flushSync(() => createRoot(document.getElementById("root")).render(<App />));`;
    const out = buildSync({ stdin: { contents, loader: "jsx", resolveDir: process.cwd() }, bundle: true, write: false, format: "iife", minify, define: { "process.env.NODE_ENV": minify ? '"production"' : '"development"' }, logLevel: "error" });
    bundled.set(key, out.outputFiles[0]!.text);
  }
  await page.goto("about:blank");
  await page.setContent(`${CSS}${TELL}<div id="root"></div>`);
  await page.addScriptTag({ content: bundled.get(key)! });
  return pressIt();
};

const HIDES = "tell('menu'); this.style.display = 'none'";
/** The target in a card. `card`, `aim`: their attributes. */
const inCard = (card: string, aim = `onmousedown="${HIDES}" onclick="event.stopPropagation()"`, more = ""): string => `<div id="card" ${card}><button id="aim" ${aim}>Actions</button>${more}</div>`;
/** A list that opens over the target, in the same card, and calls the release off as Radix's Select does. The target stays. */
const LIST = `<div id="list" role="listbox" hidden style="position:absolute;left:60px;top:40px;width:140px;height:40px"><div id="option" role="option" style="height:40px" onpointerup="tell('picked')">Idaho</div></div>`;
const OPENS = `onpointerdown="event.preventDefault(); tell('opened'); document.getElementById('list').hidden = false; document.addEventListener('pointerup', function (e) { e.preventDefault(); }, { once: true, capture: true })"`;

const CLICK = /^the press was stopped halfway: its click would have gone to <div id="card">, not the target$/;
const RELEASE = /^the press was stopped halfway: its release would have gone to <div id="card">, not the target$/;

describe("what is round the target doesn't get the rest of its press (HA-1970, HA-1976)", { concurrency: false }, () => {
  const card = `onclick="tell('card')"`;
  for (const [what, html, why, heard] of [
    ["the target hides", inCard(card), CLICK, ["menu"]],
    ["the target is taken out: the browser then sends no click", inCard(card, `onmousedown="tell('menu'); this.remove()"`), null, ["menu"]],
    ["the target is taken out, and the card acts on a release", inCard(`onmouseup="tell('card')"`, `onmousedown="tell('menu'); this.remove()"`), RELEASE, ["menu"]],
    ["the target moves away", inCard(card, `onmousedown="tell('menu'); this.style.top = '-200px'"`), CLICK, ["menu"]],
    ["the target hides on the release", inCard(card, `onmouseup="${HIDES}"`).replace("onclick=\"tell('card')\"", "onclick=\"if (event.target === this) tell('card')\""), null, ["menu"]],
    ["a list opens over a target that stays", inCard(card, OPENS, LIST), CLICK, ["opened"]],
    ["the card acts on a click on its own background only", inCard(`onclick="if (event.target === this) tell('card')"`), CLICK, ["menu"]],
    ["words beside the target come under the pointer", inCard(card, undefined, `<p style="position:absolute;left:0;top:0;width:300px;height:120px;margin:0;z-index:-1">Words</p>`).replace("<div id=\"card\"", "<div id=\"card\" style=\"z-index:0\""), CLICK, ["menu"]],
    ["the card's handler is set by a script", `${inCard("")}<script>document.getElementById("card").onclick = function () { tell("card"); };</script>`, CLICK, ["menu"]],
    ["the card acts on the pointer's release", inCard(`onpointerup="tell('card')"`), RELEASE, ["menu"]],
    ["the card acts on the mouse's release", inCard(`onmouseup="tell('card')"`), RELEASE, ["menu"]],
    ["the card acts on the release, and the list calls that release off", inCard(`onpointerup="tell('card')"`, OPENS, LIST), RELEASE, ["opened"]],
    ["a card with tabindex -1 whose handler can't be seen", `${inCard('tabindex="-1"')}<script>document.getElementById("card").addEventListener("click", function () { tell("card"); });</script>`, RELEASE, ["menu"]],
    ["a card with tabindex -1 and a list over the target", `${inCard('tabindex="-1"', OPENS, LIST)}<script>document.getElementById("card").addEventListener("click", function () { tell("card"); });</script>`, RELEASE, ["opened"]],
    ["in a shadow root", `<div id="host"></div><script>document.getElementById("host").attachShadow({ mode: "open" }).innerHTML = ${JSON.stringify(CSS + inCard(card))};</script>`, CLICK, ["menu"]],
    ["in an iframe", `<iframe title="Box" style="width:400px;height:250px" srcdoc="${(CSS + TELL + inCard(card)).replace(/&/g, "&amp;").replace(/"/g, "&quot;")}"></iframe>`, CLICK, ["menu"]],
  ] as [string, string, RegExp | null, string[]][]) {
    test(`${what}: ${why ? "the card hears nothing and the press fails" : "control: the card is sent nothing"}`, async () => {
      const r = await plain(html);
      assert.equal(r.look, null);
      if (why) assert.match(r.press ?? "it passed", why);
      else assert.equal(r.press, null);
      assert.deepEqual(r.heard, heard);
    });
  }
  test("a table's row that opens a record, and a button in it that hides", async () => {
    const r = await plain(`<table><tr id="row" onclick="tell('record')"><td>Row 1</td><td style="width:140px"><button id="aim" style="position:static" onmousedown="this.style.visibility = 'hidden'; tell('menu')" onclick="event.stopPropagation()">Quick actions</button></td></tr></table>`);
    assert.match(r.press ?? "it passed", /its click would have gone to <tr id="row">/);
    assert.deepEqual(r.heard, ["menu"]);
  });

  for (const minify of [false, true]) {
    const built = minify ? "React, minified" : "React";
    const AIM = `<button id="aim" style={{ display: gone ? "none" : "block" }} onMouseDown={() => { tell("menu"); leave(); }}>Actions</button>`;
    for (const [what, props, why] of [
      ["onClick", `onClick={() => tell("card")}`, CLICK],
      ["onPointerUp", `onPointerUp={() => tell("card")}`, RELEASE],
      ["onMouseUp", `onMouseUp={() => tell("card")}`, RELEASE],
      ["onClickCapture", `onClickCapture={() => tell("card")}`, CLICK],
      ["an onClick that stops the click and does more", `onClick={(e) => { e.stopPropagation(); tell("card"); }}`, CLICK],
    ] as const) {
      test(`${built}: a card with ${what}`, async () => {
        const r = await react(`<div id="card" ${props}>${AIM}</div>`, minify);
        assert.match(r.press ?? "it passed", why);
        assert.deepEqual(r.heard, ["menu"]);
      });
    }
    for (const [what, jsx, heard] of [
      ["the ordinary click goes up through the card", `<div id="card" onClick={() => tell("card")}><button id="aim" onClick={() => tell("aim")}>Celeste</button></div>`, ["aim", "card"]],
      ["a box that only stops the click, round a target that goes", `<div id="card" onClick={(e) => e.stopPropagation()}>${AIM}</div>`, ["menu"]],
      ["a box that stops it in a block of its own", `<div id="card" onClick={function (e) { e.preventDefault(); e.stopPropagation(); }}>${AIM}</div>`, ["menu"]],
      ["a card outside a box that stops the click", `<section onClick={() => tell("outside")}><div id="card" onClick={(e) => e.stopPropagation()}>${AIM}</div></section>`, ["menu"]],
      ["a portal in the body leaves an empty handler there", `<main>{createPortal(<p>Toast</p>, document.body)}${AIM}</main>`, ["menu"]],
      ["a dialog that opens on the press, its inner box under the pointer", `<main><button id="aim" onMouseDown={() => { tell("menu"); leave(); }}>Open</button>{gone && createPortal(<div role="dialog" tabIndex={-1} style={{ position: "fixed", inset: 0 }}><div onClick={(e) => e.stopPropagation()} style={{ height: 300 }}>Words</div></div>, document.body)}</main>`, ["menu"]],
    ] as [string, string, string[]][]) {
      test(`control: ${built}: ${what}`, async () => {
        const r = await react(jsx, minify);
        assert.equal(r.press, null);
        assert.deepEqual(r.heard, heard);
      });
    }
  }

  describe("a handler round the target is let off only when it surely stops React's own event (HA-1990)", { concurrency: false }, () => {
    const AIM = `<button id="aim" style={{ display: gone ? "none" : "block" }} onMouseDown={() => { tell("menu"); leave(); }}>Actions</button>`;
    for (const minify of [false, true]) {
      for (const handler of ["(e) => e.nativeEvent.stopPropagation()", "(e) => e.nativeEvent.stopImmediatePropagation()", "(e) => { return e.preventDefault(); e.stopPropagation(); }", "(e) => other.stopPropagation()", "(e) => { if (e.detail > 9) e.stopPropagation(); }"]) {
        test(`${minify ? "React, minified" : "React"}: ${handler}: the row outside hears nothing, and the press fails`, async () => {
          const r = await react(`<section onClick={() => tell("row")}><div id="card" onClick={${handler}}>${AIM}</div></section>`, minify);
          assert.match(r.press ?? "it passed", /its click would have gone to <(?:div id="card"|section)>/);
          assert.deepEqual(r.heard, ["menu"]);
        });
      }
    }
    test("what a handler does, by its text", async () => {
      await plain(`<button id="aim">Go</button>`);
      const said = (text: string, inReact: boolean): Promise<string> =>
        page.evaluate(([t, r]) => (window as unknown as { __helpPress: { does(h: unknown, inReact: boolean): string } }).__helpPress.does((0, eval)(`(${t})`), r), [text, inReact] as const);
      for (const [text, inReact, inPage = inReact] of [
        ["(e) => e.stopPropagation()", "stops"],
        ["e=>e.stopPropagation()", "stops"],
        ["$e => void $e.stopPropagation()", "stops"],
        ["(e) => e?.stopPropagation()", "stops"],
        ["function (e) { e.preventDefault(); e.stopPropagation(); }", "stops"],
        ["e=>{e.preventDefault(),e.stopPropagation()}", "stops"],
        ["function onclick(event) {\nevent.preventDefault()\nevent.stopPropagation()\n}", "stops"],
        ["(e) => { /* the card */ e.stopPropagation(); // stays\n }", "stops"],
        ["(e) => { e.preventDefault(); return e.stopPropagation(); }", "stops"],
        ["e=>{return e.preventDefault(),e.stopPropagation()}", "stops"],
        ["(e) => e.preventDefault()", "nothing"],
        ["function noop$1() {}", "nothing"],
        ["() => {}", "nothing"],
        ["(e) => e.stopImmediatePropagation()", "acts", "stops"], // React's event has no such call: it throws, and React goes on
        ["(e) => e.nativeEvent.stopPropagation()", "acts"],
        ["(e) => { return e.preventDefault(); e.stopPropagation(); }", "acts"],
        ["(e) => { return\ne.stopPropagation(); }", "acts"],
        ["(e) => { return /*\n*/ e.stopPropagation(); }", "acts"],
        ["(e) => event.stopPropagation()", "acts"],
        ["() => event.stopPropagation()", "acts"],
        ["(e, x) => x.stopPropagation()", "acts"],
        ["(ae) => e.stopPropagation()", "acts"],
        ["(e) => ae.stopPropagation()", "acts"],
        ["(e) => (e.preventDefault(), e.stopPropagation())", "acts"],
        ["async (e) => e.stopPropagation()", "acts"],
        ["async function (e) { e.stopPropagation(); }", "acts"],
        ["function* (e) { e.stopPropagation(); }", "acts"],
        ["(e) => e.stopPropagation() || tell('card')", "acts"],
        ["(e) => e.stopPropagation", "acts"],
        ["tell.bind(null, 'card')", "acts"],
      ] as [string, string, string?][]) {
        assert.equal(await said(text, true), inReact, `React: ${text}`);
        assert.equal(await said(text, false), inPage, `the page's own: ${text}`);
      }
    });
  });

  describe("a part of the target with a press of its own is not the target (HA-1992)", { concurrency: false }, () => {
    const withIcon = (props: string, inner = "x"): string => `<button id="aim" onPointerDown={() => tell("down")} onClick={() => tell("aim")}><span style={{ display: "block", height: 30 }} ${props}>${inner}</span></button>`;
    for (const minify of [false, true]) {
      const built = minify ? "React, minified" : "React";
      for (const props of ["onPointerDown", "onMouseDown", "onPointerDownCapture", "onMouseDownCapture", "onClickCapture", "onPointerUp"].flatMap((on) => [`aria-hidden="true" ${on}={() => tell("inner")}`, `aria-hidden="true" tabIndex={-1} ${on}={() => tell("inner")}`])) {
        test(`${built}: a decorative part with ${props}: nothing is pressed`, async () => {
          const r = await react(withIcon(props), minify);
          assert.equal(r.look, `<span> in <button id="aim">`);
          assert.match(r.press ?? "it passed", /^nothing was pressed: <span> in <button id="aim"> got the press/);
          assert.deepEqual(r.heard, []);
        });
      }
      test(`${built}: words in the button with onMouseDown, not hidden: nothing is pressed`, async () => {
        const r = await react(withIcon(`onMouseDown={() => tell("inner")}`), minify);
        assert.match(r.press ?? "it passed", /^nothing was pressed/);
        assert.deepEqual(r.heard, []);
      });
      for (const [what, props] of [["a plain icon", `aria-hidden="true"`], ["a plain icon that can't take the focus", `aria-hidden="true" tabIndex={-1}`], ["an icon that only keeps the focus where it is", `aria-hidden="true" onMouseDown={(e) => e.preventDefault()}`]] as const) {
        test(`control: ${built}: ${what} is part of its button`, async () => {
          const r = await react(withIcon(props), minify);
          assert.deepEqual([r.look, r.press, r.heard], [null, null, ["down", "aim"]]);
        });
      }
    }
  });

  for (const [what, html, heard] of [
    ["the ordinary click goes up through the card", inCard(card, `onclick="tell('aim')"`), ["aim", "card"]],
    ["a list over a target in a box that only stops the click", inCard(`onclick="event.stopPropagation()"`, OPENS, LIST), ["opened"]],
    ["a card outside a box that stops the click hears nothing", `<div onclick="tell('outside')">${inCard(`onclick="event.stopPropagation();"`)}</div>`, ["menu"]],
    ["a menu that closes on its own press", `<button style="position:absolute;left:0;top:0">Menu</button><div id="card" role="menu" tabindex="-1" onmousedown="tell('chosen'); this.remove()"><div role="menuitem" id="aim">Rename</div></div>`, ["chosen"]],
    ["a menu whose item goes and which stays", `<div id="card" role="menu" tabindex="-1"><div role="menuitem" id="aim" onmousedown="tell('chosen'); this.remove()">Rename</div></div>`, ["chosen"]],
    ["a dialog that takes the focus round the target", inCard('role="dialog" tabindex="-1"', OPENS, LIST), ["opened"]],
    ["the page's <main> that takes the focus", inCard("").replace(/^<div id="card"/, '<main tabindex="-1" id="card"').replace(/<\/div>$/, "</main>"), ["menu"]],
    ["a card with no action", inCard(""), ["menu"]],
  ] as [string, string, string[]][]) {
    test(`control: ${what}: an ordinary press`, async () => {
      const r = await plain(html);
      assert.deepEqual([r.look, r.press], [null, null]);
      assert.deepEqual(r.heard, heard);
    });
  }
});
