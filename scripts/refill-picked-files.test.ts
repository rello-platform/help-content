/**
 * Prompt 310: refillPickedFiles (scripts/shoot-core.ts). Playwright shows a route a multipart body with a picked file's
 * bytes left out; the fence puts the recorder's own picked file back before its one send. The bodies here are built by
 * Node's own FormData (the browser's encoding), then the file's bytes are cut out the way Playwright shows them.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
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

/**
 * Prompt 315 (HA-1070): a delimiter is a whole line, CRLF "--" boundary then CRLF (or "--" to close). Bytes inside a part
 * that merely contain "--<boundary>" are payload. These bodies are written by hand so the boundary can be short ("demo").
 */
const B = "demo";
const TYPE = `multipart/form-data; boundary=${B}`;
const CRLF = "\r\n";
function part(name: string, filename: string | null, payload: Buffer | string): Buffer {
  const head = `--${B}${CRLF}Content-Disposition: form-data; name="${name}"${filename === null ? "" : `; filename="${filename}"${CRLF}Content-Type: image/png`}${CRLF}${CRLF}`;
  return Buffer.concat([Buffer.from(head), Buffer.from(payload), Buffer.from(CRLF)]);
}
const close = Buffer.from(`--${B}--${CRLF}`);
const body = (...parts: Buffer[]): Buffer => Buffer.concat([...parts, close]);
const PICKED = Buffer.from("PICKED");
const picked = new Map([["demo.png", PICKED]]);

describe("refillPickedFiles: only complete delimiter lines end a part (HA-1070)", () => {
  test("a part whose bytes hold --boundary inside a line is not empty: nothing is filled (null)", () => {
    assert.equal(refillPickedFiles(body(part("screenshot", "demo.png", "ab--demo123")), TYPE, picked), null);
    assert.equal(refillPickedFiles(body(part("screenshot", "demo.png", "--demo123")), TYPE, picked), null, "the payload starts with it");
  });
  test("a part whose bytes hold CRLF--boundary with no CRLF or closing -- after it is not empty: nothing is filled (null)", () => {
    assert.equal(refillPickedFiles(body(part("screenshot", "demo.png", `${CRLF}--demox`)), TYPE, picked), null);
    assert.equal(refillPickedFiles(body(part("screenshot", "demo.png", `ab--demo${CRLF}cd`)), TYPE, picked), null, "--boundary and CRLF, but not at the start of a line");
    assert.equal(refillPickedFiles(body(part("screenshot", "demo.png", "ab--demo--cd")), TYPE, picked), null, "--boundary-- inside a line is not the close");
  });
  test("controls: abc, photo--demo123 and a longer payload are left alone", () => {
    for (const payload of ["abc", "photo--demo123", "x".repeat(300)]) {
      assert.equal(refillPickedFiles(body(part("screenshot", "demo.png", payload)), TYPE, picked), null, payload.slice(0, 20));
    }
  });
  test("a truly empty part is filled, and the body then equals what the same part with those bytes would be, byte for byte", () => {
    const refilled = refillPickedFiles(body(part("screenshot", "demo.png", "")), TYPE, picked);
    assert.ok(refilled);
    assert.ok(refilled.equals(body(part("screenshot", "demo.png", PICKED))));
  });
  test("an empty part before a text part whose value holds --boundary: the empty one is filled, the text part is untouched", () => {
    const refilled = refillPickedFiles(body(part("screenshot", "demo.png", ""), part("notes", null, "keep--demo123 and the rest")), TYPE, picked);
    assert.ok(refilled);
    assert.ok(refilled.equals(body(part("screenshot", "demo.png", PICKED), part("notes", null, "keep--demo123 and the rest"))));
  });
  test("an empty part after a part whose bytes hold --boundary: the empty one is filled, the first is untouched", () => {
    const refilled = refillPickedFiles(body(part("a", "other.png", "ab--demo123"), part("screenshot", "demo.png", "")), TYPE, picked);
    assert.ok(refilled);
    assert.ok(refilled.equals(body(part("a", "other.png", "ab--demo123"), part("screenshot", "demo.png", PICKED))));
  });
});

/**
 * Prompt 321 (R-116): the refill reads ONLY the multipart form Chromium writes for a file-chooser upload, and returns null (the
 * body goes on unchanged, the recording fails loudly) for anything else. HA-1072's padded delimiter lines therefore return null now,
 * by design (R-116 point 2), and its tests below say so. Expected bodies are written out byte for byte.
 */
