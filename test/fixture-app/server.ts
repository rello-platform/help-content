/**
 * The shot runner's fixture app (P-9): one static page with a menu, a rate, a date and a time, served on a free
 * 127.0.0.1 port, with its own mode probe and a persona sign-in, the shape PathfinderPro provides (spec §4.6 contract
 * table). Test-only; never shipped (package.json `files`).
 *
 * The page reads its values from `state`, so a test changes one and shoots again. Every request that is not a GET
 * is recorded in `writes` and answered 200: if one arrives, the runner let a write out of the browser.
 */
import { readFileSync } from "node:fs";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";

export const FIXTURE_BRANCH = "br-fixture-demo-123456";
export const FIXTURE_PERSONA = "fixture-officer";

export interface FixtureState {
  /**
   * What the mode probe answers: the demo branch, a 404 (outside the guard), 200 without the demo branch, a redirect,
   * or the demo branch's shape from an app running with nodeEnv "production".
   */
  probe: "demo" | "404" | "not-demo" | "redirect" | "production";
  /** The persona the probe reports (the app's own dev sign-in, signInPath null). */
  persona: string | null;
  headline: string;
  rate: string;
  date: string;
  time: string;
  count: string;
  /** The menu's first item, which opens over the masked count. */
  menuLabel: string;
  /** The "Turn on" button's left offset in CSS pixels. */
  left: number;
  /** HA-1062: the time on /domain's "Can't check right now (checked …)" line. */
  checked: string;
  /** Prompt 313 (R-115): the date and time in Home's Check Your Rate card, "Newest: <name> · Received <date, time>". */
  received: string;
}

export interface Fixture {
  origin: string;
  port: number;
  state: FixtureState;
  /** Every non-GET request the server received, as "<METHOD> <path>". */
  writes: string[];
  /** Prompt 310: the whole body of every POST to /api/upload (a multipart form with a picked file). */
  uploads: Buffer[];
  /** Every request that reached the server, of any kind. */
  asked: number;
  /** Pages a test gives itself, by path: what stands in the body. `tell(<what>)` is there, as on the pages below. */
  pages: Record<string, string>;
  /** Every GET of the mode probe. */
  probes: number;
  /** Every persona the sign-in route was asked for. */
  signIns: string[];
  /** Every WebSocket handshake that reached the server: 0 always, the fence joins none. */
  sockets: number;
  close(): Promise<void>;
}

const PAGE = readFileSync(new URL("./index.html", import.meta.url), "utf8");

const WAIT_HEAD = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Fixture</title><style>body{margin:0;font:16px/1.3 sans-serif}main{padding:8px 12px}</style></head><body>';

