/**
 * The mask painter in a frame with scripts off (`<iframe sandbox="" srcdoc>`, PathfinderPro's signature Preview).
 * Playwright's addStyleTag waits for the style's load event, which never fires in such a frame, so paintMasks puts its
 * rules in with evaluate. Prompt 365: a frame it isn't given, but that holds a mask, is refused. Needs Chromium (npm run test:shoot), like shoot.test.ts.
 */
import assert from "node:assert/strict";
import type { EventEmitter } from "node:events";
import { after, afterEach, before, beforeEach, describe, test } from "node:test";
import { chromium, type Browser, type BrowserContext, type Frame, type Page } from "playwright";
import { captureMasked, Codec, paintMasks, ShotFailure } from "../scripts/shoot-core.js";

const TITLE = "Your signature, as it will look in an email";
const srcdoc = (rate: string) =>
  `<!doctype html><html><head></head><body style="margin:0;background:#fff;font:16px sans-serif">` +
  `<p style="margin:8px">Megan Sample</p><p style="margin:8px"><span data-help-mask="rate">${rate}</span> · <span data-help-mask="rate">${rate} APR</span></p></body></html>`;

const pageHtml = (rate: string) =>
  `<!doctype html><html><head><style>body{margin:0;background:#fff}iframe{border:0;width:420px;height:120px;display:block}</style></head>` +
  `<body><iframe sandbox="" title="${TITLE}" srcdoc="${srcdoc(rate).replace(/&/g, "&amp;").replace(/"/g, "&quot;")}"></iframe></body></html>`;

let browser: Browser;
let context: BrowserContext;
let page: Page;

before(async () => {
  browser = await chromium.launch();
});
after(async () => {
  await browser.close();
});
beforeEach(async () => {
  context = await browser.newContext({ viewport: { width: 440, height: 140 } });
  page = await context.newPage();
});
afterEach(async () => {
  await context.close();
});

async function previewFrame(rate: string): Promise<Frame> {
  await page.setContent(pageHtml(rate));
  const el = await page.locator(`iframe[title="${TITLE}"]`).elementHandle();
  const frame = await el?.contentFrame();
  assert.ok(frame, "the preview frame has a document");
  await frame.locator("[data-help-mask]").first().waitFor();
  return frame;
}

const paint = (frame: Frame) => paintMasks({ hide: [] }, page, { mask: [] }, [frame]);

describe("the mask painter in a frame with scripts off", () => {
  test("it finishes, and every masked figure in the frame is painted", { timeout: 15_000 }, async () => {
    const frame = await previewFrame("6.250%");
    await paint(frame);
    const colors = await frame.locator("[data-help-mask]").evaluateAll((els) => els.map((e) => getComputedStyle(e).color));
    assert.deepEqual(colors, ["rgba(0, 0, 0, 0)", "rgba(0, 0, 0, 0)"]);
  });

  test("two different rates give the same picture, byte for byte (control: unpainted they differ)", { timeout: 30_000 }, async () => {
    const shot = async (rate: string, painted: boolean): Promise<Buffer> => {
      const frame = await previewFrame(rate);
      if (painted) await paint(frame);
      return page.screenshot({ type: "png", animations: "disabled", caret: "hide" });
    };
    assert.ok(!(await shot("6.250%", false)).equals(await shot("7.875%", false)), "control: unpainted rates show");
    assert.ok((await shot("6.250%", true)).equals(await shot("7.875%", true)), "a painted rate shows");
  });

  test("painting twice adds one style and one filter", { timeout: 15_000 }, async () => {
    const frame = await previewFrame("6.250%");
    await paint(frame);
    await paint(frame);
    assert.equal(await frame.locator("style#help-shot-mask-style").count(), 1);
    assert.equal(await frame.locator("filter#help-shot-mask-fill").count(), 1);
  });
});

