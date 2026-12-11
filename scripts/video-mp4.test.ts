/** R-111: the MP4 reader the build measures the running time with (src/build/video.ts). */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readMp4, VIDEO_LIMITS } from "../src/build/video.js";
import { mp4, VIDEO_LIMITS as TESTED, VTT } from "../test/mp4-fixture.js";

describe("R-111: the MP4's running time is read from the file", () => {
  it("mvhd duration / timescale, rounded: 83.4 s is 83, 7 s is 7, a version-1 mvhd reads the same", () => {
    assert.deepEqual(readMp4(mp4()), { ok: true, value: { durationSeconds: 83 } });
    assert.deepEqual(readMp4(mp4({ duration: 7000 })), { ok: true, value: { durationSeconds: 7 } });
    assert.deepEqual(readMp4(mp4({ version1: true, timescale: 90_000, duration: 90_000 * 61 })), { ok: true, value: { durationSeconds: 61 } });
  });

  it("refuses an MP4 that isn't fast-start, has sound, isn't H.264, runs under 1 s, or isn't an MP4", () => {
    const why = (b: Buffer): string => {
      const r = readMp4(b);
      assert.equal(r.ok, false);
      return r.ok ? "" : r.reason;
    };
    assert.match(why(mp4({ mdatFirst: true })), /not fast-start/);
    assert.match(why(mp4({ audio: true })), /sound track/);
    assert.match(why(mp4({ entry: "hvc1" })), /not H\.264/);
    assert.match(why(mp4({ duration: 400 })), /at least 1 s/);
    assert.match(why(VTT), /not an MP4|not a readable MP4/);
    assert.match(why(Buffer.from("x")), /not an MP4/);
    assert.match(why(Buffer.concat([mp4().subarray(0, 40)])), /not a readable MP4/);
  });
});

describe("R-111: the size limits the tests use are the build's", () => {
  it("the fixture's limits equal VIDEO_LIMITS (MP4 10 MB, captions 100 kB, poster 1 MB)", () => {
    assert.deepEqual(TESTED, { mp4: VIDEO_LIMITS.mp4, vtt: VIDEO_LIMITS.vtt });
    assert.deepEqual(VIDEO_LIMITS, { mp4: 10_000_000, vtt: 100_000, webp: 1_000_000 });
  });
});
