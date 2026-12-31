/**
 * R-111: an article's video files, read from `videos/<app>/` and checked once, for both `npm run check:content` and
 * the build (scripts/load-content.ts calls this). The front matter names the files (src/schema.ts checks the names
 * and the chapter list); here each named file must exist, be the kind its name says (read from its bytes), and fit
 * under its size limit (src/build/video.ts VIDEO_LIMITS). The MP4's running time is measured here and never typed,
 * and every chapter must start before it ends. A file's content address is the first 8 hex of its sha256, as for the
 * pictures: the bundle names `/<app>/video/<sha8>.<ext>` and publish uploads the file under that key.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { isWebP, isWebVtt, playsUnlike, readFilm, readMp4, VIDEO_LIMITS, webpSize, type VideoFileKind } from "../src/build/video.js";
import type { HelpVideoFrontMatter, HelpVideoPhone, HelpVideoPhoneFrontMatter } from "../src/types.js";

/** What the build puts in the bundle for one ready video, measured from its files. */
export interface MeasuredVideo {
  durationSeconds: number;
  /** `/<app>/video/<sha8>.mp4` */
  src: string;
  /** `/<app>/video/<sha8>.vtt` */
  captions: string;
  /** `/<app>/video/<sha8>.webp` */
  poster?: string;
  /** R-208: the film for a phone; its size is measured. */
  phone?: HelpVideoPhone;
}

export interface VideoFileIssue {
  /** The front matter path the issue points at (video.src, video.captions, video.poster, video.phone.*, video.chapters[i].startSeconds). */
  path: string;
  message: string;
}

/** The repo-relative folder an app's video files live in. */
export const videoDir = (app: string): string => `videos/${app}`;

/** The first 8 hex of a file's sha256: its content address, and what `madeFrom` names. */
const sha8 = (bytes: Uint8Array): string => createHash("sha256").update(bytes).digest("hex").slice(0, 8);

/** R-203: a film for a phone held upright, and its poster, are 4 wide and 5 high. */
const isUpright = (p: { width: number; height: number }): boolean => p.width > 0 && p.width * 5 === p.height * 4;

/** One named file: there, under its limit, and the kind its name says. Null, and an issue at `path`, when it isn't. */
function readFile(root: string, rel: string, kind: VideoFileKind, path: string, issues: VideoFileIssue[]): { bytes: Uint8Array; durationSeconds: number | null } | null {
  const refuse = (message: string): null => {
    issues.push({ path, message: `${rel} ${message}` });
    return null;
  };
  const abs = join(root, rel);
  if (!existsSync(abs) || !statSync(abs).isFile()) return refuse("does not exist");
  const size = statSync(abs).size;
  if (size > VIDEO_LIMITS[kind]) return refuse(`is ${size} bytes; a help video's .${kind} may be at most ${VIDEO_LIMITS[kind]} bytes (R-111)`);
  const bytes = new Uint8Array(readFileSync(abs));
  if (kind === "mp4") {
    const r = readMp4(bytes);
    return r.ok ? { bytes, durationSeconds: r.value.durationSeconds } : refuse(r.reason);
  }
  if (kind === "vtt" && !isWebVtt(bytes)) return refuse('is not WebVTT (it must start with "WEBVTT")');
  if (kind === "webp" && !isWebP(bytes)) return refuse("is not a WebP picture (RIFF … WEBP)");
  return { bytes, durationSeconds: null };
}

/**
 * R-208: the film for a phone. It is the computer's film (`computer`, already read and good) cut upright: as many pictures, as
 * long, with the same sound, each starting and playing when the computer film's does, so the captions and chapters fit both. Made from another take, it would go on showing the old
 * screen on phones and nobody would see it, so that is refused first, and alone.
 */