/**
 * R-49 fixture pages for the runner's wait and scroll (test/shoot-wait.test.ts):
 *   /late    "Loading your lenders…" with aria-busy, then a slow GET (1.2 s) fills in the marker target;
 *   /hang    the target is there at once, but a GET the server never answers stays in flight;
 *   /never   the target is there at once, but the page stays aria-busy with "Loading…" for good;
 *   /below   the target sits 1,200 px down a tall page (the view is 300 px);
 *   /tall-lazy  as /tall-below, but the target is grey until it is scrolled into view, then aria-busy while a slow GET
 *            (800 ms) loads, then blue: a runner that does not wait again after the scroll captures it grey;
 *   /taller  the target itself is 900 px tall;
 *   /tall-below  a 900 px blue target 1,200 px down the page (R-59: a per-shot height fits it on desktop; on the phone
 *            its top is scrolled into view);
 *   /at-end  a 260 px target is the last thing on the page, so scrolling it to the top is clamped by the page's end and
 *            it lands lower (the room for headroom above it is not there below it: a1-104's Get started list);
 *   /fields  prompt 365: a field with its label right above it, one with its label well clear, one whose label only a
 *            screen reader gets, and a dialog over the words of the page behind it.
 *
 * Prompt 401 (HA-1470): pages that change once, when the runner puts its mask in (it adds an <svg>), so after it has looked:
 *   /frame-comes  an iframe "Late" with an open rate is added, where /frame-before has the same rate in the page, covered;
 *   /frame-fills  the iframe "Late", there and empty from the start, gets its rate;
 *   /frame-plain  an iframe is added with nothing to mask in it;
 *   /mask-remade  the page draws #figure again, so the new one was never covered (`?other`: another rate).
 * Prompt 401 (R-142), for test/still-page.test.ts:
 *   /still   words of the page's own and an empty iframe "Quiet" where /frame-before has its covered rate; nothing moves;
 *   /moving  what moves on a page that stands still: a field with the caret in it, a CSS animation, a spinner turned by CSS and
 *            one turned by script. Typing in the field counts its characters.
 *   /gap     what comes after the covers are on and before the watch (HA-1590), as the first mask style goes in: a bright figure
 *            `.rate`, or with `?words` the page's own words change and change back.
 * Prompt 426 (R-148):
 *   /drawing  an SVG with a bright rate and a teal label beside it. `mark=` says what is marked: text (as it is when none is named),
 *             part (a <tspan>), group (the <g> round it), id (nothing: the shot's own mask names #rate), none, or stubborn (it
 *             insists on being seen). `v=2`: another rate. `gap`: the drawing comes as the first mask style goes in.
 *   /asks     asks for things the runner stops, each with a figure in its address: another origin, a redirect to one, one that
 *             goes round in a circle, and one whose target is no address.
 * Prompt 401 (HA-1471, HA-1472), covers the pictures' colours tell nothing about:
 *   /pale    a pale figure in two halves on white, whose change is too faint for the picture comparison;
 *   /grey    a flat patch of the cover's own colour, which gets words with `?words`; nothing on it is masked;
 *   /dimmed  a figure under a dialog's grey backdrop.
 * Prompt 469, pages that move under the video recorder's pointer (test/record-pointer.test.ts). A press sends
 * POST /api/pressed/<what was pressed>:
 *   /side-menu  Rallyroo's: a menu 152 px wide under the pointer and 40 px without it (its button too), and three tabs 100 px wide beside it. It
 *               sends where the pointer went since the menu's press too, as /api/pressed/<tab>/<x>-<x>-…;
 *   /runs-away  a button that is somewhere else whenever the pointer gets to it; /drifts  one that never stops moving;
 *   /shifts     a button that moves once the pointer rests on it, at the second picture of that (the caption's), and leaves
 *               another in its place;
 *   /redrawn    a button the page draws anew, elsewhere, while the pointer is on its way;
 *   /covered    a button under a bar that stays at the top (`?through`: the bar lets presses through);
 *   /boxed      an iframe with a border and padding, 90 px down, whose buttons are 12 px high (`?covered`: under a bar; `?scaled`: drawn
 *               1.4 times as large);
 *   /shadow     a button in a shadow root (`?covered`: under a bar in the same root);
 *   /labelled   a tick box under its own label (`?link`: the label holds a link there; `?inside`: the box is in the middle of the label);
 *   /swaps      Save, with Cancel exactly under it: `?move` Save goes at the second mouse move on one spot, `?look` right after it was looked
 *               at, `?down` when the press starts, `?rewritten` as ?look on a page that wrote itself anew; `?list` a list opens over Save;
 *   /card       a card that is one link, with a button on it (`?goes`: the button goes when the press starts);
 *   /typed      what a person types in or picks from, with words in it, and two fields that are read-only;
 *   /framed     words in an iframe in a box: `?covered` a cover on the box, `?hidden` the box is hidden, `?clear` it is see-through;
 *   /smooth     a button 1,200 px down a page that scrolls smoothly, with another above it;
 *   /states     a field that Enter adds a state from, a button that takes the focus, and the same field in an iframe.
 */
