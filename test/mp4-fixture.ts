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
const track = (handler: string, entry: string): Buffer =>
  box("trak", box("mdia", hdlr(handler), box("minf", box("stbl", box("stsd", u32(0), u32(1), box(entry, Buffer.alloc(78)))))));

export interface Mp4Opts {
  timescale?: number;
  duration?: number;
  mdatFirst?: boolean;
  entry?: string;
  audio?: boolean;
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
  const moov = box("moov", mvhd, track("vide", o.entry ?? "avc1"), ...(o.audio ? [track("soun", "mp4a")] : []));
  const mdat = box("mdat", Buffer.alloc(16 + (o.pad ?? 0), 7));
  const ftyp = box("ftyp", Buffer.from("isom", "latin1"), u32(512), Buffer.from("isomavc1", "latin1"));
  return Buffer.concat(o.mdatFirst ? [ftyp, mdat, moov] : [ftyp, moov, mdat]);
}
export const VTT = Buffer.from("WEBVTT\n\n00:00.000 --> 00:03.000\nOpen the page.\n", "utf8");
export const WEBP = Buffer.concat([Buffer.from("RIFF", "latin1"), u32(4), Buffer.from("WEBPVP8 ", "latin1"), Buffer.alloc(8)]);
export const sha8 = (b: Buffer): string => createHash("sha256").update(b).digest("hex").slice(0, 8);

/** R-111: the size limits (src/build/video.ts VIDEO_LIMITS; video-mp4.test.ts holds them equal), typed here so the build tests run on a tree without that module. */
export const VIDEO_LIMITS = { mp4: 10_000_000, vtt: 100_000 };
