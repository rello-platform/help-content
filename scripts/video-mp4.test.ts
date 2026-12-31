/** R-111: the MP4 reader the build measures the running time with (src/build/video.ts). */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readMp4, VIDEO_LIMITS } from "../src/build/video.js";
import { box, mp4, soundEntry, VIDEO_LIMITS as TESTED, VTT } from "../test/mp4-fixture.js";

describe("R-111: the MP4's running time is read from the file", () => {
  it("mvhd duration / timescale, rounded: 83.4 s is 83, 7 s is 7, a version-1 mvhd reads the same", () => {
    assert.deepEqual(readMp4(mp4()), { ok: true, value: { durationSeconds: 83 } });
    assert.deepEqual(readMp4(mp4({ duration: 7000 })), { ok: true, value: { durationSeconds: 7 } });
    assert.deepEqual(readMp4(mp4({ version1: true, timescale: 90_000, duration: 90_000 * 61 })), { ok: true, value: { durationSeconds: 61 } });
  });

  const why = (b: Buffer): string => {
    const r = readMp4(b);
    assert.equal(r.ok, false);
    return r.ok ? "" : r.reason;
  };

  it("refuses an MP4 that isn't fast-start, isn't H.264, runs under 1 s, or isn't an MP4", () => {
    assert.match(why(mp4({ mdatFirst: true })), /not fast-start/);
    assert.match(why(mp4({ entry: "hvc1" })), /not H\.264/);
    assert.match(why(mp4({ duration: 400 })), /at least 1 s/);
    assert.match(why(VTT), /not an MP4|not a readable MP4/);
    assert.match(why(Buffer.from("x")), /not an MP4/);
    assert.match(why(Buffer.concat([mp4().subarray(0, 40)])), /not a readable MP4/);
  });

  it("refuses an mvhd box cut off before its running time, in its short and its long form", () => {
    for (const [version, bytes] of [[0, 16], [1, 28]] as const) {
      const header = box("mvhd", Buffer.from([version, 0, 0, 0]), Buffer.alloc(bytes - 4));
      const film = Buffer.concat([box("ftyp", Buffer.from("isom", "latin1")), box("moov", header), box("mdat", Buffer.alloc(16))]);
      assert.equal(why(film), "has a cut-off mvhd box", `version ${version}`);
    }
  });

  it("R-191: takes a video with no sound, or with one AAC track", () => {
    const fine = { ok: true, value: { durationSeconds: 83 } };
    assert.deepEqual(readMp4(mp4({ sound: [] })), fine);
    assert.deepEqual(readMp4(mp4({ sound: [[soundEntry()]] })), fine);
    // The lengths inside esds may take one byte or four, and an optional field may stand before the coding.
    assert.deepEqual(readMp4(mp4({ sound: [[soundEntry("mp4a", 0x40, { width: 1 })]] })), fine);
    assert.deepEqual(readMp4(mp4({ sound: [[soundEntry("mp4a", 0x40, { flags: 0x80 })]] })), fine);
    assert.deepEqual(readMp4(mp4({ sound: [[soundEntry("mp4a", 0x40, { flags: 0xa0 })]] })), fine);
  });

  it("R-195: takes AAC-LC under both of its codings, and nothing else that calls itself MPEG-4 audio", () => {
    const heard = (coding: number, config: number[] | null): string => why(mp4({ sound: [[soundEntry("mp4a", coding, { config })]] }));
    assert.equal(readMp4(mp4({ sound: [[soundEntry("mp4a", 0x67)]] })).ok, true, "MPEG-2 AAC-LC");
    assert.equal(readMp4(mp4({ sound: [[soundEntry("mp4a", 0x40, { config: [0x12, 0x10, 0x56, 0xe5, 0x00] })]] })).ok, true, "a longer configuration");
    // MP3 can sit under 0x40 too: object type 34, written as 31 and then 2 more.
    assert.match(heard(0x40, [0xf8, 0x48, 0x20]), /sound track that is mp4a \(coding 0x40, audio type 34, MP3\), not AAC-LC/);
    assert.match(heard(0x40, [0x2b, 0x8a, 0x08, 0x00]), /audio type 5, HE-AAC\), not AAC-LC/);
    assert.match(heard(0x40, [0xeb, 0x8a, 0x08, 0x00]), /audio type 29, HE-AAC v2\)/);
    assert.match(heard(0x40, [0x0a, 0x08]), /audio type 1, AAC Main\)/);
    assert.match(heard(0x40, [0x9a, 0x08]), /audio type 19\)/, "one without a name here keeps its number");
    assert.match(heard(0x67, [0x2b, 0x8a]), /coding 0x67, audio type 5, HE-AAC\)/);
    for (const other of [0x66, 0x68]) assert.match(heard(other, [0x12, 0x08]), new RegExp(`mp4a \\(coding 0x${other.toString(16)}\\), not AAC-LC`));
    // No configuration, an empty one, and one that is cut off.
    assert.match(heard(0x40, null), /mp4a \(coding 0x40, no audio configuration\)/);
    assert.match(heard(0x40, []), /no audio configuration/);
    assert.match(heard(0x40, [0xf8]), /no audio configuration/);
    assert.match(heard(0x67, null), /mp4a \(coding 0x67, no audio configuration\)/);
    // The same two bytes under another tag, or with a length that runs past its box, are no configuration.
    const planted = (from: number[], to: number[]): string => {
      const b = mp4({ sound: [[soundEntry()]] });
      const at = b.indexOf(Buffer.from(from));
      assert.ok(at > 0, "the configuration is in the file");
      Buffer.from(to).copy(b, at);
      return why(b);
    };
    assert.match(planted([5, 0x80, 0x80, 0x80, 2, 0x12, 0x08], [6]), /no audio configuration/);
    assert.match(planted([5, 0x80, 0x80, 0x80, 2, 0x12, 0x08], [5, 0x80, 0x80, 0x80, 100]), /no audio configuration/);
  });

  it("R-191: refuses a second sound track, and says how many there are", () => {
    assert.match(why(mp4({ sound: [[soundEntry()], [soundEntry()]] })), /has 2 sound tracks; a help video has one or none/);
    assert.match(why(mp4({ sound: [[soundEntry()], [soundEntry("ac-3", null)]] })), /has 2 sound tracks/);
    assert.match(why(mp4({ sound: [[soundEntry()], [soundEntry()], [soundEntry()]] })), /has 3 sound tracks/);
  });

  it("R-191: refuses a sound track that isn't AAC, and says what it is", () => {
    assert.match(why(mp4({ sound: [[soundEntry("ac-3", null)]] })), /sound track that is ac-3, not AAC/);
    assert.match(why(mp4({ sound: [[soundEntry("Opus", null)]] })), /sound track that is Opus, not AAC/);
    // MP3 sits in an mp4a entry too: only esds tells the two apart.
    assert.match(why(mp4({ sound: [[soundEntry("mp4a", 0x6b)]] })), /sound track that is mp4a \(coding 0x6b\), not AAC/);
    assert.match(why(mp4({ sound: [[soundEntry("mp4a", 0x6b, { flags: 0x80 })]] })), /coding 0x6b/);
    assert.match(why(mp4({ sound: [[soundEntry("mp4a", null)]] })), /sound track that is mp4a \(coding unknown\), not AAC/);
    assert.match(why(mp4({ sound: [[]] })), /sound track that is empty, not AAC/);
    assert.match(why(mp4({ sound: [[soundEntry(), soundEntry("ac-3", null)]] })), /sound track that is ac-3, not AAC/);
  });
});

describe("R-111: the size limits the tests use are the build's", () => {
  it("the fixture's limits equal VIDEO_LIMITS (MP4 10 MB, captions 100 kB, poster 1 MB)", () => {
    assert.deepEqual(TESTED, { mp4: VIDEO_LIMITS.mp4, vtt: VIDEO_LIMITS.vtt });
    assert.deepEqual(VIDEO_LIMITS, { mp4: 10_000_000, vtt: 100_000, webp: 1_000_000 });
  });
});
