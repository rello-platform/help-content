/**
 * Prompt 310: refillPickedFiles (scripts/shoot-core.ts). Playwright shows a route a multipart body with a picked file's
 * bytes left out; the fence puts the recorder's own picked file back before its one send. The bodies here are built by
 * Node's own FormData (the browser's encoding), then the file's bytes are cut out the way Playwright shows them.
 */
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { refillPickedFiles } from "./shoot-core.js";

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0xff, 0x0d, 0x0a, 0x0d, 0x0a, 0x2d, 0x2d, 0x00, 0x41]);

async function encode(entries: [string, string | File][]): Promise<{ full: Buffer; type: string }> {
  const fd = new FormData();
  for (const [k, v] of entries) fd.append(k, v);
  const res = new Response(fd);
  return { full: Buffer.from(await res.arrayBuffer()), type: res.headers.get("content-type") ?? "" };
}
/** The body as a route is shown it: the same bytes with the file's own bytes cut out. */
function cutOut(full: Buffer, bytes: Buffer): Buffer {
  const at = full.indexOf(bytes);
  assert.ok(at > 0, "the file's bytes are in the full body");
  return Buffer.concat([full.subarray(0, at), full.subarray(at + bytes.length)]);
}

describe("refillPickedFiles", () => {
  test("an empty file part whose name is a picked file gets its bytes back: the body equals what the browser built, byte for byte", async () => {
    const { full, type } = await encode([["screenshot", new File([PNG], "demo-current-signature.png", { type: "image/png" })], ["notes", "Keep the serif name."], ["quoteCents", "12300"]]);
    const shown = cutOut(full, PNG);
    assert.notDeepEqual(shown, full);
    const refilled = refillPickedFiles(shown, type, new Map([["demo-current-signature.png", PNG]]));
    assert.ok(refilled);
    assert.ok(refilled.equals(full), "refilled body is the browser's body");
  });
  test("two files, one picked and one not: only the picked one is filled", async () => {
    const other = Buffer.from("not picked by the recorder");
    const { full, type } = await encode([["a", new File([PNG], "a.png", { type: "image/png" })], ["b", new File([other], "b.png", { type: "image/png" })]]);
    const shown = cutOut(cutOut(full, PNG), other);
    const refilled = refillPickedFiles(shown, type, new Map([["a.png", PNG]]));
    assert.ok(refilled);
    assert.ok(refilled.includes(PNG), "a.png is back");
    assert.ok(!refilled.includes(other), "b.png stays empty");
  });
  test("control: a part that already has bytes is left alone, and so is a name the recorder did not pick (null: nothing filled)", async () => {
    const { full, type } = await encode([["screenshot", new File([PNG], "x.png", { type: "image/png" })]]);
    assert.equal(refillPickedFiles(full, type, new Map([["x.png", Buffer.from("other bytes")]])), null, "a part with bytes");
    assert.equal(refillPickedFiles(cutOut(full, PNG), type, new Map([["y.png", PNG]])), null, "a name that was not picked");
  });
  test("control: not multipart, no boundary, no body or no picked files returns null", async () => {
    const { full, type } = await encode([["screenshot", new File([PNG], "x.png", { type: "image/png" })]]);
    const shown = cutOut(full, PNG);
    const files = new Map([["x.png", PNG]]);
    assert.equal(refillPickedFiles(shown, "application/json", files), null);
    assert.equal(refillPickedFiles(shown, "multipart/form-data", files), null);
    assert.equal(refillPickedFiles(shown, undefined, files), null);
    assert.equal(refillPickedFiles(null, type, files), null);
    assert.equal(refillPickedFiles(shown, type, new Map()), null);
    assert.equal(refillPickedFiles(Buffer.from("no delimiter in here"), type, files), null);
  });
  test("the file's bytes may hold CRLF, dashes and a NUL (they are copied, never parsed)", async () => {
    const { full, type } = await encode([["screenshot", new File([PNG], "x.png", { type: "image/png" })], ["notes", "after"]]);
    const refilled = refillPickedFiles(cutOut(full, PNG), type, new Map([["x.png", PNG]]));
    assert.ok(refilled?.equals(full));
  });
});
