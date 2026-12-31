/**
 * R-111: what the build reads from a help video's files. Pure: it takes bytes and returns facts or the reason the bytes
 * are refused, so scripts/video-files.ts (which reads the files) and the tests share one reading.
 *
 * The MP4 is read box by box (ISO/IEC 14496-12): the build never trusts a typed running time. It must be
 *   - an MP4 (an `ftyp` box first),
 *   - H.264 video (an `avc1` or `avc3` sample entry), so Safari, Chrome and Firefox play it,
 *   - silent, or with one sound track, which is AAC-LC (R-191, R-195: an `mp4a` entry whose `esds` names the coding and holds the
 *     audio configuration that says AAC-LC, because MP3 and other AACs sit in an `mp4a` entry too),
 *   - fast-start (`moov` before `mdat`), so a player can start before the whole file arrives,
 * and its running time is `mvhd` duration / timescale, rounded to whole seconds, at least 1.
 */

/** R-111: the largest file each kind may be. The Signature video is kept under 10 MB. */
export const VIDEO_LIMITS = Object.freeze({ mp4: 10_000_000, vtt: 100_000, webp: 1_000_000 });

export type VideoFileKind = keyof typeof VIDEO_LIMITS;

export interface Mp4Facts {
  /** mvhd duration / timescale, rounded to whole seconds. */
  durationSeconds: number;
}

export type Read<T> = { ok: true; value: T } | { ok: false; reason: string };

interface Box {
  type: string;
  /** Offset of the box's payload (after its header). */
  start: number;
  /** Offset just past the box. */
  end: number;
}

