/**
 * Prompt 475: the three questions the video recorder asks of a page, each with every way a page can answer it: what a person can work by
 * itself, what holds an element as drawn, and what a person can type in. No film here: one browser, one page after another.
 */
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { chromium, type Browser, type ElementHandle, type Page } from "playwright";
import { drawnPage } from "../scripts/drawn-page.js";
import { guardPresses, insteadOf, pressOnly } from "../scripts/record-pointer.js";
import { maskedWords } from "../scripts/shoot-core.js";

test("what runs in the page needs nothing the page doesn't have: tsx names a function it finds in one with a helper of its own", () => {
  for (const f of [drawnPage, guardPresses]) assert.doesNotMatch(f.toString(), /__name/, f.name);
});

describe("one page after another, looked at and pressed without a film", { concurrency: false }, () => {
  let browser: Browser;
  let page: Page;
  before(async () => {
    browser = await chromium.launch();
    page = await browser.newPage();
  });
  after(async () => {
    await browser.close();
  });
  /** What the look before a press of `named` says, pointing at the middle of `at`; then the press itself, whatever the look said. */
  const pressAt = async (named: string, at = named): Promise<{ look: string | null; press: string | null; clicks: string[] }> => {
    const el = (await page.locator(named).elementHandle()) as ElementHandle<Element>;
    const box = await page.locator(at).evaluate((e) => {
      const words = document.createRange();
      words.selectNodeContents(e);
      const r = e.getBoundingClientRect().width > 0 ? e.getBoundingClientRect() : words.getBoundingClientRect();
      return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) };
    });
    await page.mouse.move(box.x, box.y);
    await page.evaluate(() => void Object.assign(window, { clicks: [] }));
    const look = await insteadOf(el, box);
    const pressed = await pressOnly(page, el);
    return { look, press: pressed, clicks: await page.evaluate(() => (window as unknown as { clicks: string[] }).clicks) };
  };

  describe("another control inside the target is not the target (HA-1951)", { concurrency: false }, () => {
    const S = `style="display:block;width:120px;height:30px"`;
    for (const [what, inner, js] of [
      ...["a href='#x'", "button type='button'", "input", "input type='checkbox'", "input type='range'", "select", "textarea", "audio controls", "video controls", "iframe srcdoc='x'", "embed type='text/html' src='about:blank'", "object type='text/html' data='about:blank'"].map((tag) => [`<${tag}>`, `<${tag} id="in" ${S}></${tag.split(" ")[0]}>`]),
      ["<summary>", `<details><summary id="in" ${S}>More</summary></details>`],
      ["a link in a drawing", `<svg width="120" height="30"><a id="in" xlink:href="#x"><rect width="120" height="30"></rect></a></svg>`],
      ["a label with a field of its own", `<label id="in" ${S}>Agree <input type="checkbox"></label>`],
      ...["button", "link", "checkbox", "switch", "radio", "tab", "option", "menuitem", "menuitemcheckbox", "menuitemradio", "treeitem", "combobox", "textbox", "searchbox", "spinbutton", "slider", "scrollbar"].map((role) => [`role=${role}`, `<div id="in" role="${role}" ${S}>In</div>`]),
      ["a role in capitals, after one no browser knows", `<div id="in" role="x-pick MenuItem" ${S}>In</div>`],
      ["tabindex=0 and no role", `<div id="in" tabindex="0" ${S}>In</div>`],
      ["tabindex=-1 and no role", `<div id="in" tabindex="-1" ${S}>In</div>`],
      ["editable words", `<div id="in" contenteditable ${S}>In</div>`],
      ["words made editable by style", `<div id="in" ${S.replace('height:30px', 'height:30px;-webkit-user-modify:read-write')}>In</div>`],
      ["a handler in its own markup", `<div id="in" onclick="void 0" ${S}>In</div>`],
      ["a handler set by a script, as React sets one", `<div id="in" ${S}>In</div>`, `document.getElementById("in").onclick = function () {};`],
      ["a custom element that hands its focus on", `<x-pick id="in" ${S}></x-pick>`, `document.getElementById("in").attachShadow({ mode: "open", delegatesFocus: true }).innerHTML = "<div style='height:30px'>In</div><input style='display:none'>";`],
    ] as [string, string, string?][]) {
      test(`${what} in a card: the card isn't pressed there, and the control itself is`, async () => {
        await page.setContent(`<div id="card" style="padding:20px;width:120px">${inner}</div><script>${js ?? ""}</script>`);
        const card = await pressAt("#card", "#in");
        assert.notEqual(card.look, null, "the look let it through");
        assert.notEqual(card.press, null, "the press let it through");
        await page.setContent(`<div id="card" style="padding:20px;width:120px">${inner}</div><script>${js ?? ""}</script>`);
        if (/^<(?:iframe|embed|object|audio|video)/.test(what)) return; // the press goes to a page or to buttons of its own there
        assert.deepEqual({ ...(await pressAt("#in")), clicks: [] }, { look: null, press: null, clicks: [] });
      });
    }
    for (const [what, html] of [
      ["a card's caption", `<div id="aim" role="button" tabindex="0" style="width:200px"><p id="part">Granite Arch</p></div>`],
      ["a card's icon", `<a id="aim" href="#x" style="display:block;width:200px"><svg width="40" height="40"><circle id="part" cx="20" cy="20" r="18"></circle></svg></a>`],
      ["a label's words", `<label id="aim"><b id="part">Remember me</b> <input type="checkbox"></label>`],
      ["a tab's badge", `<div role="tablist"><button id="aim" role="tab">Clients <span id="part" class="badge">3</span></button></div>`],
      ["a picture in a card", `<div id="aim" onclick="void 0" style="width:200px"><img id="part" alt="" width="60" height="40" src="data:,"></div>`],
      ["a link with no address in a card", `<div id="aim" style="width:200px"><a id="part">Granite Arch</a></div>`],
      ["bold words in a field of editable text", `<div id="aim" contenteditable style="width:200px"><p><b id="part">Hello</b></p></div>`],
    ] as const) {
      test(`control: ${what} is the target`, async () => {
        await page.setContent(html);
        assert.deepEqual(await pressAt("#aim", "#part").then(({ look, press }) => [look, press]), [null, null]);
      });
    }
  });

  describe("a decorative icon in a control is part of it (HA-1972)", { concurrency: false }, () => {
    const ICON = `<circle cx="14" cy="14" r="13"></circle>`;
    for (const [what, html] of [
      ["a drawing", `<button id="aim"><svg id="part" width="28" height="28" tabindex="-1" aria-hidden="true">${ICON}</svg></button>`],
      ["a drawing in a hidden box", `<button id="aim"><span aria-hidden="true"><svg id="part" width="28" height="28" tabindex="-1">${ICON}</svg></span></button>`],
      ["a letter of an icon font, in a link", `<a id="aim" href="#x"><i id="part" tabindex="-1" aria-hidden="TRUE">x</i></a>`],
      ["a picture, in a button by its role", `<div id="aim" role="button" tabindex="0" style="width:60px"><img id="part" alt="" width="60" height="40" src="data:," tabindex="-1" aria-hidden="true"></div>`],
    ] as const) {
      test(`${what}: a press on it presses the control`, async () => {
        await page.setContent(html);
        assert.deepEqual(await pressAt("#aim", "#part").then(({ look, press }) => [look, press]), [null, null]);
      });
    }
    const HIDDEN = `id="in" tabindex="-1" aria-hidden="true" style="display:block;width:60px;height:30px"`;
    for (const [what, inner, js] of [
      ["a role", `<span ${HIDDEN} role="checkbox"></span>`],
      ["a role that is no control's", `<span ${HIDDEN} role="img"></span>`],
      ["a handler", `<span ${HIDDEN} onclick="void 0">x</span>`],
      ["a handler for the release, as React keeps one", `<span ${HIDDEN}>x</span>`, `document.getElementById("in").__reactProps$x = { onPointerUp: function () { window.count = 1; } };`],
      ["a button of its own", `<svg width="60" height="30"><foreignObject width="60" height="30"><button ${HIDDEN}>x</button></foreignObject></svg>`],
      ["words to type in", `<span ${HIDDEN} contenteditable>x</span>`],
      ["not hidden", `<span ${HIDDEN.replace('aria-hidden="true"', "")}>x</span>`],
      ["said not to be hidden", `<span ${HIDDEN.replace('"true"', '"false"')}>x</span>`],
    ] as [string, string, string?][]) {
      test(`control: ${what}: still a control of its own in the button`, async () => {
        await page.setContent(`<div id="aim" role="button" tabindex="0" style="width:60px">${inner}</div><script>${js ?? ""}</script>`);
        const r = await pressAt("#aim", "#in");
        assert.notEqual(r.look, null);
        assert.notEqual(r.press, null);
      });
    }
    test("control: in a card that is no control itself, it still counts", async () => {
      await page.setContent(`<div id="aim" style="width:60px"><span ${HIDDEN}>x</span></div>`);
      assert.notEqual((await pressAt("#aim", "#in")).look, null);
    });
  });

  describe("up from what is under the pointer, as the page is drawn (HA-1953)", { concurrency: false }, () => {
    const SAVE = `<button id="aim" onclick="clicks.push('aim')" style="padding:10px 30px"><slot></slot></button>`;
    /** Gives the element its shadow root. */
    const root = (sel: string, html: string): string => `document.querySelector(${JSON.stringify(sel)}).attachShadow({ mode: "open" }).innerHTML = ${JSON.stringify(html)};`;
    for (const [what, html, js, at] of [
      ["a caption in a button's slot", `<x-save><span id="words">Save changes</span></x-save>`, root("x-save", SAVE), "#words"],
      ["bare words in a button's slot", `<x-save id="words">Save changes</x-save>`, root("x-save", SAVE), "#aim"],
      ["the words a slot has when it is given none", `<x-save></x-save>`, root("x-save", SAVE.replace("<slot></slot>", "<slot>Save changes</slot>")), "#aim"],
      ["a caption handed on through two slots", `<x-out><span id="words">Save changes</span></x-out>`, `${root("x-out", "<x-in><slot></slot></x-in>")} document.querySelector("x-out").shadowRoot.querySelector("x-in").attachShadow({ mode: "open" }).innerHTML = ${JSON.stringify(SAVE)};`, "#words"],
      ["a caption in the slot of a shadow root's own part", `<x-save><b id="words">Save changes</b></x-save>`, root("x-save", SAVE.replace("<slot></slot>", "<i><slot></slot></i>")), "#words"],
      ["a target that holds the custom element", `<div id="aim" onclick="clicks.push('aim')" style="width:200px"><x-words><span id="words">Save changes</span></x-words></div>`, root("x-words", "<p><slot></slot></p>"), "#words"],
    ] as const) {
      test(`${what}: the button is pressed, once`, async () => {
        await page.setContent(`${html}<script>window.clicks = [];${js}</script>`);
        assert.deepEqual(await pressAt("#aim", at), { look: null, press: null, clicks: ["aim"] });
      });
    }
    for (const [what, card] of [["a button", SAVE.replace("aim", "in")], ["a link", `<a href="#x" id="in" onclick="clicks.push('in')"><slot></slot></a>`]] as const) {
      test(`${what} drawn round the caption, in a card that is the target: another control`, async () => {
        await page.setContent(`<div id="aim" style="width:200px"><x-save><span id="words">Save changes</span></x-save></div><script>window.clicks = [];${root("x-save", card)}</script>`);
        const r = await pressAt("#aim", "#words");
        assert.match(r.look ?? "", /^<span id="words">$/);
        assert.match(r.press ?? "", /nothing was pressed/);
        assert.deepEqual(r.clicks, []);
      });
    }
  });

  describe("what a person can type in is not among the words (HA-1952)", { concurrency: false }, () => {
    /** The words of the page and of every frame in it, the lines that name a frame left out. */
    const said = async (html: string, js = ""): Promise<string[]> => {
      await page.goto("about:blank");
      await page.setContent(`<p>Ordinary</p>${html}<p>After</p><script>${js}</script>`);
      await page.waitForLoadState("load");
      return (await maskedWords(page, page.frames().slice(1))).split("\n").filter((l) => l !== "" && !l.startsWith("In the frame"));
    };
    const shadow = (html: string): string => `document.querySelector("x-box").attachShadow({ mode: "open" }).innerHTML = ${JSON.stringify(html)};`;
    for (const [what, html, js] of [
      ...["contenteditable", "contenteditable='true'", "contenteditable='TRUE'", "contenteditable='plaintext-only'", "style='-webkit-user-modify:read-write'", "role='textbox'", "role='searchbox'", "role='combobox'", "role='spinbutton'"].map((a) => [a, `<div ${a}><b>Draft</b></div>`]),
      ["<textarea>", "<textarea>Draft</textarea>"],
      ["<select>", "<select><option>Draft</option></select>"],
      ["editable text that a style has locked", "<div contenteditable style='-webkit-user-modify:read-only'>Draft</div>"],
      ["a part of an editor nobody can type in", "<div contenteditable>Draft<span contenteditable='false'>Draft</span></div>"],
      ["an EditContext", "<div id='ec'>Draft</div>", "document.getElementById('ec').editContext = new EditContext();"],
      ["a frame in designMode", `<iframe srcdoc="<p>Draft</p><script>document.designMode='on'</script>"></iframe>`],
      ["a frame whose body is editable", `<iframe srcdoc="<body contenteditable><p>Draft</p></body>"></iframe>`],
      ["a frame inside editable text", `<div contenteditable><iframe srcdoc="<p>Draft</p>"></iframe></div>`],
      ["a frame in a frame inside editable text", `<div contenteditable><iframe srcdoc="<iframe srcdoc='<p>Draft</p>'></iframe>"></iframe></div>`],
      ["a frame in a frame in designMode", `<iframe srcdoc="<iframe srcdoc='<p>Draft</p>'></iframe><script>document.designMode='on'</script>"></iframe>`],
      ["a frame in a shadow root inside editable text", "<div contenteditable><x-box></x-box></div>", shadow(`<iframe srcdoc="<p>Draft</p>"></iframe>`)],
      ["a frame in an editor in a shadow root", "<x-box></x-box>", shadow(`<div contenteditable><iframe srcdoc="<p>Draft</p>"></iframe></div>`)],
      ["a frame in the slot of an editor", `<x-box><iframe srcdoc="<p>Draft</p>"></iframe></x-box>`, shadow("<div contenteditable><slot></slot></div>")],
      ["words in the slot of an editor", "<x-box><span>Draft</span></x-box>", shadow("<div contenteditable><slot></slot></div>")],
    ] as [string, string, string?][]) {
      test(`${what}: left out, and the words round it stay`, async () => {
        assert.deepEqual(await said(html, js), ["Ordinary", "After"]);
      });
    }
    test("a page in designMode has no words of its own", async () => {
      assert.deepEqual(await said("<p>Draft</p>", "document.designMode = 'on';"), []);
    });
    test("control: a frame, a slot and a box nobody types in give their words", async () => {
      assert.deepEqual(await said(`<x-box><span>Slotted</span></x-box><div contenteditable="false">Box</div><iframe srcdoc="<p>Framed</p>"></iframe>`, shadow("<div><slot></slot></div>")), ["Ordinary", "Slotted", "Box", "After", "Framed"]);
    });
    test("a frame in the slot of something covered in a shadow root gives [covered] (HA-1953)", async () => {
      assert.deepEqual(await said(`<x-box><iframe srcdoc="<p>Figure</p>"></iframe></x-box>`, shadow("<div data-help-mask='x'><slot></slot></div>")), ["Ordinary", "After", "[covered]"]);
    });
  });
});
