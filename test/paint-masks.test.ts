/**
 * The mask painter in a frame with scripts off (`<iframe sandbox="" srcdoc>`, PathfinderPro's signature Preview).
 * Playwright's addStyleTag waits for the style's load event, which never fires in such a frame, so paintMasks puts its
 * rules in with evaluate. Needs Chromium (npm run test:shoot), like shoot.test.ts.
 */
import assert from "node:assert/strict";
import { after, afterEach, before, beforeEach, describe, test } from "node:test";
import { chromium, type Browser, type BrowserContext, type Frame, type Page } from "playwright";
import { paintMasks } from "../scripts/shoot-core.js";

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
