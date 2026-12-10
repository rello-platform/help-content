/**
 * P-8: the preview in a real browser (Chromium headless shell, like the screenshot runner's tests).
 *
 * The smoke test (scripts/preview.test.ts) reads the server's HTML. This one checks what the writer sees: every page
 * hydrates with no console error, the bundle's search runs in the page, the Help tab opens an article and goes Back,
 * and the page never asks any host but the preview's own. Its Content-Security-Policy is what keeps it that way, and
 * the last test shows the policy refusing a fetch to another host before any request leaves the browser.
 */
import assert from "node:assert/strict";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, describe, it } from "node:test";
import { chromium, type Browser, type Page } from "playwright";
import { startPreview, type Preview } from "../scripts/preview-core.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const APP = "pathfinder-pro";

describe("the preview in a browser (P-8)", () => {
  let preview: Preview;
  let browser: Browser;
  const offHost: string[] = [];
  const errors: string[] = [];

  before(async () => {
    preview = await startPreview({ root: ROOT, app: APP, host: "127.0.0.1", port: 0, log: () => {} });
    browser = await chromium.launch();
  });

  after(async () => {
    await browser?.close();
    await preview?.close();
  });

  async function open(path: string, width = 1280): Promise<Page> {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    const origin = new URL(preview.url).origin;
    page.on("request", (r) => {
      const u = r.url();
      if (!u.startsWith(`${origin}/`) && !u.startsWith("data:") && !u.startsWith("blob:")) offHost.push(u);
    });
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(`${path}: ${m.text()}`);
    });
    page.on("pageerror", (e) => errors.push(`${path}: ${e.message}`));
    await page.goto(new URL(path, preview.url).href);
    await page.waitForSelector('html[data-preview-hydrated="1"]', { timeout: 15_000 });
    return page;
  }

  it("the home hydrates and its search finds an article from a typo (the bundle's own index, in the page)", async () => {
    const page = await open("/");
    await page.getByRole("combobox").first().fill("signture");
    const option = page.getByRole("option").first();
    await option.waitFor({ timeout: 5_000 });
    assert.match((await option.textContent()) ?? "", /signature/i);
    await page.close();
  });

  it("an article page hydrates", async () => {
    const a = preview.bundle.articles[0];
    assert.ok(a);
    const page = await open(`/${a.slug}`);
    assert.equal(await page.locator("h1").first().textContent(), a.title);
    await page.close();
  });

  it("the Help tab opens an article in the panel and goes Back to the list", async () => {
    const page = await open(`/tab?path=${encodeURIComponent("/dashboard/rates")}`);
    const frame = page.locator('[data-preview-frame="tab"]');
    assert.equal((await frame.boundingBox())?.width, 380);
    const first = frame.locator("[data-help-tab-slug]").first();
    const slug = await first.getAttribute("data-help-tab-slug");
    const title = preview.bundle.articles.find((x) => x.slug === slug)?.title;
    assert.ok(title);
    await first.click();
    await page.waitForSelector('[data-help-tab="article"]', { timeout: 5_000 });
    assert.equal(await page.evaluate(() => document.activeElement?.textContent?.trim()), title);
    await frame.getByRole("button", { name: /back/i }).first().click();
    await page.waitForSelector('[data-help-tab="list"]', { timeout: 5_000 });
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("data-help-tab-slug")), slug);
    await page.close();
  });

  it("the phone frame is 390 px wide and its article hydrates inside it", async () => {
    const a = preview.bundle.articles[0];
    assert.ok(a);
    const page = await open(`/phone/${a.slug}`);
    const iframe = page.locator("iframe");
    assert.equal(await iframe.getAttribute("width"), "390");
    const inner = page.frameLocator("iframe");
    await inner.locator('html[data-preview-hydrated="1"]').waitFor({ state: "attached", timeout: 15_000 });
    assert.equal(await inner.locator("h1").first().textContent(), a.title);
    await page.close();
  });

  it("no page logged an error or asked another host", () => {
    assert.deepEqual(errors, []);
    assert.deepEqual(offHost, []);
  });

  it("the page's policy refuses a fetch to another host before it leaves the browser", async () => {
    const page = await open("/");
    const before = offHost.length;
    const outcome = await page.evaluate(async () => {
      try {
        await fetch("https://example.com/");
        return "fetched";
      } catch (err) {
        return err instanceof Error ? err.name : String(err);
      }
    });
    assert.equal(outcome, "TypeError");
    // The refused fetch is logged as a CSP violation (a console error); clear it so it isn't read as the page's own.
    const csp = errors.filter((e) => /Content Security Policy/i.test(e));
    assert.ok(csp.length > 0, "the browser reports the policy refusing the fetch");
    errors.splice(0, errors.length, ...errors.filter((e) => !/Content Security Policy/i.test(e)));
    assert.equal(offHost.length, before, "no request to another host was made");
    await page.close();
  });
});
