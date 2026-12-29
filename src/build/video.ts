/**
 * R-111: what the build reads from a help video's files. Pure: it takes bytes and returns facts or the reason the bytes
 * are refused, so scripts/video-files.ts (which reads the files) and the tests share one reading.
 *
 * The MP4 is read box by box (ISO/IEC 14496-12): the build never trusts a typed running time. It must be
 *   - an MP4 (an `ftyp` box first),
 *   - H.264 video (an `avc1` or `avc3` sample entry), so Safari, Chrome and Firefox play it,
 *   - silent, or with one sound track, which is AAC (R-191: `mp4a`, and `esds` says AAC, because MP3 sits in an `mp4a` entry too),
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

/** What `esds` calls AAC (ISO/IEC 14496-1): MPEG-4 audio, and the three MPEG-2 AAC profiles. */
const AAC = new Set([0x40, 0x66, 0x67, 0x68]);

/** The coding an `mp4a` sample entry's `esds` box names, or null when it names none. */
function soundCoding(b: Uint8Array, entry: Box): number | null {
  // A sound sample entry holds 28 fixed bytes, then boxes.
  if (entry.end - entry.start < 28) return null;
  const esds = boxes(b, entry.start + 28, entry.end).find((x) => x.type === "esds");
  if (!esds) return null;
  let at = esds.start + 4; // after version and flags
  /** Steps into the descriptor at `at` when it has this tag. Its length takes 1 to 4 bytes, the last without the high bit. */
  const into = (tag: number): boolean => {
    if (b[at] !== tag) return false;
    at += 1;
    for (let n = 0; n < 3 && ((b[at] ?? 0) & 0x80) !== 0; n++) at += 1;
    at += 1;
    return at < esds.end;
  };
  if (!into(0x03)) return null;
  const flags = b[at + 2] ?? 0; // after ES_ID (2)
  at += 3;
  if (flags & 0x80) at += 2; // dependsOn_ES_ID
  if (flags & 0x40) at += 1 + (b[at] ?? 0); // a URL, behind its length
  if (flags & 0x20) at += 2; // OCR_ES_ID
  return into(0x04) ? (b[at] ?? null) : null;
}

/** Why a sound track's sample entries aren't AAC, or null when every one is. */
function notAac(b: Uint8Array, entries: Box[]): string | null {
  if (entries.length === 0) return "empty";
  for (const e of entries) {
    if (e.type !== "mp4a") return e.type;
    const coding = soundCoding(b, e);
    if (coding === null || !AAC.has(coding)) return `mp4a (coding ${coding === null ? "unknown" : `0x${coding.toString(16)}`})`;
  }
  return null;
}

/** Reads an MP4's running time and checks it is H.264, fast-start, and silent or with one AAC track. Never throws. */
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
    const other = sound[0] ? notAac(b, sound[0]) : null;
    if (other !== null) return { ok: false, reason: `has a sound track that is ${other}, not AAC (R-191); encode with -c:a aac` };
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
