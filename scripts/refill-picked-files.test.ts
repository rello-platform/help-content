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
 * Prompt 319 (HA-1072, H-1, check 3): the delimiter line may carry spaces or tabs before its CRLF (RFC 2046 transport
 * padding; Python's email parser and Next's Busboy both accept it), and a close line is "--boundary--", optional padding,
 * then CRLF or the end of the body. Expected bodies are written out byte for byte.
 */
const SHOT = `Content-Disposition: form-data; name="screenshot"; filename="demo.png"${CRLF}Content-Type: image/png${CRLF}${CRLF}`;
const NOTES = `Content-Disposition: form-data; name="notes"${CRLF}${CRLF}abc`;
const raw = (...lines: string[]): Buffer => Buffer.from(lines.join(""));
const refill = (b: Buffer): Buffer | null => refillPickedFiles(b, TYPE, picked);

describe("refillPickedFiles: padded delimiter lines, close lines, and what stays payload (HA-1072, H-1)", () => {
  for (const [label, pad] of [["one space", " "], ["one tab", "\t"], ["a space and a tab", " \t"]] as const) {
    test(`HA-1072: an empty picked file before a delimiter line padded with ${label} is refilled, and the padding is kept`, () => {
      const before = raw(`--demo${CRLF}`, SHOT, `${CRLF}--demo${pad}${CRLF}`, NOTES, `${CRLF}--demo--${CRLF}`);
      const want = raw(`--demo${CRLF}`, SHOT, `PICKED${CRLF}--demo${pad}${CRLF}`, NOTES, `${CRLF}--demo--${CRLF}`);
      const got = refill(before);
      assert.ok(got, "the empty file was refilled");
      assert.ok(got.equals(want), JSON.stringify(got.toString()));
    });
  }
  test("the first delimiter line may be padded too, and so may the one after the picked part's neighbour", () => {
    const before = raw(`--demo \t${CRLF}`, SHOT, `${CRLF}--demo ${CRLF}`, NOTES, `${CRLF}--demo-- ${CRLF}`);
    const want = raw(`--demo \t${CRLF}`, SHOT, `PICKED${CRLF}--demo ${CRLF}`, NOTES, `${CRLF}--demo-- ${CRLF}`);
    assert.ok(refill(before)?.equals(want));
  });
  test("a padded close line ends the body: an empty picked file before it is refilled, padding kept; a close at the very end of the body (no CRLF) works too", () => {
    for (const closeLine of [`--demo-- ${CRLF}`, `--demo--\t \t${CRLF}`, "--demo--", "--demo-- "]) {
      const got = refill(raw(`--demo${CRLF}`, SHOT, `${CRLF}${closeLine}`));
      assert.ok(got?.equals(raw(`--demo${CRLF}`, SHOT, `PICKED${CRLF}${closeLine}`)), JSON.stringify(closeLine));
    }
  });
  test("check 3: file bytes 'ab--demo' CRLF and a header-shaped block are payload, not a new part: nothing is filled (null)", () => {
    const payload = `ab--demo${CRLF}${SHOT}`;
    assert.equal(refill(body(part("screenshot", "demo.png", payload))), null);
  });
  test("H-1: file bytes CRLF--demo--cd (and CRLF--demo---) are payload: the close line must end in padding then CRLF or the end of the body (null)", () => {
    for (const payload of [`${CRLF}--demo--cd`, `${CRLF}--demo---`, `${CRLF}--demo-- x`]) {
      assert.equal(refill(body(part("screenshot", "demo.png", payload))), null, JSON.stringify(payload));
    }
  });
  test("a delimiter with padding that is not followed by CRLF ('--demo x', '--demo' then a letter) is payload", () => {
    assert.equal(refill(body(part("screenshot", "demo.png", `${CRLF}--demo x${CRLF}more`))), null);
  });
  test("a body with no close line cannot be read cleanly: unchanged (null), even with an empty picked file in it", () => {
    assert.equal(refill(raw(`--demo${CRLF}`, SHOT, `${CRLF}`)), null);
    assert.equal(refill(raw(`--demo${CRLF}`, SHOT, `${CRLF}--demo${CRLF}`, NOTES)), null);
  });
});