const TELL = `function tell(what) { fetch("/api/pressed/" + what, { method: "POST" }); }`;
const SQUARE = "position:absolute;width:100px;height:44px;margin:0";
const STATE_FIELD = (id: string, what: string): string => `<input id="${id}" aria-label="State" style="height:30px" onkeydown="if (event.key === 'Enter' &amp;&amp; this.value) { fetch('/api/pressed/${what}-' + this.value, { method: 'POST' }); this.value = ''; }">`;
const ONCE_MASKED = (js: string): string => `<script>
new MutationObserver(function (rs, me) {
  if (!rs.some(function (r) { return [].some.call(r.addedNodes, function (n) { return n.nodeName.toLowerCase() === "svg"; }); })) return;
  me.disconnect();
  ${js}
}).observe(document.body, { childList: true });
</script>`;
const LATE_PLACE = "border:0;margin:0;position:absolute;left:12px;top:60px;width:70px;height:24px";
const LATE_RATE = `<span data-help-mask='rate'>6.125%</span>`;
const lateFrame = (html: string): string => ONCE_MASKED(`var f = document.createElement("iframe"); f.title = "Late"; f.style.cssText = "${LATE_PLACE}"; document.body.append(f); f.contentDocument.body.style.margin = 0; f.contentDocument.body.innerHTML = "${html}";`);
const WAIT_PAGES: Record<string, string> = {
  "/side-menu": `${WAIT_HEAD}<style>nav{position:absolute;left:0;top:0;bottom:0;width:40px;overflow:hidden;background:#e5e7eb}nav:hover{width:152px}#tabs{position:absolute;left:40px;top:60px;display:flex}nav:hover + #tabs{left:152px}button{width:100px;height:44px}nav button{width:100%;margin-top:120px}</style>
<nav data-help="side-menu"><button type="button" id="settings">Settings</button></nav><div id="tabs"><button type="button" id="tab-a">A</button><button type="button" id="tab-b">B</button><button type="button" id="tab-c">C</button></div><script>${TELL}
var went = null;
document.getElementById("settings").onclick = function () { went = []; };
document.onmousemove = function (e) { if (went) went.push(Math.round(e.clientX)); };
document.getElementById("tabs").onclick = function (e) { tell(e.target.id + "/" + (went || []).join("-")); };
</script></body></html>`,
  "/runs-away": `${WAIT_HEAD}<button type="button" id="it" style="${SQUARE};left:40px;top:100px" onclick="tell('it')">Save</button><script>${TELL}
var it = document.getElementById("it"), n = 0; it.onmouseover = function () { n += 1; it.style.left = n % 2 ? "240px" : "40px"; };
</script></body></html>`,
  "/drifts": `${WAIT_HEAD}<button type="button" id="it" style="${SQUARE};left:40px;top:100px" onclick="tell('it')">Save</button><script>${TELL}
var it = document.getElementById("it"), n = 0; (function on() { n += 1; it.style.left = 40 + Math.abs(200 - (n * 3) % 400) + "px"; requestAnimationFrame(on); })();
</script></body></html>`,
  "/shifts": `${WAIT_HEAD}<button type="button" id="it" style="${SQUARE};left:40px;top:100px" onclick="tell('it')">Save</button><button type="button" id="other" style="${SQUARE};left:200px;top:100px" onclick="tell('other')">Delete</button><script>${TELL}
var it = document.getElementById("it"), taken = 0, watch;
document.onmousemove = function () { taken = 0; };
Object.defineProperty(window, "__helpShotWatch", { get: function () { return watch; }, set: function (w) { watch = w; taken += 1; if (taken === 2 && it.matches(":hover")) { it.style.left = "200px"; document.getElementById("other").style.left = "40px"; } } });
</script></body></html>`,
  "/redrawn": `${WAIT_HEAD}<button type="button" class="it" style="${SQUARE};left:40px;top:60px" onclick="tell('old')">Save</button><script>${TELL}
var n = 0; document.onmousemove = function () { n += 1; if (n !== 5) return; var b = document.createElement("button"); b.className = "it"; b.textContent = "Save"; b.style.cssText = "${SQUARE};left:240px;top:200px"; b.onclick = function () { tell("new"); }; document.querySelector(".it").replaceWith(b); };
</script></body></html>`,
  "/covered": `${WAIT_HEAD}<div data-help="top-bar" id="bar" style="position:fixed;left:0;right:0;top:0;height:60px;background:#d1d5db;z-index:2"><span>7.875%</span></div><button type="button" id="it" style="${SQUARE};left:40px;top:8px;padding:0" onclick="tell('it')"><b style="display:block;line-height:40px">Save</b></button><script>${TELL} if (location.search) document.getElementById("bar").style.pointerEvents = "none";</script></body></html>`,
  "/boxed": `${WAIT_HEAD}<iframe title="Box" style="position:absolute;left:60px;top:90px;width:260px;height:120px;border:9px solid #6b7280;padding:11px" srcdoc="<body style='margin:0'><style>button{display:block;width:200px;height:12px;border:0;padding:0;font:9px sans-serif}</style><script>${TELL.replace(/"/g, "'")}</script><button onclick='tell(1)'>One</button><button onclick='tell(2)'>Two</button><button onclick='tell(3)'>Three</button></body>"></iframe><div data-help="top-bar" id="bar" hidden style="position:absolute;left:0;right:0;top:80px;height:100px;background:#d1d5db"></div><script>if (location.search === "?covered") document.getElementById("bar").hidden = false;
if (location.search === "?late") { var from = document.elementFromPoint; document.elementFromPoint = function (x, y) { var hit = from.call(document, x, y); document.getElementById("bar").hidden = false; return hit; }; }
if (location.search === "?scaled") document.querySelector("iframe").style.cssText += ";transform-origin:0 0;transform:scale(1.4)";</script></body></html>`,
  "/shadow": `${WAIT_HEAD}<div id="host"></div><script>${TELL}
var root = document.getElementById("host").attachShadow({ mode: "open" });
root.innerHTML = "<button type='button' id='it' style='${SQUARE};left:40px;top:60px'>Save</button><div id='bar' style='position:absolute;left:0;right:0;top:50px;height:60px;background:#d1d5db'></div>";
root.getElementById("it").onclick = function () { tell("it"); };
if (!location.search) root.getElementById("bar").remove();
</script></body></html>`,
  "/labelled": `${WAIT_HEAD}<input type="checkbox" id="it" style="position:absolute;left:40px;top:60px;width:24px;height:24px;margin:0" onchange="tell('it')"><label for="it" id="words" style="position:absolute;left:30px;top:50px;width:200px;height:44px;background:#e5e7eb">I agree</label><script>${TELL}
if (location.search === "?inside") { var box = document.getElementById("it"); box.style.left = "88px"; box.style.top = "10px"; document.getElementById("words").append(box); }
if (location.search === "?link") document.getElementById("words").innerHTML = "<a id='terms' href='#terms' style='display:block;height:44px'>The terms</a>";
</script></body></html>`,
  "/swaps": `${WAIT_HEAD}<button type="button" id="other" style="${SQUARE};left:100px;top:100px">Cancel</button><button type="button" id="it" style="${SQUARE};left:100px;top:100px">Save</button><div id="list" hidden style="position:absolute;left:90px;top:90px;width:200px;height:150px;background:#fff">Utah</div><script>${TELL}
var it = document.getElementById("it"), other = document.getElementById("other"), how = location.search, last = "", from = Document.prototype.elementFromPoint;
["pointerdown", "mousedown", "click"].forEach(function (t) { other.addEventListener(t, function () { tell("other-" + t); }); });
it.addEventListener("click", function () { tell("it"); });
if (location.search === "?look") window.addEventListener("pointerdown", function (e) { if (e.target === other) tell("window"); }, true);
if (how === "?move") document.onmousemove = function (e) { var at = e.clientX + "," + e.clientY; if (at === last) it.remove(); last = at; };
if (how === "?look") document.elementFromPoint = function (x, y) { var hit = from.call(document, x, y); it.remove(); return hit; };
if (how === "?down") it.addEventListener("pointerdown", function () { it.remove(); });
if (how === "?list") it.addEventListener("pointerdown", function () { tell("opened"); document.getElementById("list").hidden = false; });
if (how === "?rewritten") onload = function () { var html = document.documentElement.outerHTML.replace("location.search", "'?look'"); document.open(); document.write(html); document.close(); };
</script></body></html>`,
  "/card": `${WAIT_HEAD}<a id="card" href="#card" style="position:absolute;left:40px;top:40px;width:200px;height:100px;background:#e5e7eb">Granite Arch</a><div id="wrap" style="position:absolute;left:90px;top:68px"><button type="button" id="star" style="width:100px;height:44px">Star</button></div><script>${TELL}
var card = document.getElementById("card"), star = document.getElementById("star"); card.append(document.getElementById("wrap")); document.getElementById("wrap").style.cssText = "position:absolute;left:50px;top:28px";
card.onclick = function (e) { tell(e.target === star ? "star" : "card"); };
if (location.search === "?goes") star.addEventListener("mousedown", function () { star.style.display = "none"; });
</script></body></html>`,
  "/typed": `${WAIT_HEAD}<p>Notes</p><textarea id="area" style="height:30px">AreaWords</textarea><div id="edit" contenteditable style="min-height:20px">EditWords <span contenteditable="false">ChipWords</span></div><select size="2"><option>PickWords</option></select><input id="it" readonly value="InputWords" style="height:30px"><textarea id="locked" readonly style="height:30px">LockedWords</textarea><script>${TELL}
document.onkeydown = function (e) { if (e.key === "Enter") tell("enter"); };</script></body></html>`,
  "/framed": `${WAIT_HEAD}<p>Above</p><div id="box"><iframe id="preview" title="Preview" style="width:260px;height:80px" srcdoc="<p>FrameWords</p>"></iframe></div><script>
var box = document.getElementById("box"); if (location.search === "?hidden") box.style.visibility = "hidden"; if (location.search === "?clear") box.style.opacity = 0;</script></body></html>`,
  "/smooth": `${WAIT_HEAD}<style>html{scroll-behavior:smooth}</style><main><div style="height:1150px">Top of the page</div><button type="button" style="min-height:44px;display:block" onclick="tell('above')">Above</button><button type="button" id="it" style="min-height:44px;display:block" onclick="tell('it')">Save</button><div style="height:600px"></div></main><script>${TELL}</script></body></html>`,
  "/states": `${WAIT_HEAD}<main>${STATE_FIELD("state", "added")}<button type="button" id="other" style="min-height:44px">Other</button></main><iframe title="Box" style="width:260px;height:80px" srcdoc="${STATE_FIELD("inner", "inner").replace(/"/g, "&quot;")}"></iframe></body></html>`,
  "/late": `${WAIT_HEAD}<main id="m" aria-busy="true"><p>Loading your lenders…</p></main><script>
fetch("/api/slow?ms=1200").then(function (r) { return r.json(); }).then(function (b) {
  var m = document.getElementById("m");
  m.innerHTML = '<button type="button" data-help="late-target">' + b.lenders[0] + "</button>";
  m.setAttribute("aria-busy", "false");
});
</script></body></html>`,
  // Prompt 410: as Next's dev client does: a refused socket is tried again, and after 3 refusals the page reloads itself.
  "/dev-socket": `${WAIT_HEAD}<main><input id="n" aria-label="Name" oninput="document.getElementById('kept').hidden = this.value !== 'Megan'"><button type="button" id="kept" hidden style="min-height:44px">Still here</button></main><script>var refused = 0;
function connect() { var w = new WebSocket("ws://" + location.host + "/hmr"); w.onclose = function () { refused += 1; if (refused > 3) { location.replace(location.href); return; } setTimeout(connect, 100); }; }
connect();
</script></body></html>`,
  "/hang": `${WAIT_HEAD}<main><button type="button" data-help="late-target">Lender A</button></main><script>fetch("/api/hang").catch(function () {});</script></body></html>`,
  "/never": `${WAIT_HEAD}<main><button type="button" data-help="late-target">Lender A</button><div aria-busy="true"><p>Loading…</p></div></main></body></html>`,
  "/below": `${WAIT_HEAD}<main><div style="height:1200px">Top of the page</div><button type="button" data-help="late-target" style="min-height:44px">Lender A</button><div style="height:400px"></div></main></body></html>`,
  "/at-end": `${WAIT_HEAD}<main><div style="height:400px">Top of the page</div><div data-help="late-target" style="height:260px;background:#eee">The last card</div></main></body></html>`,
  "/tall-below": `${WAIT_HEAD}<main><div style="height:1200px">Top of the page</div><div data-help="late-target" style="height:900px;background:#1d4ed8;color:#fff">A tall blue card</div><div style="height:200px"></div></main></body></html>`,
  "/tall-lazy": `${WAIT_HEAD}<main><div style="height:1200px">Top of the page</div><div id="t" data-help="late-target" style="height:900px;background:#9ca3af">A tall card</div><div style="height:200px"></div></main><script>
var t = document.getElementById("t");
new IntersectionObserver(function (es, io) {
  if (!es.some(function (e) { return e.isIntersecting; })) return;
  io.disconnect();
  t.setAttribute("aria-busy", "true");
  fetch("/api/slow?ms=800").then(function (r) { return r.text(); }).then(function () { t.style.background = "#1d4ed8"; t.setAttribute("aria-busy", "false"); });
}).observe(t);
</script></body></html>`,
  "/fields": `${WAIT_HEAD}<main style="font:14px/14px sans-serif">
<div id="near-field" style="width:300px"><label for="near" style="display:block">Time zone</label><div id="near-box"><input id="near" style="display:block;width:300px;height:44px"></div></div>
<div style="width:300px;margin-top:20px"><label for="far" style="display:block;margin-bottom:12px">Weekly hours</label><input id="far" style="display:block;width:300px;height:44px"></div>
<div style="position:relative;margin-top:20px;width:300px"><label for="quiet" style="position:absolute;top:-6px;width:1px;height:1px;overflow:hidden">Search</label><input id="quiet" style="display:block;width:300px;height:44px"></div>
<div id="dialog" role="dialog" aria-label="Confirm" style="position:absolute;box-sizing:border-box;left:340px;top:40px;width:120px;height:100px;background:#fff;border:1px solid #6b7280;padding:16px">Sure?</div>
</main></body></html>`,
  "/frame-before": `${WAIT_HEAD}<main>Your page</main><p data-help-mask="rate" style="${LATE_PLACE}">6.125%</p></body></html>`,
  "/frame-comes": `${WAIT_HEAD}<main>Your page</main>${lateFrame(LATE_RATE)}</body></html>`,
  "/frame-plain": `${WAIT_HEAD}<main>Your page</main>${lateFrame("Hello")}</body></html>`,
  "/frame-fills": `${WAIT_HEAD}<main>Your page</main><iframe title="Late" style="${LATE_PLACE}"></iframe>${ONCE_MASKED(`document.querySelector("iframe").contentDocument.body.innerHTML = "${LATE_RATE}";`)}</body></html>`,
  "/mask-remade": `${WAIT_HEAD}<main><p id="figure"></p></main><script>var rate = location.search ? "7.875%" : "6.125%"; document.getElementById("figure").textContent = rate;</script>${ONCE_MASKED('var p = document.createElement("p"); p.id = "figure"; p.textContent = rate; document.getElementById("figure").replaceWith(p);')}</body></html>`,
  "/still": `${WAIT_HEAD}<main><p id="own">Your page</p></main><iframe title="Quiet" style="${LATE_PLACE}"></iframe></body></html>`,
  "/moving": `${WAIT_HEAD}<style>@keyframes turn{to{transform:rotate(1turn)}}@keyframes glow{50%{opacity:.4}}.turn{width:24px;height:24px;border:4px solid #1d4ed8;border-top-color:transparent;border-radius:50%}</style>
<main><input id="field" autofocus style="height:44px"><p id="count">0 characters</p><p style="animation:glow .7s infinite">Saved</p><div class="turn" style="animation:turn .6s linear infinite"></div><div class="turn" id="by-script"></div></main><script>
var field = document.getElementById("field"), wheel = document.getElementById("by-script"), a = 0;
field.oninput = function () { document.getElementById("count").textContent = field.value.length + " characters"; };
(function turn() { a += 6; wheel.style.transform = "rotate(" + a + "deg)"; requestAnimationFrame(turn); })();
field.focus();
</script></body></html>`,
  "/gap": `${WAIT_HEAD}<main><p id="own">Your page</p></main><script>
new MutationObserver(function (rs, me) {
  if (!document.getElementById("help-shot-mask-style")) return;
  me.disconnect();
  var words = document.getElementById("own").firstChild;
  if (location.search) { words.data = "6.125%"; words.data = "Your page"; }
  else document.querySelector("main").insertAdjacentHTML("beforeend", "<p class='rate' style='width:120px;background:#f0f;color:#f0f'>6.125%</p>");
}).observe(document, { subtree: true, childList: true });
</script></body></html>`,
  "/drawing": `${WAIT_HEAD}<main><div id="chart" style="height:80px"></div></main><script>
var q = new URLSearchParams(location.search), rate = q.get("v") === "2" ? "6.125%" : "7.875%", mark = "data-help-mask='rate'", m = q.get("mark") || "text";
var on = { text: mark, id: "id='rate'", none: "", part: "", group: "", shown: "style='visibility:visible'", stubborn: mark + " style='visibility:visible !important'" }[m];
var label = "<text x='12' y='44' font-size='36' fill='#f0f' stroke='#f0f' " + on + ">" + (m === "part" ? "<tspan " + mark + ">" + rate + "</tspan>" : rate) + "</text>";
var drawing = "<svg width='400' height='60'><g " + (m === "group" || m === "shown" ? mark : "") + ">" + label + "</g><text x='220' y='44' font-size='36' fill='#0d9488'>Rate</text></svg>";
var draw = function () { document.getElementById("chart").innerHTML = drawing; };
if (q.has("gap")) new MutationObserver(function (rs, me) { if (document.getElementById("help-shot-mask-style")) { me.disconnect(); draw(); } }).observe(document, { subtree: true, childList: true });
else draw();
</script></body></html>`,
  "/asks": `${WAIT_HEAD}<main>Your page</main><img alt="" src="http://192.0.2.1/panel?rate=7.875#7.875"><img alt="" src="/bounce/away?rate=7.875"><img alt="" src="/bounce/round?rate=7.875"><img alt="" src="/bounce/nowhere?rate=7.875"><img alt="" src="/bounce/drop?rate=7.875"></body></html>`,
  "/pale": `${WAIT_HEAD}<main><div id="value" style="display:flex;width:128px;height:48px;font:bold 28px/48px sans-serif;color:#dadada"><span id="left" style="width:64px">6.2</span><span id="right" style="width:64px">50%</span></div></main></body></html>`,
  "/grey": `${WAIT_HEAD}<main><div style="width:200px;height:60px;background:#E5E7EB"><span id="words"></span></div></main><script>if (location.search) document.getElementById("words").textContent = "Saved";</script></body></html>`,
  "/dimmed": `${WAIT_HEAD}<main><p><span id="figure">6.1%</span></p></main><div style="position:fixed;inset:0;background:rgba(17,24,39,.5)"></div></body></html>`,
  "/taller": `${WAIT_HEAD}<main><div data-help="late-target" style="height:900px;background:#eee">A very tall card</div></main></body></html>`,
};

