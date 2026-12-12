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
import { isWebP, isWebVtt, readMp4, VIDEO_LIMITS, type VideoFileKind } from "../src/build/video.js";
import type { HelpVideoFrontMatter } from "../src/types.js";

/** What the build puts in the bundle for one ready video, measured from its files. */
export interface MeasuredVideo {
  durationSeconds: number;
  /** `/<app>/video/<sha8>.mp4` */
  src: string;
  /** `/<app>/video/<sha8>.vtt` */
  captions: string;
  /** `/<app>/video/<sha8>.webp` */
  poster?: string;
}

export interface VideoFileIssue {
  /** The front matter path the issue points at (video.src, video.captions, video.poster, video.chapters[i].startSeconds). */
  path: string;
  message: string;
}

const KIND: Record<"src" | "captions" | "poster", VideoFileKind> = { src: "mp4", captions: "vtt", poster: "webp" };

/** The repo-relative folder an app's video files live in. */
export const videoDir = (app: string): string => `videos/${app}`;

/** Reads and checks one article's video files. `measured` is set only when there is no issue. */
export function checkVideoFiles(root: string, app: string, video: Exclude<HelpVideoFrontMatter, "coming-soon">): { issues: VideoFileIssue[]; measured: MeasuredVideo | null } {
  const issues: VideoFileIssue[] = [];
  const addr: Partial<Record<"src" | "captions" | "poster", string>> = {};
  let durationSeconds: number | null = null;
  for (const key of ["src", "captions", "poster"] as const) {
    const name = video[key];
    if (name === undefined) continue;
    const rel = `${videoDir(app)}/${name}`;
    const abs = join(root, rel);
    const path = `video.${key}`;
    if (!existsSync(abs) || !statSync(abs).isFile()) {
      issues.push({ path, message: `${rel} does not exist` });
      continue;
    }
    const kind = KIND[key];
    const size = statSync(abs).size;
    if (size > VIDEO_LIMITS[kind]) {
      issues.push({ path, message: `${rel} is ${size} bytes; a help video's .${kind} may be at most ${VIDEO_LIMITS[kind]} bytes (R-111)` });
      continue;
    }
    const bytes = new Uint8Array(readFileSync(abs));
    if (kind === "mp4") {
      const r = readMp4(bytes);
      if (!r.ok) {
        issues.push({ path, message: `${rel} ${r.reason}` });
        continue;
      }
      durationSeconds = r.value.durationSeconds;
    } else if (kind === "vtt" && !isWebVtt(bytes)) {
      issues.push({ path, message: `${rel} is not WebVTT (it must start with "WEBVTT")` });
      continue;
    } else if (kind === "webp" && !isWebP(bytes)) {
      issues.push({ path, message: `${rel} is not a WebP picture (RIFF … WEBP)` });
      continue;
    }
    addr[key] = `/${app}/video/${createHash("sha256").update(bytes).digest("hex").slice(0, 8)}.${kind}`;
  }
  if (durationSeconds !== null) {
    video.chapters.forEach((c, i) => {
      if (c.startSeconds >= (durationSeconds ?? 0)) {
        issues.push({ path: `video.chapters[${i}].startSeconds`, message: `${c.startSeconds} is at or past the end of the video (it runs ${durationSeconds} s)` });
      }
    });
  }
  if (issues.length > 0 || durationSeconds === null || !addr.src || !addr.captions) return { issues, measured: null };
  return { issues, measured: { durationSeconds, src: addr.src, captions: addr.captions, ...(addr.poster ? { poster: addr.poster } : {}) } };
}