/** The boxes directly inside [from, to). Throws on a box whose size runs past `to` or is too small. */
function boxes(b: Uint8Array, from: number, to: number): Box[] {
  const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const out: Box[] = [];
  let at = from;
  while (at < to) {
    if (to - at < 8) throw new Error(`a box header at byte ${at} is cut off`);
    let size = view.getUint32(at);
    const type = String.fromCharCode(b[at + 4] ?? 0, b[at + 5] ?? 0, b[at + 6] ?? 0, b[at + 7] ?? 0);
    let header = 8;
    if (size === 1) {
      if (to - at < 16) throw new Error(`the ${type} box's 64-bit size at byte ${at} is cut off`);
      const big = view.getBigUint64(at + 8);
      if (big > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error(`the ${type} box at byte ${at} is too large`);
      size = Number(big);
      header = 16;
    } else if (size === 0) {
      size = to - at; // to the end of the enclosing space
    }
    if (size < header || at + size > to) throw new Error(`the ${type} box at byte ${at} (size ${size}) runs past its container`);
    out.push({ type, start: at + header, end: at + size });
    at += size;
  }
  return out;
}

const child = (b: Uint8Array, box: Box, type: string): Box | undefined => boxes(b, box.start, box.end).find((x) => x.type === type);
const children = (b: Uint8Array, box: Box, type: string): Box[] => boxes(b, box.start, box.end).filter((x) => x.type === type);

/** The two codings in `esds` (ISO/IEC 14496-1) that can be AAC-LC: MPEG-4 audio, and MPEG-2 AAC-LC. */
const MAY_BE_AAC_LC = new Set([0x40, 0x67]);
/** The audio object type (ISO/IEC 14496-3) that is AAC-LC, and the names of others a file may well have. */
const AAC_LC = 2;
const AUDIO_TYPES: Readonly<Record<number, string>> = { 1: "AAC Main", 3: "AAC SSR", 4: "AAC LTP", 5: "HE-AAC", 29: "HE-AAC v2", 34: "MP3", 36: "ALS", 42: "xHE-AAC" };

/** The first descriptor in [from, to), when it has this tag: where its body starts and ends. */
function descriptor(b: Uint8Array, from: number, to: number, tag: number): { start: number; end: number } | null {
  if (from >= to || b[from] !== tag) return null;
  let at = from + 1;
  let size = 0;
  // The length takes 1 to 4 bytes, 7 bits in each, the last without the high bit.
  for (let n = 0; n < 4 && at < to; n++) {
    const byte = b[at++] ?? 0;
    size = size * 128 + (byte & 0x7f);
    if ((byte & 0x80) === 0) break;
  }
  return at + size > to ? null : { start: at, end: at + size };
}

/** What an `mp4a` sample entry's `esds` box says the sound is: its coding, and the object type in its audio configuration. */
function soundIn(b: Uint8Array, entry: Box): { coding: number | null; type: number | null } {
  const unknown = { coding: null, type: null };
  // A sound sample entry holds 28 fixed bytes, then boxes.
  if (entry.end - entry.start < 28) return unknown;
  const esds = boxes(b, entry.start + 28, entry.end).find((x) => x.type === "esds");
  const es = esds ? descriptor(b, esds.start + 4, esds.end, 0x03) : null; // after version and flags
  if (!es) return unknown;
  const flags = b[es.start + 2] ?? 0; // after ES_ID (2)
  let at = es.start + 3;
  if (flags & 0x80) at += 2; // dependsOn_ES_ID
  if (flags & 0x40) at += 1 + (b[at] ?? 0); // a URL, behind its length
  if (flags & 0x20) at += 2; // OCR_ES_ID
  const decoder = descriptor(b, at, es.end, 0x04);
  if (!decoder || decoder.end === decoder.start) return unknown;
  const coding = b[decoder.start] ?? null;
  // The coding (1), the stream's kind and buffer (4) and two bit rates (8), then the audio configuration.
  const config = descriptor(b, decoder.start + 13, decoder.end, 0x05);
  if (!config || config.end - config.start < 2) return { coding, type: null };
  const two = ((b[config.start] ?? 0) << 8) | (b[config.start + 1] ?? 0);
  // Five bits. All five set say that the type is 32 or more, and stands in the next six.
  const short = two >> 11;
  return { coding, type: short === 31 ? 32 + ((two >> 5) & 0x3f) : short };
}

/** Why a sound track's sample entries aren't AAC-LC, or null when every one is. */
function notAacLc(b: Uint8Array, entries: Box[]): string | null {
  if (entries.length === 0) return "empty";
  for (const e of entries) {
    if (e.type !== "mp4a") return e.type;
    const { coding, type } = soundIn(b, e);
    if (coding === null) return "mp4a (coding unknown)";
    const named = `coding 0x${coding.toString(16)}`;
    if (!MAY_BE_AAC_LC.has(coding)) return `mp4a (${named})`;
    if (type === null) return `mp4a (${named}, no audio configuration)`;
    if (type !== AAC_LC) return `mp4a (${named}, audio type ${type}${AUDIO_TYPES[type] ? `, ${AUDIO_TYPES[type]}` : ""})`;
  }
  return null;
}

/** Reads an MP4's running time and checks it is H.264, fast-start, and silent or with one AAC-LC track. Never throws. */
export function readMp4(b: Uint8Array): Read<Mp4Facts> {
  if (b.byteLength < 8 || String.fromCharCode(...b.subarray(4, 8)) !== "ftyp") return { ok: false, reason: "is not an MP4 (it does not start with an ftyp box)" };
  try {
    const top = boxes(b, 0, b.byteLength);
    if (top[0]?.type !== "ftyp") return { ok: false, reason: "is not an MP4 (it does not start with an ftyp box)" };
    const moovAt = top.findIndex((x) => x.type === "moov");
    const mdatAt = top.findIndex((x) => x.type === "mdat");
    const moov = top[moovAt];
    if (!moov) return { ok: false, reason: "has no moov box, so its running time can't be read" };
    if (mdatAt === -1) return { ok: false, reason: "has no mdat box (no video data)" };
    if (mdatAt < moovAt) return { ok: false, reason: "is not fast-start (its moov box comes after mdat); encode with -movflags +faststart" };
    const mvhd = child(b, moov, "mvhd");
    if (!mvhd) return { ok: false, reason: "has no mvhd box, so its running time can't be read" };
    const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
    const version = b[mvhd.start] ?? 0;
    let timescale: number;
    let duration: number;
    if (version === 1) {
      if (mvhd.end - mvhd.start < 32) return { ok: false, reason: "has a cut-off mvhd box" };
      timescale = view.getUint32(mvhd.start + 20);
      duration = Number(view.getBigUint64(mvhd.start + 24));
    } else {
      if (mvhd.end - mvhd.start < 20) return { ok: false, reason: "has a cut-off mvhd box" };
      timescale = view.getUint32(mvhd.start + 12);
      duration = view.getUint32(mvhd.start + 16);
    }
    if (timescale === 0) return { ok: false, reason: "has an mvhd timescale of 0" };
    let h264 = false;
    let video = false;
    const sound: Box[][] = [];
    for (const trak of children(b, moov, "trak")) {
      const mdia = child(b, trak, "mdia");
      const hdlr = mdia ? child(b, mdia, "hdlr") : undefined;
      // hdlr: version/flags (4), pre_defined (4), handler_type (4).
      const handler = hdlr && hdlr.end - hdlr.start >= 12 ? String.fromCharCode(...b.subarray(hdlr.start + 8, hdlr.start + 12)) : "";
      if ((handler !== "vide" && handler !== "soun") || !mdia) continue;
      const minf = child(b, mdia, "minf");
      const stbl = minf ? child(b, minf, "stbl") : undefined;
      const sd = stbl ? child(b, stbl, "stsd") : undefined;
      // stsd: version/flags (4), entry_count (4), then sample entries (boxes).
      const entries = sd && sd.end - sd.start >= 8 ? boxes(b, sd.start + 8, sd.end) : [];
      if (handler === "soun") {
        sound.push(entries);
        continue;
      }
      video = true;
      if (entries.some((e) => e.type === "avc1" || e.type === "avc3")) h264 = true;
    }
    if (!video) return { ok: false, reason: "has no video track" };
    if (!h264) return { ok: false, reason: "is not H.264 (no avc1 sample entry); encode with libx264" };
    if (sound.length > 1) return { ok: false, reason: `has ${sound.length} sound tracks; a help video has one or none (R-191)` };
    const other = sound[0] ? notAacLc(b, sound[0]) : null;
    if (other !== null) return { ok: false, reason: `has a sound track that is ${other}, not AAC-LC (R-191); encode with -c:a aac` };
    const durationSeconds = Math.round(duration / timescale);
    if (!Number.isFinite(durationSeconds) || durationSeconds < 1) return { ok: false, reason: `runs ${duration / timescale} s; a help video runs at least 1 s` };
    return { ok: true, value: { durationSeconds } };
  } catch (err) {
    return { ok: false, reason: `is not a readable MP4: ${err instanceof Error ? err.message : String(err)}` };
  }
}

/** A WebVTT file starts with "WEBVTT" (after an optional byte-order mark), then a space, tab or line break, or ends. */
export function isWebVtt(b: Uint8Array): boolean {
  const text = new TextDecoder("utf-8", { fatal: false }).decode(b.subarray(0, 16)).replace(/^﻿/, "");
  return /^WEBVTT(?:[ \t\r\n]|$)/.test(text);
}

/** A WebP file is a RIFF container whose form type is WEBP. */
export function isWebP(b: Uint8Array): boolean {
  const ascii = (from: number, to: number): string => String.fromCharCode(...b.subarray(from, to));
  return b.byteLength >= 12 && ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP";
}

// ─── R-208: is a film for a phone the same film? ─────────────────────────────────────────────────────────────────

export interface FilmFacts {
  /** The picture, in px. */
  width: number;
  height: number;
  /** How many pictures the film has. */
  frames: number;
  /** How long its picture track runs, in seconds, to the thousandth. */
  seconds: number;
  /** The sound as it lies in the file, piece by piece; null when the film is silent. Equal bytes are the same sound. */
  sound: Uint8Array | null;
}

/** The box at the end of a path of boxes, or an error that names the one that isn't there. */
function inside(b: Uint8Array, from: Box, ...path: string[]): Box {
  return path.reduce((box, type) => {
    const next = child(b, box, type);
    if (!next) throw new Error(`no ${type} box in its ${box.type} box`);
    return next;
  }, from);
}

/** The bytes of a track's samples in playing order, from its three tables: how large each is, how many lie together, and where. */
function samples(b: Uint8Array, stbl: Box): Uint8Array {
  const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const stsz = inside(b, stbl, "stsz");
  const same = view.getUint32(stsz.start + 4);
  const count = view.getUint32(stsz.start + 8);
  const size = (i: number): number => same || view.getUint32(stsz.start + 12 + 4 * i);
  const stco = inside(b, stbl, "stco"); // its sibling co64 is for files over 4 GB; a help video is at most 10 MB
  const chunks = view.getUint32(stco.start + 4);
  const offset = (i: number): number => view.getUint32(stco.start + 8 + 4 * i);
  // stsc: [first chunk (from 1), samples in each, …], each entry good until the next one's first chunk.
  const stsc = inside(b, stbl, "stsc");
  const runs = Array.from({ length: view.getUint32(stsc.start + 4) }, (_, i) => ({ first: view.getUint32(stsc.start + 8 + 12 * i), each: view.getUint32(stsc.start + 12 + 12 * i) }));
  const parts: Uint8Array[] = [];
  let next = 0;
  let run = 0;
  for (let c = 0; c < chunks; c++) {
    while ((runs[run + 1]?.first ?? Infinity) <= c + 1) run++;
    let at = offset(c);
    for (let k = 0; k < (runs[run]?.each ?? 0) && next < count; k++, next++) {
      const end = at + size(next);
      if (end > b.byteLength) throw new Error("a sample lies past the end of the file");
      parts.push(b.subarray(at, end));
      at = end;
    }
  }
  if (next !== count) throw new Error(`its tables place ${next} of ${count} samples`);
  const out = new Uint8Array(parts.reduce((n, p) => n + p.byteLength, 0));
  parts.reduce((at, p) => (out.set(p, at), at + p.byteLength), 0);
  return out;
}

/** What two cuts of one film have in common, and the size of its picture. For a file {@link readMp4} accepts. Never throws. */
export function readFilm(b: Uint8Array): Read<FilmFacts> {
  try {
    const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
    const moov = inside(b, { type: "file", start: 0, end: b.byteLength }, "moov");
    let picture: Omit<FilmFacts, "sound"> | null = null;
    let sound: Uint8Array | null = null;
    for (const trak of children(b, moov, "trak")) {
      const hdlr = inside(b, trak, "mdia", "hdlr");
      const handler = String.fromCharCode(...b.subarray(hdlr.start + 8, hdlr.start + 12));
      if (handler !== "vide" && handler !== "soun") continue;
      const stbl = inside(b, trak, "mdia", "minf", "stbl");
      if (handler === "soun") {
        sound = samples(b, stbl);
        continue;
      }
      const stsd = inside(b, stbl, "stsd");
      const entry = boxes(b, stsd.start + 8, stsd.end)[0];
      if (!entry || entry.end - entry.start < 28) throw new Error("no picture size");
      const mdhd = inside(b, trak, "mdia", "mdhd");
      if (b[mdhd.start] !== 0) throw new Error("an mdhd box of the long form, which only a film of days needs");
      const timescale = view.getUint32(mdhd.start + 12);
      const duration = view.getUint32(mdhd.start + 16);
      if (timescale === 0) throw new Error("an mdhd timescale of 0");
      picture = {
        width: view.getUint16(entry.start + 24),
        height: view.getUint16(entry.start + 26),
        frames: view.getUint32(inside(b, stbl, "stsz").start + 8),
        seconds: Math.round((duration / timescale) * 1000) / 1000,
      };
    }
    if (!picture) throw new Error("no video track");
    return { ok: true, value: { ...picture, sound } };
  } catch (err) {
    return { ok: false, reason: `has tables that can't be read: ${err instanceof Error ? err.message : String(err)}` };
  }
}

/** How large a WebP picture is, from its first chunk: lossy (`VP8 `), lossless (`VP8L`) or extended (`VP8X`). */
export function webpSize(b: Uint8Array): { width: number; height: number } | null {
  if (!isWebP(b) || b.byteLength < 30) return null;
  const at = (i: number, bytes: number): number => Array.from({ length: bytes }, (_, k) => (b[i + k] ?? 0) * 2 ** (8 * k)).reduce((x, y) => x + y, 0);
  const form = String.fromCharCode(...b.subarray(12, 16));
  const size =
    form === "VP8 " && at(23, 3) === 0x2a019d
      ? { width: at(26, 2) & 0x3fff, height: at(28, 2) & 0x3fff }
      : form === "VP8L" && b[20] === 0x2f
        ? { width: (at(21, 2) & 0x3fff) + 1, height: ((at(22, 3) >> 6) & 0x3fff) + 1 }
        : form === "VP8X"
          ? { width: at(24, 3) + 1, height: at(27, 3) + 1 }
          : null;
  return size && size.width > 0 && size.height > 0 ? size : null;
}