function previewPage(s: FixtureState): string {
  const doc = `<!doctype html><html><head></head><body style="margin:0;background:#fff;font:16px sans-serif"><p style="margin:8px">Rates <span data-help-mask="rate">${escapeHtml(s.rate)}</span></p></body></html>`;
  return (
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Signature</title><style>body{margin:0;background:#fff;font:16px sans-serif}iframe{border:0;width:420px;height:80px;display:block}button{min-height:44px}</style></head>` +
    `<body><button type="button" data-help="account-menu-button">Menu</button><div id="save">Save changes</div><iframe sandbox="" title="Preview" srcdoc="${escapeHtml(doc)}"></iframe></body></html>`
  );
}

export function defaultState(): FixtureState {
  return { probe: "demo", persona: FIXTURE_PERSONA, headline: "Today's rates", rate: "6.125%", date: "Dec 10", time: "9:48 AM", count: "12 quotes", menuLabel: "My Rates", left: 12, checked: "05:38 PM", received: "Dec 1, 2026, 12:00 PM" };
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function render(state: FixtureState, persona: string): string {
  return PAGE.replace("{{HEADLINE}}", escapeHtml(state.headline))
    .replace("{{RATE}}", escapeHtml(state.rate))
    .replace("{{DATE}}", escapeHtml(state.date))
    .replace("{{TIME}}", escapeHtml(state.time))
    .replace("{{COUNT}}", escapeHtml(state.count))
    .replace("{{MENU_LABEL}}", escapeHtml(state.menuLabel))
    .replace("{{LEFT}}", String(Math.round(state.left)))
    .replace("{{PERSONA}}", escapeHtml(persona));
}

function cookiePersona(req: IncomingMessage): string {
  const m = /(?:^|;\s*)fixture_persona=([a-z0-9-]+)/.exec(req.headers.cookie ?? "");
  return m?.[1] ?? "";
}

/**
 * Prompt 550: a test's app never lets go of an idle connection (Node's own server does, after 6 s). Playwright keeps one for its
 * next request, and a test process that a busy machine held up would ask on a connection that is gone. Closing the app ends them.
 */
export function staysOpen(server: { keepAliveTimeout: number }): void {
  server.keepAliveTimeout = 0;
}

export async function startFixture(initial: Partial<FixtureState> = {}): Promise<Fixture> {
  const state: FixtureState = { ...defaultState(), ...initial };
  const writes: string[] = [];
  const signIns: string[] = [];
  const uploads: Buffer[] = [];
  const fixture = { state, writes, uploads, pages: {}, asked: 0, probes: 0, signIns, sockets: 0 } as Fixture;
  const server: Server = createServer((req: IncomingMessage, res: ServerResponse) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    fixture.asked += 1;
    const send = (status: number, type: string, body: string, headers: Record<string, string> = {}) => {
      res.writeHead(status, { "Content-Type": type, "Cache-Control": "no-store", ...headers });
      res.end(body);
    };
    if (req.method !== "GET") {
      writes.push(`${req.method ?? "?"} ${url.pathname}`);
      if (url.pathname === "/api/upload") {
        const chunks: Buffer[] = [];
        req.on("data", (c: Buffer) => chunks.push(c));
        req.on("end", () => {
          uploads.push(Buffer.concat(chunks));
          send(200, "application/json", "{\"saved\":true}");
        });
        return;
      }
      req.resume();
      send(200, "application/json", "{\"saved\":true}");
      return;
    }
    if (url.pathname === "/api/dev/help-shoot-mode") {
      fixture.probes += 1;
      if (state.probe === "404") return send(404, "application/json", "{\"error\":\"Not found\"}");
      if (state.probe === "redirect") return send(302, "text/plain", "", { Location: "https://example.com/api/dev/help-shoot-mode" });
      if (state.probe === "not-demo") return send(200, "application/json", "{\"ok\":true}");
      if (state.probe === "production") return send(200, "application/json", JSON.stringify({ helpShoot: { dbBranch: FIXTURE_BRANCH, dbEndpoint: "ep-fixture-demo-123456", nodeEnv: "production", persona: state.persona } }));
      return send(200, "application/json", JSON.stringify({ helpShoot: { dbBranch: FIXTURE_BRANCH, dbEndpoint: "ep-fixture-demo-123456", nodeEnv: "development", persona: state.persona } }));
    }
    if (url.pathname === "/api/dev/fixture-session") {
      const persona = url.searchParams.get("persona") ?? "";
      if (!/^[a-z0-9-]+$/.test(persona)) return send(400, "text/plain", "persona?");
      signIns.push(persona);
      return send(200, "text/plain", "signed in", { "Set-Cookie": `fixture_persona=${persona}; Path=/; HttpOnly; SameSite=Lax` });
    }
    if (url.pathname === "/" || url.pathname === "/rates") return send(200, "text/html; charset=utf-8", render(state, cookiePersona(req) || state.persona || ""));
    // R-49 (the runner waits for the page): pages that load late, never settle, or put a marker target off screen.
    if (url.pathname === "/api/slow") {
      const ms = Math.min(5_000, Math.max(0, Number(url.searchParams.get("ms")) || 0));
      setTimeout(() => send(200, "application/json", "{\"lenders\":[\"Lender A\"]}"), ms);
      return;
    }
    // For /asks: one hangs up, the others answer a redirect the runner won't follow.
    if (url.pathname === "/bounce/drop") return void req.socket.destroy();
    const bounce = { "/bounce/away": "http://192.0.2.1/after?rate=7.875", "/bounce/round": "/bounce/round?rate=7.875", "/bounce/nowhere": "http://[?rate=7.875" }[url.pathname];
    if (bounce !== undefined) return send(302, "text/plain", "", { Location: bounce });
    if (url.pathname === "/api/hang") return; // never answered: a request that does not settle
    // HA-1062: Check Your Rate's domain panel after a check it couldn't complete; the line carries the check's time.
    // Prompt 313: Home's Check Your Rate card as PathfinderPro draws it (GatewayHome.tsx CyrCard): one <time> in `data-home-newest`.
    if (url.pathname === "/home-card")
      return send(200, "text/html; charset=utf-8", `${WAIT_HEAD}<main><h2>Check Your Rate</h2><p>2 quotes</p><p data-home-newest="">Newest: <b>Priya Nakamura</b> · Received <time datetime="2026-12-01T12:00:00Z">${escapeHtml(state.received)}</time></p><button type="button" id="done" style="min-height:44px">Done</button></main></body></html>`);
    if (url.pathname === "/domain")
      return send(200, "text/html; charset=utf-8", `${WAIT_HEAD}<main><h2>Use your own domain</h2><p>rates.example.test</p><p>Waiting for your DNS record</p><p id="note">Can't check right now (checked ${escapeHtml(state.checked)})</p><button type="button" id="done" style="min-height:44px">Done</button></main></body></html>`);
    // Prompt 310: a button that opens the file picker and a Send that posts the picked file as a multipart form, as Match my design does.
    if (url.pathname === "/upload")
      return send(
        200,
        "text/html; charset=utf-8",
        `${WAIT_HEAD}<main><button type="button" id="pick" style="min-height:44px" onclick="document.getElementById('f').click()">Choose a file</button><input type="file" id="f" hidden onchange="document.getElementById('name').textContent=this.files[0].name"><span id="name"></span><button type="button" id="send" style="min-height:44px" onclick="var d=new FormData();d.append('screenshot',document.getElementById('f').files[0]);d.append('notes','made-up notes');fetch('/api/upload',{method:'POST',body:d})">Send</button></main></body></html>`,
      );
    // A signature preview as PathfinderPro draws it: an iframe with scripts off, on no origin of its own.
    if (url.pathname === "/preview") return send(200, "text/html; charset=utf-8", previewPage(state));
    const own = fixture.pages[url.pathname];
    if (own !== undefined) return send(200, "text/html; charset=utf-8", `${WAIT_HEAD}<script>${TELL}</script>${own}</body></html>`);
    const waitPage = WAIT_PAGES[url.pathname];
    if (waitPage !== undefined) return send(200, "text/html; charset=utf-8", waitPage);
    send(404, "text/plain", "not found");
  });
  staysOpen(server);
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve());
  });
  server.on("upgrade", (_req, socket) => {
    fixture.sockets += 1;
    socket.destroy();
  });
  const port = (server.address() as AddressInfo).port;
  fixture.port = port;
  fixture.origin = `http://127.0.0.1:${port}`;
  fixture.close = () =>
    new Promise<void>((resolve) => {
      server.closeAllConnections();
      server.close(() => resolve());
    });
  return fixture;
}
