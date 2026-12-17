/**
 * Prompt 321 (R-116): the refill reads only the multipart form Chromium writes. This runs a real Chromium against the
 * recorder's own fixture app (/upload: a file chooser and a Send that posts the picked file and a text field), takes the body
 * as a route is shown it (the file's bytes left out) and checks that refillPickedFiles puts back exactly what the app then
 * receives. scripts/refill-picked-files.test.ts pins one captured copy of this body; this keeps that pin honest.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { after, before, describe, test } from "node:test";
import { chromium, type Browser } from "playwright";
import { refillPickedFiles } from "../scripts/shoot-core.js";
import { startFixture, type Fixture } from "./fixture-app/server.js";

const PNG_PATH = new URL("../shots/fixtures/demo-current-signature.png", import.meta.url);
let fixture: Fixture;
let browser: Browser;
before(async () => {
  fixture = await startFixture();
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  await fixture?.close();
});

describe("refillPickedFiles reads a real Chromium upload (R-116)", () => {
  test("the body a route is shown, refilled, equals the body the app receives; the whole body is left alone", { timeout: 60_000 }, async () => {
    const png = readFileSync(PNG_PATH);
    const page = await browser.newPage();
    let shown: Buffer | null = null;
    let type = "";
    await page.route("**/api/upload", (route) => {
      shown = route.request().postDataBuffer();
      type = route.request().headers()["content-type"] ?? "";
      return route.continue();
    });
    await page.goto(`${fixture.origin}/upload`);
    await page.setInputFiles("#f", PNG_PATH.pathname);
    await page.click("#send");
    for (let i = 0; i < 100 && fixture.uploads.length === 0; i++) await page.waitForTimeout(100);
    await page.close();
    const received = fixture.uploads[0];
    assert.ok(shown && received, "the browser sent the form and the app received it");
    const files = new Map([[basename(PNG_PATH.pathname), png]]);
    assert.ok((shown as Buffer).length < png.length, "the route is shown the form without the file's bytes");
    const refilled = refillPickedFiles(shown, type, files);
    assert.ok(refilled, "Chromium's own shape is read");
    assert.ok(refilled.equals(received), "refilled body equals what the app received, byte for byte");
    assert.equal(refillPickedFiles(received, type, files), null, "the whole body is left alone");
  });
});