const SHOT = `Content-Disposition: form-data; name="screenshot"; filename="demo.png"${CRLF}Content-Type: image/png${CRLF}${CRLF}`;
const NOTES = `Content-Disposition: form-data; name="notes"${CRLF}${CRLF}abc`;
const raw = (...lines: string[]): Buffer => Buffer.from(lines.join(""));
const refill = (b: Buffer): Buffer | null => refillPickedFiles(b, TYPE, picked);

describe("refillPickedFiles: Chromium's own body (R-116 pin)", () => {
  const pin = JSON.parse(readFileSync(new URL("../test/fixtures/chromium-upload-shown.json", import.meta.url), "utf8")) as { filename: string; contentType: string; cutAt: number; shownBase64: string; fullSha256: string; fullBytes: number };
  const PNG_FILE = readFileSync(new URL(`../shots/fixtures/${pin.filename}`, import.meta.url));
  const shown = Buffer.from(pin.shownBase64, "base64");
  const full = Buffer.concat([shown.subarray(0, pin.cutAt), PNG_FILE, shown.subarray(pin.cutAt)]);
  const files = new Map([[pin.filename, PNG_FILE]]);
  test("the pin is what a real browser sent: the rebuilt full body has the sha-256 and length the app received", () => {
    assert.equal(full.length, pin.fullBytes);
    assert.equal(createHash("sha256").update(full).digest("hex"), pin.fullSha256);
    assert.match(pin.contentType, /^multipart\/form-data; boundary=----WebKitFormBoundary[A-Za-z0-9]+$/);
  });
  test("the body as Chromium hands it to a route (the file's bytes left out) is refilled byte for byte", () => {
    const got = refillPickedFiles(shown, pin.contentType, files);
    assert.ok(got);
    assert.ok(got.equals(full));
  });
  test("the same body whole is unchanged (null), and so is a name nobody picked", () => {
    assert.equal(refillPickedFiles(full, pin.contentType, files), null);
    assert.equal(refillPickedFiles(shown, pin.contentType, new Map([["other.png", PNG_FILE]])), null);
  });
  test("HA-1075 (c): the shown body followed by itself (a complete close, then a second form) is null, and the input is not touched", () => {
    const twice = Buffer.concat([shown, shown]);
    const before = Buffer.from(twice);
    assert.equal(refillPickedFiles(twice, pin.contentType, files), null);
    assert.ok(twice.equals(before));
  });
});

