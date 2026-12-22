/**
 * The mask painter in a frame with scripts off (`<iframe sandbox="" srcdoc>`, PathfinderPro's signature Preview).
 * Playwright's addStyleTag waits for the style's load event, which never fires in such a frame, so paintMasks puts its
 * rules in with evaluate. Prompt 365: a frame it isn't given, but that holds a mask, is refused. Needs Chromium (npm run test:shoot), like shoot.test.ts.
 */
import assert from "node:assert/strict";
import { after, afterEach, before, beforeEach, describe, test } from "node:test";
import { chromium, type Browser, type BrowserContext, type Frame, type Page } from "playwright";
import { paintMasks, ShotFailure } from "../scripts/shoot-core.js";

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
