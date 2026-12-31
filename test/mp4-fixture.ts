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
export const box = (type: string, ...payload: Buffer[]): Buffer => {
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

const u16 = (n: number): Buffer => {
  const b = Buffer.alloc(2);
  b.writeUInt16BE(n);
  return b;
};
export interface FilmOpts {
  width?: number;
  height?: number;
  /** Pictures, 30 to a second. */
  frames?: number;
  /** How long a picture stands, in 15,360ths of a second. */
  tick?: number;
  /** The sound's own bytes, or null for a silent film. */
  sound?: string | null;
  /** How many pieces of sound lie together in the file: the same sound can be laid down in other places. */
  perChunk?: number;
  /** The first chunk holds one piece only, whatever `perChunk` says. */
  shortStart?: boolean;
  /** How long the film lasts (mvhd), in thousandths of a second. */
  lasts?: number;
  /** The picture track's edit boxes; by default the one list ffmpeg writes. `[]` is a track without one. */
  pictureEdit?: Buffer[];
  soundEdit?: Buffer[];
  /** The picture track's ctts rows, [how many, held back by]; `[]` leaves the box out. */
  holds?: [number, number][];
  holdsVersion?: number;
  /** The picture track's stts rows, [how many, each this long]; by default every picture stands `tick` long. */
  pictureTimes?: [number, number][];
  soundTimes?: (pieces: number) => [number, number][];
  /** The sound track's clock, and its mdhd box's version. */
  soundScale?: number;
  soundMdhdVersion?: number;
  /** A whole mvhd box in place of the made one, further boxes in moov, and the picture track laid down twice. */
  mvhd?: Buffer;
  extra?: Buffer[];
  twoPictures?: boolean;
}
/** One row of an edit list: how long (thousandths of a second), where in the track it starts (-1: nothing plays yet), its speed. */
export type Edit = [length: number, from: number, rate?: number];
const wide = (n: number): Buffer => {
  const b = Buffer.alloc(8);
  b.writeBigInt64BE(BigInt(n));
  return b;
};
const i32 = (n: number): Buffer => {
  const b = Buffer.alloc(4);
  b.writeInt32BE(n);
  return b;
};
/** An elst box. `count` lies about how many rows it holds. */
export const elst = (rows: Edit[], version = 0, count = rows.length): Buffer =>
  box("elst", Buffer.from([version, 0, 0, 0]), u32(count), ...rows.flatMap(([length, from, rate = 0x10000]) => (version === 1 ? [wide(length), wide(from), u32(rate)] : [u32(length), i32(from), u32(rate)])));
export const edts = (...boxesInside: Buffer[]): Buffer => box("edts", ...boxesInside);
/** R-208: a made-up film whose tables say how large its picture is, how many pictures it has, and where its sound lies. */
export function film(o: FilmOpts = {}): Buffer {
  const frames = o.frames ?? 2502;
  const sound = o.sound === undefined ? "the voice of this film, word for word" : o.sound;
  const table = (type: string, ...n: number[]): Buffer => box(type, u32(0), ...n.map(u32));
  const lasts = o.lasts ?? Math.round((frames * 1000) / 30);
  const ffmpegs = [edts(elst([[Math.round((frames * 1000) / 30), 1024]]))];
  const timed = (type: string, rows: [number, number][], version = 0): Buffer => box(type, Buffer.from([version, 0, 0, 0]), u32(rows.length), ...rows.flatMap(([many, n]) => [u32(many), i32(n)]));
  const length = (rows: [number, number][]): number => rows.reduce((n, [many, each]) => n + many * each, 0);
  const trak = (handler: string, timescale: number, version: number, times: [number, number][], edit: Buffer[], ...tables: Buffer[]): Buffer =>
    box("trak", ...edit, box("mdia", box("mdhd", Buffer.from([version, 0, 0, 0]), u32(0), u32(0), u32(timescale), u32(length(times)), u32(0)), hdlr(handler), box("minf", box("stbl", timed("stts", times), ...tables))));
  const entry = box("avc1", Buffer.alloc(24), u16(o.width ?? 1440), u16(o.height ?? 900), Buffer.alloc(50));
  // The sound in pieces of 7 bytes, `perChunk` pieces together, with a picture's bytes between two such chunks.
  const bytes = Buffer.from(sound ?? "", "utf8");
  const pieces = Array.from({ length: Math.ceil(bytes.length / 7) }, (_, i) => bytes.subarray(i * 7, i * 7 + 7));
  const per = o.perChunk ?? 2;
  const chunks: Buffer[][] = [];
  for (let i = 0; i < pieces.length; i += chunks.at(-1)?.length ?? 1) chunks.push(pieces.slice(i, i + (o.shortStart && i === 0 ? 1 : per)));
  // A new entry wherever a chunk holds another number of pieces than the one before.
  const runs = chunks.flatMap((c, i) => (c.length === chunks[i - 1]?.length ? [] : [[i + 1, c.length, 1]]));
  const stsc = [runs.length, ...runs.flat()];
  const build = (at: number): Buffer => {
    let here = at + 8; // past the mdat box's own header
    const offsets = chunks.map((c) => {
      here += 5;
      const start = here;
      here += c.reduce((n, x) => n + x.length, 0);
      return start;
    });
    const holds = o.holds ?? [[frames, 1024]];
    const picture = trak("vide", 15_360, 0, o.pictureTimes ?? [[frames, o.tick ?? 512]], o.pictureEdit ?? ffmpegs, box("stsd", u32(0), u32(1), entry), table("stsz", 9, frames), ...(holds.length === 0 ? [] : [timed("ctts", holds, o.holdsVersion)]));
    const tracks = [
      picture,
      ...(o.twoPictures ? [picture] : []),
      ...(sound === null
        ? []
        : [trak("soun", o.soundScale ?? 44_100, o.soundMdhdVersion ?? 0, o.soundTimes?.(pieces.length) ?? [[pieces.length, 1024]], o.soundEdit ?? ffmpegs, box("stsd", u32(0), u32(1), soundEntry()), table("stsc", ...stsc), table("stsz", 0, pieces.length, ...pieces.map((x) => x.length)), table("stco", offsets.length, ...offsets))]),
    ];
    return box("moov", o.mvhd ?? box("mvhd", u32(0), u32(0), u32(0), u32(1000), u32(lasts), Buffer.alloc(80)), ...tracks, ...(o.extra ?? []));
  };
  const ftyp = box("ftyp", Buffer.from("isom", "latin1"), u32(512), Buffer.from("isomavc1", "latin1"));
  const moov = build(ftyp.length + build(0).length);
  return Buffer.concat([ftyp, moov, box("mdat", ...chunks.flatMap((c) => [Buffer.alloc(5, 7), ...c]))]);
}
/** R-208: a WebP that says how large it is, in each of the three forms an encoder writes. */
export function webp(width: number, height: number, form: "VP8 " | "VP8L" | "VP8X" = "VP8 "): Buffer {
  const le = (n: number, bytes: number): Buffer => Buffer.from(Array.from({ length: bytes }, (_, i) => (n >> (8 * i)) & 0xff));
  const body =
    form === "VP8 "
      ? Buffer.concat([Buffer.from([0x10, 0, 0, 0x9d, 0x01, 0x2a]), le(width, 2), le(height, 2)])
      : form === "VP8L"
        ? Buffer.concat([Buffer.from([0x2f]), le((width - 1) | ((height - 1) << 14), 4), Buffer.alloc(8)])
        : Buffer.concat([Buffer.alloc(4), le(width - 1, 3), le(height - 1, 3)]);
  return Buffer.concat([Buffer.from("RIFF", "latin1"), le(12 + body.length, 4), Buffer.from("WEBP", "latin1"), Buffer.from(form, "latin1"), le(body.length, 4), body]);
}
