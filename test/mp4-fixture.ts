/**
 * R-111 tests: a made-up MP4, box by box (ISO/IEC 14496-12), with the knobs the build's checks read, and a WebVTT
 * and WebP of a few bytes.
 */
import { createHash } from "node:crypto";

const u32 = (n: number): Buffer => {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
};
const box = (type: string, ...payload: Buffer[]): Buffer => {
  const body = Buffer.concat(payload);
  return Buffer.concat([u32(8 + body.length), Buffer.from(type, "latin1"), body]);
};
const hdlr = (handler: string): Buffer => box("hdlr", u32(0), u32(0), Buffer.from(handler, "latin1"), Buffer.alloc(12), Buffer.from("t\0", "latin1"));
const stsd = (handler: string, entries: Buffer[]): Buffer =>
  box("trak", box("mdia", hdlr(handler), box("minf", box("stbl", box("stsd", u32(0), u32(entries.length), ...entries)))));
const track = (handler: string, entry: string): Buffer => stsd(handler, [box(entry, Buffer.alloc(78))]);

/** One MPEG-4 descriptor; its length takes `width` bytes, as encoders write it (ffmpeg writes 4). */
const descriptor = (tag: number, body: Buffer, width = 4): Buffer =>
  Buffer.concat([Buffer.from([tag, ...Array.from({ length: width }, (_, i) => ((body.length >> (7 * (width - 1 - i))) & 0x7f) | (i < width - 1 ? 0x80 : 0))]), body]);
/** An audio configuration ffmpeg writes: AAC-LC (object type 2), 44.1 kHz, one channel. */
export const AAC_LC = [0x12, 0x08];
/**
 * A sound sample entry: its 28 fixed bytes, then `esds`, which names the coding (0x40 = MPEG-4 audio, 0x6b = MP3) and holds
 * the audio configuration, whose first bits say what the sound is. `config: null` leaves the configuration out.
 */
export const soundEntry = (type = "mp4a", coding: number | null = 0x40, o: { flags?: number; width?: number; config?: number[] | null } = {}): Buffer => {
  const extra = Buffer.alloc(((o.flags ?? 0) & 0x80 ? 2 : 0) + ((o.flags ?? 0) & 0x20 ? 2 : 0));
  const config = o.config === null ? [] : [descriptor(5, Buffer.from(o.config ?? AAC_LC), o.width)];
  // The coding, the stream's kind and buffer (4 bytes), its two bit rates (8 bytes), then the configuration.
  const decoder = Buffer.concat([Buffer.from([coding ?? 0, 0x15, 0, 0, 0]), Buffer.alloc(8), ...config]);
  const es = coding === null ? [] : [box("esds", u32(0), descriptor(3, Buffer.concat([Buffer.from([0, 1, o.flags ?? 0]), extra, descriptor(4, decoder, o.width), descriptor(6, Buffer.from([2]), o.width)]), o.width))];
  return box(type, Buffer.alloc(28), ...es);
};

export interface Mp4Opts {
  timescale?: number;
  duration?: number;
  mdatFirst?: boolean;
  entry?: string;
  /** The sound tracks, each by its sample entries. None by default. */
  sound?: Buffer[][];
  version1?: boolean;
  /** Extra bytes in mdat (to make a file of a given size). */
  pad?: number;
}
export function mp4(o: Mp4Opts = {}): Buffer {
  const timescale = o.timescale ?? 1000;
  const duration = o.duration ?? 83_400;
  const mvhd = o.version1
    ? box("mvhd", Buffer.from([1, 0, 0, 0]), Buffer.alloc(16), u32(timescale), Buffer.from(BigInt(duration).toString(16).padStart(16, "0"), "hex"), Buffer.alloc(80))
    : box("mvhd", u32(0), u32(0), u32(0), u32(timescale), u32(duration), Buffer.alloc(80));
  const moov = box("moov", mvhd, track("vide", o.entry ?? "avc1"), ...(o.sound ?? []).map((entries) => stsd("soun", entries)));
  const mdat = box("mdat", Buffer.alloc(16 + (o.pad ?? 0), 7));
  const ftyp = box("ftyp", Buffer.from("isom", "latin1"), u32(512), Buffer.from("isomavc1", "latin1"));
  return Buffer.concat(o.mdatFirst ? [ftyp, mdat, moov] : [ftyp, moov, mdat]);
}
export const VTT = Buffer.from("WEBVTT\n\n00:00.000 --> 00:03.000\nOpen the page.\n", "utf8");
export const WEBP = Buffer.concat([Buffer.from("RIFF", "latin1"), u32(4), Buffer.from("WEBPVP8 ", "latin1"), Buffer.alloc(8)]);
export const sha8 = (b: Buffer): string => createHash("sha256").update(b).digest("hex").slice(0, 8);

/** R-111: the size limits (src/build/video.ts VIDEO_LIMITS; video-mp4.test.ts holds them equal), typed here so the build tests run on a tree without that module. */
export const VIDEO_LIMITS = { mp4: 10_000_000, vtt: 100_000 };