describe("refillPickedFiles: everything outside that shape is returned unchanged (R-116)", () => {
  const empty = (close = `--demo--${CRLF}`): Buffer => raw(`--demo${CRLF}`, SHOT, `${CRLF}${close}`);
  test("control: the same hand-built body in Chromium's shape is refilled", () => {
    assert.ok(refill(empty())?.equals(raw(`--demo${CRLF}`, SHOT, `PICKED${CRLF}--demo--${CRLF}`)));
    assert.ok(refill(empty("--demo--"))?.equals(raw(`--demo${CRLF}`, SHOT, `PICKED${CRLF}--demo--`)), "a close at the very end of the body");
  });
  for (const [label, pad] of [["one space", " "], ["one tab", "\t"], ["a space and a tab", " \t"]] as const) {
    test(`HA-1072 (superseded): a delimiter line padded with ${label} is not Chromium's: null`, () => {
      assert.equal(refill(raw(`--demo${CRLF}`, SHOT, `${CRLF}--demo${pad}${CRLF}`, NOTES, `${CRLF}--demo--${CRLF}`)), null);
    });
  }
  test("HA-1072 (superseded): a padded first delimiter line and padded close lines are null", () => {
    assert.equal(refill(raw(`--demo \t${CRLF}`, SHOT, `${CRLF}--demo--${CRLF}`)), null);
    for (const closeLine of [`--demo-- ${CRLF}`, `--demo--\t \t${CRLF}`, "--demo-- "]) assert.equal(refill(empty(closeLine)), null, JSON.stringify(closeLine));
  });
  test("HA-1073: a filename parameter in a Content-Type header (headers reordered) fills nothing: null", () => {
    const body = raw(`--demo${CRLF}`, `Content-Type: image/png; filename="demo.png"${CRLF}`, `Content-Disposition: form-data; name="avatar"; filename="other.png"${CRLF}${CRLF}`, `${CRLF}--demo ${CRLF}`, NOTES, `${CRLF}--demo--${CRLF}`);
    assert.equal(refill(body), null);
    const text = raw(`--demo${CRLF}`, `Content-Disposition: form-data; name="notes"${CRLF}`, `Content-Type: text/plain; filename="demo.png"${CRLF}${CRLF}`, `${CRLF}--demo${CRLF}`, `Content-Disposition: form-data; name="other"${CRLF}${CRLF}abc`, `${CRLF}--demo--${CRLF}`);
    assert.equal(refill(text), null, "a text field whose Content-Type carries the picked name");
  });
  test("HA-1074: a bare LF inside a header block (the first CRLFCRLF is then file content) is null", () => {
    const body = raw(`--demo${CRLF}`, `Content-Disposition: form-data; name="screenshot"; filename="demo.png"${CRLF}`, `Content-Type: image/png\n\nabc${CRLF}${CRLF}`, `${CRLF}--demo ${CRLF}`, NOTES, `${CRLF}--demo--${CRLF}`);
    assert.equal(refill(body), null);
    assert.equal(refill(raw(`--demo${CRLF}`, `Content-Disposition: form-data; name="screenshot"; filename="demo.png"${CRLF}Content-Type: image/png\rX${CRLF}${CRLF}`, `${CRLF}--demo--${CRLF}`)), null, "a bare CR");
  });
  test("a preamble before the first delimiter, or an epilogue after the close, is null", () => {
    assert.equal(refill(raw(`preamble${CRLF}`, `--demo${CRLF}`, SHOT, `${CRLF}--demo--${CRLF}`)), null);
    assert.equal(refill(raw(`${CRLF}--demo${CRLF}`, SHOT, `${CRLF}--demo--${CRLF}`)), null, "a leading CRLF is a preamble");
    assert.equal(refill(raw(`--demo${CRLF}`, SHOT, `${CRLF}--demo--${CRLF}epilogue`)), null);
    assert.equal(refill(raw(`--demo${CRLF}`, SHOT, `${CRLF}--demo--${CRLF}${CRLF}`)), null, "more than one CRLF after the close");
  });
  const block = empty();
  test("HA-1075 (a): the auditor's 119-byte block followed by itself is null, and the input is not touched", () => {
    assert.equal(block.length, 119, "the auditor's block");
    const twice = Buffer.concat([block, block]);
    const before = Buffer.from(twice);
    assert.equal(refill(twice), null);
    assert.ok(twice.equals(before), "the input buffer is not touched");
  });
  test("HA-1075 (b): a notes-only form followed by that block is null", () => {
    assert.equal(refill(Buffer.concat([raw(`--demo${CRLF}`, NOTES, `${CRLF}--demo--${CRLF}`), block])), null);
  });
  test("HA-1075: any byte after the first complete close is null, even with a fill pending; the close alone still refills", () => {
    assert.equal(refill(Buffer.concat([empty("--demo--"), block])), null, "a close with no CRLF, then the block");
    assert.equal(refill(raw(`--demo${CRLF}`, SHOT, `${CRLF}--demo--${CRLF}`, `--demo${CRLF}`, NOTES, `${CRLF}--demo--${CRLF}`)), null, "a close, then another delimiter line and a notes part");
    assert.ok(refill(block)?.equals(raw(`--demo${CRLF}`, SHOT, `PICKED${CRLF}--demo--${CRLF}`)), "control: the block alone is still refilled");
  });
  test("R-117 point 3 (flips the prompt-324 test): CRLF--B--x inside a part is a boundary occurrence that is not a delimiter line or the final close: null", () => {
    // Prompt 324 had this body refilled, with `CRLF--demo--x` kept as payload. R-117 says every occurrence of the boundary is a delimiter line or the final close, so it is null now.
    assert.equal(refill(raw(`--demo${CRLF}`, SHOT, `${CRLF}--demo${CRLF}`, `Content-Disposition: form-data; name="notes"${CRLF}${CRLF}abc${CRLF}--demo--x`, `${CRLF}--demo--${CRLF}`)), null);
  });
  test("HA-1076: a close padded with SP, HTAB or both, followed by a second file-shaped block, is null and the input is not touched", () => {
    const block = empty();
    for (const pad of [" ", "\t", " \t"]) {
      const padded = Buffer.concat([empty(`--demo--${pad}${CRLF}`), block]);
      const before = Buffer.from(padded);
      assert.equal(refill(padded), null, JSON.stringify(pad));
      assert.ok(padded.equals(before), "the input buffer is not touched");
    }
  });
  test("HA-1076 (pin): the pinned Chromium shown body with one SP before its final CRLF, followed by an unmodified copy, is null", () => {
    const pin = JSON.parse(readFileSync(new URL("../test/fixtures/chromium-upload-shown.json", import.meta.url), "utf8")) as { filename: string; contentType: string; shownBase64: string };
    const shown = Buffer.from(pin.shownBase64, "base64");
    assert.equal(shown.subarray(shown.length - 2).toString("latin1"), CRLF, "the pin ends with its close line's CRLF");
    const padded = Buffer.concat([shown.subarray(0, shown.length - 2), Buffer.from(" "), shown.subarray(shown.length - 2), shown]);
    const before = Buffer.from(padded);
    assert.equal(refillPickedFiles(padded, pin.contentType, new Map([[pin.filename, PNG]])), null);
    assert.ok(padded.equals(before));
  });
  test("a delimiter line whose boundary is followed by two other bytes instead of CRLF is null, even when the next part's header block then parses cleanly", () => {
    // Surfaced by the mutation run: without the explicit "followed directly by CRLF" check, skipping the two bytes after a boundary would let these through.
    const notes = `Content-Disposition: form-data; name="notes"${CRLF}${CRLF}abc`;
    assert.ok(refill(raw(`--demo${CRLF}`, SHOT, `${CRLF}--demo${CRLF}`, notes, `${CRLF}--demo--${CRLF}`)), "control: the same form with real CRLFs is refilled");
    for (const two of ["XX", " \t", "\t ", "12"]) {
      assert.equal(refill(raw(`--demo${CRLF}`, SHOT, `${CRLF}--demo${two}`, notes, `${CRLF}--demo--${CRLF}`)), null, `a later delimiter followed by ${JSON.stringify(two)}`);
      assert.equal(refill(raw(`--demo${two}`, SHOT, `${CRLF}--demo${CRLF}`, notes, `${CRLF}--demo--${CRLF}`)), null, `the opening delimiter followed by ${JSON.stringify(two)}`);
    }
  });
  test("other or reordered headers are null: Content-Type before Content-Disposition, an extra header, a lowercase name, no Content-Type on a file part, a text part with a Content-Type", () => {
    const shot = (headers: string): Buffer => raw(`--demo${CRLF}`, headers, `${CRLF}${CRLF}`, `${CRLF}--demo--${CRLF}`);
    const cd = 'Content-Disposition: form-data; name="screenshot"; filename="demo.png"';
    assert.ok(refill(shot(`${cd}${CRLF}Content-Type: image/png`)), "control: Chromium's two header lines");
    assert.equal(refill(shot(`Content-Type: image/png${CRLF}${cd}`)), null, "reordered");
    assert.equal(refill(shot(`${cd}${CRLF}Content-Type: image/png${CRLF}X-Extra: 1`)), null, "an extra header");
    assert.equal(refill(shot(`content-disposition: form-data; name="screenshot"; filename="demo.png"${CRLF}Content-Type: image/png`)), null, "lowercase name");
    assert.equal(refill(shot(cd)), null, "no Content-Type on a file part");
    assert.equal(refill(shot(`Content-Disposition: attachment; name="screenshot"; filename="demo.png"${CRLF}Content-Type: image/png`)), null, "not form-data");
    assert.equal(refill(shot(`${cd}; filename*=UTF-8''demo.png${CRLF}Content-Type: image/png`)), null, "another parameter");
  });
  test("the earlier findings still return unchanged: HA-1070 (ab--demo123 and kin), H-1, check 3, a delimiter that is not followed by CRLF, no close line", () => {
    for (const payload of ["ab--demo123", "--demo123", `${CRLF}--demox`, "ab--demo--cd", `ab--demo${CRLF}cd`, `${CRLF}--demo--cd`, `${CRLF}--demo---`, `${CRLF}--demo x${CRLF}more`, `ab--demo${CRLF}${SHOT}`]) {
      assert.equal(refill(body(part("screenshot", "demo.png", payload))), null, JSON.stringify(payload));
    }
    assert.equal(refill(raw(`--demo${CRLF}`, SHOT, `${CRLF}`)), null, "no close line");
    assert.equal(refill(raw(`--demo${CRLF}`, SHOT, `${CRLF}--demo${CRLF}`, NOTES)), null, "no close line after a second part");
  });
  test("a non-empty file part and an unpicked name are untouched, and mixed neighbours stay exact", () => {
    assert.equal(refill(body(part("screenshot", "demo.png", "abc"))), null);
    const got = refill(raw(`--demo${CRLF}`, SHOT, `${CRLF}--demo${CRLF}`, NOTES, `${CRLF}--demo--${CRLF}`));
    assert.ok(got?.equals(raw(`--demo${CRLF}`, SHOT, `PICKED${CRLF}--demo${CRLF}`, NOTES, `${CRLF}--demo--${CRLF}`)));
  });
});