function checkPhone(root: string, app: string, phone: HelpVideoPhoneFrontMatter, computer: { rel: string; bytes: Uint8Array } | null, issues: VideoFileIssue[]): HelpVideoPhone | null {
  const before = issues.length;
  const add = (key: "src" | "poster" | "madeFrom", message: string): void => void issues.push({ path: `video.phone.${key}`, message });
  const rel = { src: `${videoDir(app)}/${phone.src}`, poster: `${videoDir(app)}/${phone.poster}` };
  const film = readFile(root, rel.src, "mp4", "video.phone.src", issues);
  const poster = readFile(root, rel.poster, "webp", "video.phone.poster", issues);
  if (poster) {
    const size = webpSize(poster.bytes);
    if (!size) add("poster", `${rel.poster} is a WebP picture whose size can't be read`);
    else if (!isUpright(size)) add("poster", `${rel.poster} is ${size.width} x ${size.height}; a phone's poster is upright, 4 to 5`);
  }
  if (!film || !computer) return null;
  const now = sha8(computer.bytes);
  if (phone.madeFrom !== now) {
    add(
      "madeFrom",
      `${rel.src} was made from another take of ${computer.rel}: madeFrom is ${phone.madeFrom}, the film is ${now} now. Either make the phone film again with tools/phone-films (its README says how), or take the phone field out: phones then play the computer's film`,
    );
    return null;
  }
  const a = readFilm(film.bytes);
  const b = readFilm(computer.bytes);
  if (!a.ok) add("src", `${rel.src} ${a.reason}`);
  if (!b.ok) add("src", `${computer.rel} ${b.reason}, so the phone's film can't be compared with it`);
  if (!a.ok || !b.ok) return null;
  const { width, height, frames, seconds, sound } = a.value;
  if (!isUpright(a.value)) add("src", `${rel.src} is ${width} x ${height}; a phone's film is upright, 4 to 5`);
  if (frames !== b.value.frames || seconds !== b.value.seconds) add("src", `${rel.src} has ${frames} pictures in ${seconds} s, ${computer.rel} has ${b.value.frames} in ${b.value.seconds} s; the captions and chapters fit only the same film`);
  const same = sound === null || b.value.sound === null ? sound === b.value.sound : Buffer.from(sound).equals(Buffer.from(b.value.sound));
  if (!same) add("src", `${rel.src}: its sound is not the computer film's; copy the sound, don't make it again`);
  const unlike = playsUnlike(a.value, b.value);
  if (unlike.length > 0) add("src", `${rel.src} doesn't play as ${computer.rel} does: ${unlike.join("; ")}. The captions and chapters fit only the same film`);
  if (issues.length > before || !poster) return null;
  return { src: `/${app}/video/${sha8(film.bytes)}.mp4`, poster: `/${app}/video/${sha8(poster.bytes)}.webp`, width, height };
}

/** Reads and checks one article's video files. `measured` is set only when there is no issue. */
export function checkVideoFiles(root: string, app: string, video: Exclude<HelpVideoFrontMatter, "coming-soon">): { issues: VideoFileIssue[]; measured: MeasuredVideo | null } {
  const issues: VideoFileIssue[] = [];
  const read = (key: "src" | "captions" | "poster", kind: VideoFileKind) => {
    const name = video[key];
    const file = name === undefined ? null : readFile(root, `${videoDir(app)}/${name}`, kind, `video.${key}`, issues);
    return file && { ...file, address: `/${app}/video/${sha8(file.bytes)}.${kind}` };
  };
  const src = read("src", "mp4");
  const captions = read("captions", "vtt");
  const poster = read("poster", "webp");
  const phone = video.phone && checkPhone(root, app, video.phone, src && { rel: `${videoDir(app)}/${video.src}`, bytes: src.bytes }, issues);
  const durationSeconds = src?.durationSeconds ?? null;
  if (durationSeconds !== null) {
    video.chapters.forEach((c, i) => {
      if (c.startSeconds >= durationSeconds) {
        issues.push({ path: `video.chapters[${i}].startSeconds`, message: `${c.startSeconds} is at or past the end of the video (it runs ${durationSeconds} s)` });
      }
    });
  }
  if (issues.length > 0 || durationSeconds === null || !src || !captions) return { issues, measured: null };
  return { issues, measured: { durationSeconds, src: src.address, captions: captions.address, ...(poster ? { poster: poster.address } : {}), ...(phone ? { phone } : {}) } };
}