describe("prompt 365: a frame that holds a mask but isn't one the picture masks", () => {
  const nothing = (frames: Frame[] = []) => paintMasks({ hide: [] }, page, { mask: [] }, frames);
  const masked = (kind = "rate"): string => `<p><span data-help-mask='${kind}'>6.250%</span></p>`;

  test("it is refused, and the message names the frame by its title", { timeout: 15_000 }, async () => {
    await previewFrame("6.250%");
    await assert.rejects(nothing(), (err: unknown) => {
      assert.ok(err instanceof ShotFailure, String(err));
      assert.match(err.message, /"Your signature, as it will look in an email"/);
      assert.match(err.message, /2 data-help-mask elements/);
      return true;
    });
  });

  test("the same frame passes once it is masked; a second frame beside it is still refused, by its own name", { timeout: 15_000 }, async () => {
    const frame = await previewFrame("6.250%");
    await nothing([frame]);
    await page.evaluate((html) => {
      const f = document.createElement("iframe");
      f.title = "A second preview";
      f.srcdoc = html;
      document.body.append(f);
      return new Promise((resolve) => f.addEventListener("load", resolve, { once: true }));
    }, masked());
    await assert.rejects(nothing([frame]), /"A second preview".*1 data-help-mask element\b/);
  });

  test("a frame with no title is named by its address, and one inside another frame is found", { timeout: 15_000 }, async () => {
    await page.setContent(`<iframe title="Outer" srcdoc="<p>plain</p><iframe srcdoc=&quot;${masked("price")}&quot;></iframe>"></iframe>`);
    await page.frameLocator("iframe").frameLocator("iframe").locator("[data-help-mask]").waitFor();
    await assert.rejects(nothing(), /an iframe with no title \(about:srcdoc\)/);
  });

  test("control: a frame with nothing to mask, and one whose page never came, are left alone", { timeout: 15_000 }, async () => {
    await page.route("http://refused.test/**", (r) => r.abort());
    await page.setContent(`<iframe title="Plain" srcdoc="<p>Hello</p>"></iframe><iframe title="Refused" src="http://refused.test/x"></iframe>`);
    await page.frameLocator('iframe[title="Plain"]').getByText("Hello").waitFor();
    assert.equal(page.frames().length, 3);
    await nothing();
  });

  test("a frame that can't be read is refused as unreadable, not taken for empty; one that has gone is skipped", { timeout: 15_000 }, async () => {
    await page.setContent("<p>Hello</p>");
    const broken = (gone: boolean) => ({ url: () => "about:srcdoc", isDetached: () => gone, frameElement: () => Promise.reject(new Error("no answer")) });
    const withFrame = (gone: boolean): Page =>
      new Proxy(page, {
        get: (real, key) => {
          if (key === "frames") return () => [real.mainFrame(), broken(gone)];
          const value: unknown = Reflect.get(real, key, real);
          return typeof value === "function" ? value.bind(real) : value;
        },
      });
    await assert.rejects(paintMasks({ hide: [] }, withFrame(false), { mask: [] }, []), /the frame at about:srcdoc can't be read, .*no answer/);
    await paintMasks({ hide: [] }, withFrame(true), { mask: [] }, []);
  });
});

describe("prompt 401 (R-142): what changes under a picture throws it away, and the next one is kept", () => {
  const INNER = `document.querySelector("iframe").contentDocument.body`;
  const ADD = `new Promise((done) => { const f = document.createElement("iframe"); f.id = "new"; f.onload = done; f.srcdoc = "<p>Hello</p>"; document.body.append(f); })`;
  const load = (srcdoc: string) => `new Promise((done) => { const f = document.querySelector("iframe"); f.onload = done; f.srcdoc = ${srcdoc}; })`;
  const start = () => page.setContent(`<p id="own">Your page</p><div data-help="menu"><b>Rates</b></div><iframe title="Quiet"></iframe>`);
  /** Takes a picture with `during` run just before it and `then` just after, round the first `times`; gives how many were taken. */
  const take = async (during: () => Promise<unknown>, then: () => Promise<unknown> = async () => undefined, o: { times?: number; frames?: Frame[]; mask?: string[]; ready?: () => void } = {}): Promise<number> => {
    let n = 0;
    await captureMasked({ hide: [] }, page, { mask: o.mask ?? [] }, async () => {
      o.ready?.();
      return o.frames ?? [];
    }, async () => {
      n += 1;
      if (n > (o.times ?? 1)) return page.screenshot({ type: "png" });
      await during();
      const png = await page.screenshot({ type: "png" });
      await then();
      return png;
    });
    return n;
  };
  const js = (code: string) => (): Promise<unknown> => page.evaluate(code);
  /** Does `what` once, at the moment the watch would start in this frame. */
  const beforeWatch = (frame: Frame, what: string, where: Page | Frame = page): void => {
    const evaluate = frame.evaluate.bind(frame);
    const run = where.evaluate.bind(where) as (code: string) => Promise<unknown>;
    let done = false;
    frame.evaluate = (async (fn: unknown, arg: unknown) => {
      if (String(fn).includes("new MutationObserver") && !done) {
        done = true;
        await run(what);
      }
      return evaluate(fn as () => unknown, arg as undefined);
    }) as typeof frame.evaluate;
  };

  for (const [what, during, then] of [
    ["a frame that came and went", ADD, `document.getElementById("new").remove()`],
    ["a frame that went", `document.querySelector("iframe").remove()`, "0"],
    ["a frame with a new document", load(`"<p>Hello</p>"`), "0"],
    ["a node that came and went", `${INNER}.innerHTML = "<div><p>Hello</p></div>"`, `${INNER}.querySelector("p").remove()`],
    ["words that changed and changed back", `document.getElementById("own").firstChild.data = "6.250%"`, `document.getElementById("own").firstChild.data = "Your page"`],
    ["a mark taken off and put back", `document.getElementById("own").setAttribute("data-help-mask", "rate")`, `document.getElementById("own").removeAttribute("data-help-mask")`],
    ["the mask rules taken away", `document.getElementById("help-shot-mask-style").remove()`, "0"],
  ] as const) {
    test(what, { timeout: 15_000 }, async () => {
      await start();
      assert.equal(await take(js(during), js(then)), 2);
    });
  }

  // What leaves no added or removed node and no changed word behind: each has its own look after the picture.
  describe("after the covers went on and before the watch began", () => {
    test("a masked frame is loaded again", { timeout: 15_000 }, async () => {
      const frame = await previewFrame("6.250%");
      beforeWatch(frame, load(`f.srcdoc + " "`));
      let tries = 0;
      const pictures = await take(js("0"), undefined, { frames: [frame], ready: () => void (tries += 1) });
      assert.deepEqual({ tries, pictures }, { tries: 2, pictures: 1 }); // HA-1590: seen before the picture, so none is taken
    });
    test("a figure comes in a frame nobody named and the page can't reach, and stays: refused by name", { timeout: 15_000 }, async () => {
      await page.setContent(`<iframe title="Quiet" sandbox="allow-scripts" srcdoc="<p>Hello</p>"></iframe>`);
      await page.frameLocator("iframe").locator("p").waitFor();
      const frame = page.frames()[1] as Frame;
      beforeWatch(frame, `document.body.innerHTML = "<b data-help-mask=rate>6.250%</b>"`, frame);
      await assert.rejects(take(js("0")), /the iframe "Quiet" holds 1 data-help-mask element/);
    });
  });
  describe("HA-1590: the look before the picture", () => {
    const MASK = [".figure:not([hidden])"];
    /** As each try's covers go in, the page adds one more figure: `times` tries long. */
    const figureComes = (times: number) =>
      page.evaluate((n) => {
        new MutationObserver((rs, me) => {
          if (!rs.some((r) => [...r.addedNodes].some((x) => x instanceof Element && x.id === "help-shot-mask-style"))) return;
          document.body.insertAdjacentHTML("beforeend", "<p class='figure'>6.250%</p>");
          if (--n === 0) me.disconnect();
        }).observe(document, { subtree: true, childList: true });
      }, times);
    test("something open costs a try and no picture; the next try covers it", { timeout: 15_000 }, async () => {
      await start();
      await figureComes(1);
      let tries = 0;
      const pictures = await take(js("0"), js(`document.querySelector(".figure").hidden = true`), { mask: MASK, ready: () => void (tries += 1) });
      assert.deepEqual({ tries, pictures }, { tries: 2, pictures: 1 });
    });
    test("open at every try: 3 tries, no picture at all, and the reason names the mask", { timeout: 15_000 }, async () => {
      await start();
      await figureComes(9);
      let [tries, pictures] = [0, 0];
      await assert.rejects(take(async () => void (pictures += 1), undefined, { times: 9, mask: MASK, ready: () => void (tries += 1) }), (err: unknown) => {
        assert.ok(err instanceof ShotFailure, String(err));
        assert.match(err.message, /each of 3 .*: the page: \.figure:not\(\[hidden\]\) was drawn again$/);
        return true;
      });
      assert.deepEqual({ tries, pictures }, { tries: 3, pictures: 0 });
    });
    test("a figure in a frame nobody named: no picture, and the frame is named", { timeout: 15_000 }, async () => {
      await page.setContent(`<iframe title="Quiet" sandbox="allow-scripts" srcdoc="<p>Hello</p>"></iframe>`);
      await page.frameLocator("iframe").locator("p").waitFor();
      const frame = page.frames()[1] as Frame;
      beforeWatch(frame, `document.body.innerHTML = "<b data-help-mask=rate>6.250%</b>"`, frame);
      let pictures = 0;
      await assert.rejects(take(async () => void (pictures += 1), undefined, { times: 9 }), /the iframe "Quiet" holds 1 data-help-mask element/);
      assert.equal(pictures, 0);
    });
  });
  test("an element the shot's mask names only now", { timeout: 15_000 }, async () => {
    await start();
    assert.equal(await take(js(`document.getElementById("own").className = "figure"`), undefined, { mask: [".figure"] }), 2);
  });
  test("a frame that came and went inside a component's shadow root", { timeout: 15_000 }, async () => {
    await start();
    await page.evaluate(`document.getElementById("own").attachShadow({ mode: "open" }).append("Your page")`);
    assert.equal(await take(js(ADD.replace("document.body.append(f)", `document.getElementById("own").shadowRoot.append(f)`)), js(`document.getElementById("own").shadowRoot.querySelector("iframe").remove()`)), 2);
  });

  test("control: on a page that stands still the first picture is kept", { timeout: 15_000 }, async () => {
    await start();
    assert.equal(await take(js("0")), 1);
  });

  test("in a frame with scripts off that the page can reach, and in one inside it", { timeout: 15_000 }, async () => {
    const inner = `<iframe sandbox='allow-same-origin' srcdoc='<p>Hello</p>'></iframe>`;
    await page.setContent(`<iframe title="Outer" sandbox="allow-same-origin" srcdoc="<p>Hello</p>${inner}"></iframe>`);
    await page.frameLocator("iframe").frameLocator("iframe").locator("p").waitFor();
    for (const doc of [`document.querySelector("iframe").contentDocument`, `document.querySelector("iframe").contentDocument.querySelector("iframe").contentDocument`]) {
      const words = (to: string) => js(`${doc}.querySelector("p").firstChild.data = "${to}"`);
      assert.equal(await take(words("6.250%"), words("Hello")), 2, doc);
    }
  });

  test("a masked frame that is loaded again; the new picture has its covers", { timeout: 15_000 }, async () => {
    const frame = await previewFrame("6.250%");
    const covered = async () => assert.deepEqual(await frame.locator("[data-help-mask]").evaluateAll((els) => els.map((e) => getComputedStyle(e).color)), ["rgba(0, 0, 0, 0)", "rgba(0, 0, 0, 0)"]);
    assert.equal(await take(js(load(`f.srcdoc.replace("Megan", "Morgan")`)), undefined, { frames: [frame] }), 2);
    await covered();
  });

  test("a page that never stands still fails after 3, and says where, not what", { timeout: 15_000 }, async () => {
    for (const [during, why] of [
      [`document.getElementById("own").textContent = "6.250%"`, /^the page changed under each of 3 pictures, so none is kept\. What changed: the page: something added or removed in <p id="own">$/],
      [`document.querySelector("b").firstChild.data = "6.250%"`, /: the page: words in <b> in <div data-help="menu">$/],
      [`${INNER}.innerHTML = "<p>6.250%</p>"`, /: the iframe "Quiet": something added or removed in <body>$/],
      [ADD, /: an iframe with no title \(about:srcdoc\): it came or was loaded again; a frame came/],
    ] as const) {
      await start();
      await assert.rejects(take(js(during), undefined, { times: 9 }), (err: unknown) => {
        assert.ok(err instanceof ShotFailure, String(err));
        assert.match(err.message, why);
        return true;
      });
    }
  });

  test("HA-1591: a frame's address never repeats the frame's words, nor its query", { timeout: 15_000 }, async () => {
    const add = (src: string) => `new Promise((done) => { const f = document.createElement("iframe"); f.id = "new"; f.onload = done; f.src = "${src}"; document.body.append(f); })`;
    await context.route("https://frames.test/**", (r) => r.fulfill({ contentType: "text/html", body: "<p>Hello</p>" }));
    for (const [src, name] of [
      ["data:text/html,7.875%25", "an inline document"],
      ["https://frames.test/panel?rate=7.875%25#7.875", "https://frames.test/panel"],
    ] as const) {
      for (const [then, why] of [
        ["0", `: an iframe with no title (${name}): it came or was loaded again; a frame came (empty)`],
        [`document.getElementById("new").remove()`, `a frame went (${name})`],
      ] as const) {
        await start();
        await assert.rejects(take(js(add(src)), js(then), { times: 9 }), (err: unknown) => {
          assert.ok(err instanceof ShotFailure, String(err));
          assert.ok(err.message.includes(why), err.message);
          assert.doesNotMatch(err.message, /7\.875|data:/);
          return true;
        });
      }
    }
  });

  test("the watch and the covers leave nothing listening on the page", { timeout: 15_000 }, async () => {
    await start();
    const events = page as unknown as EventEmitter; // Playwright's page is one; its types don't say so
    const count = (): number[] => ["frameattached", "framedetached"].map((e) => events.listenerCount(e));
    const before = count();
    await take(js(`document.getElementById("own").remove()`));
    assert.deepEqual(count(), before);
  });
});

/**
 * Any order of comings and goings, judged by the pixels alone: a figure is solid magenta until a cover takes its colours, so a
 * kept picture with magenta in it shows a figure. A failure prints its seed; put it in FIRST with RUNS = 1 to see it again.
 */
describe("prompt 401 (R-142): in random order", () => {
  const FIRST = 1;
  const RUNS = 300;
  const PAGE = `<!doctype html><style>body{margin:0;font:14px sans-serif}iframe{border:0;width:140px;height:60px}</style><p id="own">Your page</p><div id="spot"></div><iframe title="Named"></iframe><iframe title="Quiet"></iframe><script>
var place = { page: function () { return document.getElementById("spot"); }, Named: function () { return document.querySelector("[title=Named]").contentDocument.body; }, Quiet: function () { return document.querySelector("[title=Quiet]").contentDocument.body; } };
function act(what, where) {
  var at = place[where](), last = at.querySelector(".box:last-of-type");
  if (what === "rate" || what === "figure") at.insertAdjacentHTML("beforeend", "<div class='box'><b " + (what === "rate" ? "data-help-mask='rate'" : "class='figure'") + " style='background:#f0f;color:#f0f'>6.125%</b></div>");
  else if (what === "remove figure") { if (last && last.firstChild) last.firstChild.remove(); }
  else if (what === "hide figure") { if (last && last.querySelector(".figure")) last.querySelector(".figure").hidden = true; }
  else if (what === "remove box") { if (last) last.remove(); }
  else document.getElementById("own").firstChild.data = what;
}
</script>`;
  /** mulberry32: the same numbers from the same seed. */
  const numbers = (seed: number) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  test(`${RUNS} orders of add, remove, change and wait: no picture that shows a figure is kept`, { timeout: 240_000 }, async () => {
    const codec = await Codec.open(browser);
    const shows = async (png: Buffer): Promise<boolean> => {
      const { rgba } = await codec.encode(png);
      for (let i = 0; i < rgba.length; i += 4) if ((rgba[i] ?? 0) > 200 && (rgba[i + 1] ?? 255) < 90 && (rgba[i + 2] ?? 0) > 200) return true;
      return false;
    };
    const told = { kept: 0, thrown: 0, open: 0 };
    const evaluate = page.mainFrame().evaluate.bind(page.mainFrame());
    for (let seed = FIRST; seed < FIRST + RUNS; seed++) {
      const next = numbers(seed);
      const one = <T,>(of: readonly T[]): T => of[Math.floor(next() * of.length)] as T;
      const steps = Array.from({ length: 1 + Math.floor(next() * 6) }, () => {
        const where = one(["page", "Named", "Quiet"] as const);
        // A shot's own mask names nothing in a frame it doesn't name, so only a data-help-mask figure goes there.
        const what = one(["rate", "rate", where === "Quiet" ? "rate" : "figure", where === "Quiet" ? "rate" : "figure", "remove figure", "remove figure", "hide figure", "remove box", "6.125%", "Your page"] as const);
        // Mostly at the picture itself: what comes sooner is covered, or (HA-1590) seen before there is a picture.
        return { when: one(["ready", "gap", "before", "before", "before", "after", "after", "wait"] as const), what, where, ms: Math.floor(next() * 60) };
      });
      const busy = 1 + Math.floor(next() * 3); // how many pictures it goes on under
      await page.setContent(PAGE);
      const named = await (await page.locator("[title=Named]").elementHandle())?.contentFrame();
      assert.ok(named);
      let n = 0;
      const main = page.mainFrame();
      const act = (when: string) => page.evaluate((now) => { for (const s of now) { const go = (window as unknown as { act: (a: string, b: string) => void }).act; if (s.when === "wait") setTimeout(go, s.ms, s.what, s.where); else go(s.what, s.where); } }, n > busy ? [] : steps.filter((s) => s.when === when || (when === "ready" && s.when === "wait")));
      const shot = await captureMasked({ hide: [] }, page, { mask: [".figure:not([hidden])"] }, async () => {
        n += 1;
        let gap = true;
        // The page is the first to be watched: the gap (HA-1590) is the moment before that.
        main.evaluate = (async (fn: unknown, arg: unknown) => {
          if (gap && String(fn).includes("new MutationObserver")) {
            gap = false;
            await act("gap");
          }
          return evaluate(fn as () => unknown, arg as undefined);
        }) as typeof main.evaluate;
        await act("ready");
        return [named];
      }, async () => {
        await act("before");
        const png = await page.screenshot({ type: "png" });
        await act("after");
        if (await shows(png)) told.open += 1;
        return png;
      }).catch((err: unknown) => {
        assert.ok(err instanceof ShotFailure, `seed ${seed}: ${String(err)}`);
        return null;
      });
      if (shot === null) told.thrown += 1;
      else {
        told.kept += 1;
        assert.equal(await shows(shot.png), false, `seed ${seed}: a kept picture shows a figure. Steps: ${JSON.stringify(steps)}, busy under ${busy}`);
      }
    }
    console.log(`# random order: ${told.kept} kept, ${told.thrown} given up, ${told.open} pictures taken with a figure showing`);
    assert.ok(told.kept > RUNS / 10 && told.open > RUNS / 10, `the orders reach too little: ${JSON.stringify(told)}`);
  });
});
