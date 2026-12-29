/**
 * R-191: a voice on a help video. The film stays as it was recorded: silent, and named in the script by its git blob, so
 * the words can be spoken again at any time. A script is `voice/<app>/<slug>.yaml`:
 *
 *   film: <git blob id of the silent .mp4>
 *   seconds: 60                     # how long the film runs
 *   lines:
 *     - at: 1.3                     # the second in the film this line belongs to
 *       chapter: open-your-profile  # the line that opens this chapter (every chapter of the article, in order)
 *       say: "Let's add a photo of you."
 *
 * One request buys the whole script in one take, so the voice sounds the same from line to line, and brings the time of
 * every letter. Each line is cut out of that take and laid on its moment. Between two moments the film runs faster or
 * slower, so that it fits what is said. The caption is the line, word for word; the voice says "and" for the app's own "&".
 *
 * Everything is checked before a letter is bought, and nothing in the repository is written until every video asked for is
 * made. An answer that was paid for is kept in the work folder and used again.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseDocument } from "yaml";
import { readMp4, VIDEO_LIMITS } from "../src/build/video.js";
import { withoutGitLocation } from "./git-env.mjs";
import { vttText, vttTime, X264_ARGS } from "./record-core.js";
import { workFolderError } from "./work-folder.js";

/** The voice Kelly chose (R-191), and how it is asked for. The same text with the same settings is the same purchase. */
export const VOICE = Object.freeze({
  voiceId: "kPzsL2i3teMYv0FxEYQ6",
  model: "eleven_v3",
  settings: Object.freeze({ stability: 0.5 }),
  seed: 1229,
  format: "mp3_44100_128",
});
/** The voice is played this much faster than it was spoken. */
const PACE = 1.08;
/** Quiet after a line, and after the last one, in seconds. */
const GAP = 0.45;
const LAST_GAP = 1.2;
/** The film never runs faster than this, nor slower than half its speed: a line that needs more doesn't fit its moment. */
const FASTEST = 2;
const SLOWEST = 0.5;
/** How much sound follows the last letter. */
const TAIL = 0.3;

export interface VoiceLine {
  at: number;
  chapter?: string;
  say: string;
}
export interface VoiceScript {
  film: string;
  seconds: number;
  lines: VoiceLine[];
}
export interface Letters {
  characters: string[];
  starts: number[];
  ends: number[];
}
/** One line in the finished video: its cut of the take, its stretch of the film, and where both land. */
export interface Piece {
  /** The take, in its own seconds. */
  cutFrom: number;
  cutTo: number;
  /** The film. */
  filmFrom: number;
  filmTo: number;
  /** The finished video. */
  startsAt: number;
  runs: number;
  /** How fast the film runs under this line. */
  speed: number;
}

/** A reason to stop that a person can act on. */
export class VoiceStop extends Error {}
const stop = (why: string): never => {
  throw new VoiceStop(why);
};

/** What the voice says for a line: the app's "&" is read "and". */
export const spoken = (say: string): string => say.replace(/ & /g, " and ");

/** Reads a script file, and refuses one whose words or moments can't be right. `chapters` are the article's own ids. */
export function readScript(text: string, chapters: readonly string[]): VoiceScript {
  const doc = parseDocument(text, { uniqueKeys: true });
  if (doc.errors[0]) stop(`it is not good YAML: ${doc.errors[0].message.split("\n")[0]}`);
  const v = doc.toJS() as Record<string, unknown> | null;
  if (v === null || typeof v !== "object" || Array.isArray(v)) return stop("it needs film, seconds and lines");
  const strange = Object.keys(v).filter((k) => !["film", "seconds", "lines"].includes(k));
  if (strange.length > 0) stop(`unknown key ${strange.join(", ")}`);
  const { film, seconds, lines } = v;
  if (typeof film !== "string" || !/^[0-9a-f]{40}$/.test(film)) return stop("film must be the silent video's git blob id (40 hex)");
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds <= 0) return stop("seconds must be the film's running time");
  if (!Array.isArray(lines) || lines.length === 0) return stop("lines must be a list with at least one line");
  const out: VoiceLine[] = [];
  let before = -1;
  lines.forEach((l: unknown, i) => {
    const n = `line ${i + 1}`;
    if (l === null || typeof l !== "object" || Array.isArray(l)) return stop(`${n} must be { at, chapter?, say }`);
    const { at, chapter, say, ...rest } = l as Record<string, unknown>;
    if (Object.keys(rest).length > 0) stop(`${n}: unknown key ${Object.keys(rest).join(", ")}`);
    if (typeof at !== "number" || !Number.isFinite(at) || at < 0) return stop(`${n}: at must be a second in the film`);
    if (at <= before) stop(`${n}: at ${at} must be after the line before it (${before})`);
    if (at >= seconds) stop(`${n}: at ${at} is at or past the end of the film (${seconds} s)`);
    before = at;
    if (typeof say !== "string" || say === "" || say !== say.trim() || /\s{2}|[\r\n\t]/.test(say)) return stop(`${n}: say must be one line of words, with single spaces`);
    if (/[<>[\]{}*_`]/.test(say)) stop(`${n}: say holds a mark that would be read out or taken for a command`);
    if (chapter !== undefined && typeof chapter !== "string") return stop(`${n}: chapter must be a chapter id`);
    out.push({ at, ...(chapter === undefined ? {} : { chapter }), say });
  });
  const named = out.flatMap((l) => (l.chapter === undefined ? [] : [l.chapter]));
  if (named.join() !== chapters.join()) stop(`its chapters are ${named.join(", ") || "none"}; the article's are ${chapters.join(", ") || "none"}`);
  if (chapters.length > 0 && out[0]?.chapter === undefined) stop("the first line opens the first chapter");
  return { film, seconds, lines: out };
}

/** The whole text of one purchase, and where each line stands in it. */
export function takeText(script: VoiceScript): { text: string; at: { from: number; to: number }[] } {
  const at: { from: number; to: number }[] = [];
  let text = "";
  for (const l of script.lines) {
    if (text !== "") text += " ";
    const from = text.length;
    text += spoken(l.say);
    at.push({ from, to: text.length });
  }
  return { text, at };
}

/** The name an answer is kept under: another word, voice or setting is another purchase. */
export const takeKey = (text: string): string => createHash("sha256").update(JSON.stringify([VOICE, text])).digest("hex").slice(0, 16);

/** Reads ElevenLabs' answer: the sound, and one time for every letter of `text`. */
export function readAnswer(json: string, text: string): { mp3: Buffer; letters: Letters } {
  let v: { audio_base64?: unknown; alignment?: { characters?: unknown; character_start_times_seconds?: unknown; character_end_times_seconds?: unknown } | null };
  try {
    v = JSON.parse(json) as typeof v;
  } catch {
    return stop("the answer isn't JSON");
  }
  const a = v?.alignment;
  const characters = a?.characters;
  const starts = a?.character_start_times_seconds;
  const ends = a?.character_end_times_seconds;
  if (!Array.isArray(characters) || !Array.isArray(starts) || !Array.isArray(ends)) return stop("the answer has no letter times");
  if (characters.join("") !== text) stop("the letter times don't match the script: they are for other words");
  // By UTF-16 unit, as the script's own places are counted: a letter that takes two units gets its time twice.
  const letters: Letters = { characters: [], starts: [], ends: [] };
  if (characters.length !== starts.length || characters.length !== ends.length) stop("the letter times don't match the script: some letters have no time");
  let last = 0;
  characters.forEach((c: unknown, i) => {
    const s: unknown = starts[i];
    const e: unknown = ends[i];
    if (typeof c !== "string" || typeof s !== "number" || typeof e !== "number" || !Number.isFinite(s) || !Number.isFinite(e) || s < last || e < s) return stop(`the letter times don't match the script: letter ${i + 1} has no good time`);
    last = s;
    for (const unit of c.split("")) {
      letters.characters.push(unit);
      letters.starts.push(s);
      letters.ends.push(e);
    }
  });
  const mp3 = typeof v.audio_base64 === "string" ? Buffer.from(v.audio_base64, "base64") : Buffer.alloc(0);
  // 128 kbit/s is 16,000 bytes a second. Less sound than letters would cut the last line off.
  const speaks = letters.ends.at(-1) ?? 0;
  if (mp3.length < speaks * 16_000 * 0.95) stop(`the sound is shorter than its letter times (${(mp3.length / 16_000).toFixed(1)} s for ${speaks.toFixed(1)} s)`);
  return { mp3, letters };
}

const RATE = 16_000;
/** The take as samples, without the low hum under a voice, which would hide a pause. */
function samplesOf(mp3: string, ffmpeg: string): Int16Array {
  const r = spawnSync(ffmpeg, ["-hide_banner", "-loglevel", "error", "-i", mp3, "-af", "highpass=f=300:p=2,highpass=f=300:p=2", "-ac", "1", "-ar", String(RATE), "-f", "s16le", "-"], { maxBuffer: 256 * 1024 * 1024, timeout: 120_000 });
  if (r.error || r.status !== 0) return stop(`ffmpeg ${r.error ? r.error.message : `exited ${r.status}: ${r.stderr.toString().trim().split("\n").pop() ?? ""}`}`);
  return new Int16Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + (r.stdout.length & ~1)));
}

/**
 * The letter times are a little early or late, so a cut between two lines can lie on the end of one word or the start of the next.
 * This keeps it inside the nearest pause within 0.3 s, 0.04 s clear of both words. A pause is a tenth of a second of quiet: a "p"
 * or a "t" holds its breath for less. With no pause there, the cut stays.
 */
export function inThePause(samples: Int16Array, cut: number): number {
  const step = RATE / 100;
  const quiet = (n: number): boolean => {
    let sum = 0;
    for (let i = n * step; i < (n + 1) * step; i++) sum += (samples[i] ?? 0) ** 2;
    return Math.sqrt(sum / step) < 130; // -48 dB
  };
  const at = Math.round(cut * 100);
  let best = cut;
  let far = Infinity;
  for (let n = Math.max(0, at - 60); n <= at + 60; n++) {
    const from = n;
    while (n <= at + 60 && quiet(n)) n++;
    if (n - from < 10) continue;
    const to = Math.min(Math.max(cut, from / 100 + 0.04), n / 100 - 0.04);
    if (Math.abs(to - cut) < far && Math.abs(to - cut) <= 0.35) [best, far] = [to, Math.abs(to - cut)];
  }
  return best;
}

/** Lays each line on its moment in the film. The cuts lie between two lines, where nobody speaks; `settle` finds the pause there. */
export function layLines(script: VoiceScript, letters: Letters, settle: (cut: number) => number = (cut) => cut): { opening: { filmTo: number; runs: number }; pieces: Piece[]; seconds: number } {
  const { at } = takeText(script);
  const start = (i: number): number => letters.starts[at[i]?.from ?? -1] ?? stop(`line ${i + 1} has no letter times`);
  const end = (i: number): number => letters.ends[(at[i]?.to ?? 0) - 1] ?? stop(`line ${i + 1} has no letter times`);
  const n = script.lines.length;
  const first = script.lines[0]?.at ?? 0;
  const pieces: Piece[] = [];
  const cuts = script.lines.slice(1).map((_, i) => settle((end(i) + start(i + 1)) / 2));
  let now = first / FASTEST;
  script.lines.forEach((line, i) => {
    const last = i === n - 1;
    const cutFrom = cuts[i - 1] ?? 0;
    const cutTo = cuts[i] ?? end(i) + TAIL;
    const speech = (cutTo - cutFrom) / PACE;
    const filmTo = script.lines[i + 1]?.at ?? script.seconds;
    const film = filmTo - line.at;
    const runs = Math.max(speech + (last ? LAST_GAP : GAP), film / FASTEST);
    const speed = film / runs;
    if (speed < SLOWEST) stop(`line ${i + 1} doesn't fit: "${line.say}" takes ${runs.toFixed(1)} s and the film has ${film.toFixed(1)} s for it. Say it shorter, or join it to the line beside it`);
    pieces.push({ cutFrom, cutTo, filmFrom: line.at, filmTo, startsAt: now, runs, speed });
    now += runs;
  });
  return { opening: { filmTo: first, runs: first / FASTEST }, pieces, seconds: now };
}

/** The captions: each line, word for word, from its first moment to the next line's. */
export const captionsOf = (script: VoiceScript, pieces: readonly Piece[]): string =>
  ["WEBVTT", "", ...pieces.flatMap((p, i) => [String(i + 1), `${vttTime(p.startsAt * 1000)} --> ${vttTime((p.startsAt + p.runs) * 1000)}`, vttText(script.lines[i]?.say ?? ""), ""])].join("\n");

/** Each chapter starts on the whole second its first line starts in, so nothing of the line is missed. */
export function chapterSeconds(script: VoiceScript, pieces: readonly Piece[]): Map<string, number> {
  const out = new Map<string, number>();
  script.lines.forEach((l, i) => {
    if (l.chapter !== undefined) out.set(l.chapter, out.size === 0 ? 0 : Math.floor(pieces[i]?.startsAt ?? 0));
  });
  const all = [...out.values()];
  if (all.some((s, i) => i > 0 && s <= (all[i - 1] ?? 0))) stop(`two chapters start in the same second (${all.join(", ")})`);
  return out;
}

const FRONT = /^---\n([\s\S]*?)\n---\n/;
/** The article with its chapters' new seconds. Nothing else in it changes. */
export function withSeconds(article: string, seconds: ReadonlyMap<string, number>): string {
  const front = FRONT.exec(article)?.[0] ?? stop("the article has no front matter");
  let out = front;
  for (const [id, s] of seconds) {
    // An id's own startSeconds: no other id stands between the two.
    const own = new RegExp(`(\\bid: ${id}(?![\\w-])(?:(?!\\bid: )[\\s\\S])*?\\bstartSeconds: )\\d+`, "g");
    if ((out.match(own) ?? []).length !== 1) stop(`the article doesn't name chapter ${id} once`);
    out = out.replace(own, `$1${s}`);
  }
  return out + article.slice(front.length);
}

/** The filter that cuts the film and the take, and joins them. Input 0 is the take, input 1 the film. */
export function filterFor(laid: ReturnType<typeof layLines>): string {
  const t = (s: number): string => s.toFixed(3);
  const film: string[] = laid.opening.runs > 0 ? [`[1:v]trim=0:${t(laid.opening.filmTo)},setpts=(PTS-STARTPTS)/${FASTEST}[open]`] : [];
  const sound: string[] = [];
  laid.pieces.forEach((p, i) => {
    const runs = (p.cutTo - p.cutFrom) / PACE;
    film.push(`[1:v]trim=${t(p.filmFrom)}:${t(p.filmTo)},setpts=(PTS-STARTPTS)/${p.speed.toFixed(5)}[v${i}]`);
    sound.push(`[0:a]atrim=${t(p.cutFrom)}:${t(p.cutTo)},asetpts=PTS-STARTPTS,atempo=${PACE},afade=t=in:d=0.015,afade=t=out:st=${t(Math.max(0, runs - 0.03))}:d=0.03,adelay=${Math.round(p.startsAt * 1000)}:all=1[a${i}]`);
  });
  const n = laid.pieces.length;
  const join = `${laid.opening.runs > 0 ? "[open]" : ""}${laid.pieces.map((_, i) => `[v${i}]`).join("")}concat=n=${film.length}:v=1:a=0,fps=30,format=yuv420p[v]`;
  const mix = `${laid.pieces.map((_, i) => `[a${i}]`).join("")}amix=inputs=${n}:normalize=0,loudnorm=I=-17:TP=-1.5,aresample=44100,apad,atrim=0:${t(laid.seconds)}[a]`;
  return [...film, ...sound, join, mix].join(";");
}

/** The silent film from this repository's own history. */
function filmFromGit(root: string, blob: string): Uint8Array | null {
  const r = spawnSync("git", ["cat-file", "blob", blob], { cwd: root, env: withoutGitLocation(), maxBuffer: 4 * VIDEO_LIMITS.mp4 });
  return r.error || r.status !== 0 ? null : new Uint8Array(r.stdout);
}

export interface VoiceOptions {
  root: string;
  app: string;
  slugs: string[];
  work: string;
  /** The most letters this run may buy. */
  maxCharacters: number;
  /** Reads the key when it is needed, and not before. */
  key: () => string | null;
  fetch?: typeof fetch;
  timeoutMs?: number;
  film?: (root: string, blob: string) => Uint8Array | null;
  ffmpeg?: string;
  say?: (line: string) => void;
}

/** Asks once. Never tried again by itself: an answer that didn't come may have been paid for. */
async function ask(o: VoiceOptions, key: string, text: string): Promise<string> {
  const hide = (s: string): string => s.split(key).join("***");
  let r: Response;
  let body: string;
  try {
    r = await (o.fetch ?? fetch)(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE.voiceId}/with-timestamps?output_format=${VOICE.format}`, {
      method: "POST",
      headers: { "xi-api-key": key, "content-type": "application/json" },
      body: JSON.stringify({ text, model_id: VOICE.model, seed: VOICE.seed, voice_settings: VOICE.settings }),
      signal: AbortSignal.timeout(o.timeoutMs ?? 180_000),
    });
    body = await r.text();
  } catch (err) {
    const why = err instanceof Error && err.name === "TimeoutError" ? "didn't answer in time" : `couldn't be reached: ${hide(err instanceof Error ? err.message : String(err))}`;
    return stop(`ElevenLabs ${why}. It may have been paid for: look at the account's counter before another run`);
  }
  if (r.status !== 200) stop(`ElevenLabs answered ${r.status}: ${hide(body).slice(0, 300)}`);
  return body;
}

export interface VoiceResult {
  code: 0 | 1;
  /** Requests sent, and the letters in them. */
  calls: number;
  characters: number;
}

/** Speaks the scripts of `slugs`, one after another, and writes each .mp4, .vtt and the article's chapter seconds, or nothing. */
export async function runVoice(o: VoiceOptions): Promise<VoiceResult> {
  const say = o.say ?? ((l: string) => console.log(l));
  const spent = { calls: 0, characters: 0 };
  let at = "";
  try {
    if (o.slugs.length === 0) stop("no video is named");
    const jobs = o.slugs.map((slug) => {
      at = slug;
      const badFolder = workFolderError(o.root, o.work, slug);
      if (badFolder) stop(badFolder);
      const files = { script: join(o.root, "voice", o.app, `${slug}.yaml`), article: join(o.root, "articles", o.app, `${slug}.md`) };
      if (!existsSync(files.script)) stop(`voice/${o.app}/${slug}.yaml does not exist`);
      if (!existsSync(files.article)) stop(`articles/${o.app}/${slug}.md does not exist`);
      const article = readFileSync(files.article, "utf8");
      const front = parseDocument(FRONT.exec(article)?.[1] ?? "").toJS() as { video?: { src?: string; captions?: string; chapters?: { id: string }[] } } | null;
      const video = front?.video;
      if (video?.src !== `${slug}.mp4` || video.captions !== `${slug}.vtt`) stop(`the article has no video ${slug}.mp4 with captions ${slug}.vtt`);
      const script = readScript(readFileSync(files.script, "utf8"), (video?.chapters ?? []).map((c) => c.id));
      const film = (o.film ?? filmFromGit)(o.root, script.film);
      if (!film) return stop(`the silent film ${script.film} isn't in this clone's history. Run git fetch origin main, with the whole history`);
      const read = readMp4(film);
      if (!read.ok) return stop(`the silent film ${script.film} ${read.reason}`);
      if (read.value.durationSeconds !== Math.round(script.seconds)) stop(`the film runs ${read.value.durationSeconds} s, and the script says ${script.seconds} s`);
      const { text } = takeText(script);
      const dir = join(o.work, slug);
      return { slug, files, article, script, film, text, dir, kept: join(dir, `take-${takeKey(text)}.json`) };
    });
    at = "";
    const toBuy = jobs.filter((j) => !existsSync(j.kept));
    const letters = toBuy.reduce((n, j) => n + j.text.length, 0);
    say(`VOICE ${o.app}: ${jobs.length} videos, ${letters} letters to buy in ${toBuy.length} requests, ${jobs.length - toBuy.length} kept from before`);
    if (letters > o.maxCharacters) stop(`${letters} letters are more than --max-characters ${o.maxCharacters}`);
    let key: string | null = null;
    if (toBuy.length > 0) {
      key = o.key();
      if (!key) stop("no key: ELEVENLABS_API_KEY is not set, in this program's environment or in the file --env-file names");
    }

    const done: { path: string; bytes: string | Uint8Array }[] = [];
    for (const j of jobs) {
      at = j.slug;
      mkdirSync(j.dir, { recursive: true });
      if (!existsSync(j.kept)) {
        spent.calls += 1;
        spent.characters += j.text.length;
        const body = await ask(o, key ?? "", j.text);
        // Kept before it is read: it is paid for, whatever is in it.
        writeFileSync(`${j.kept}.part`, body);
        renameSync(`${j.kept}.part`, j.kept);
      }
      let answer: ReturnType<typeof readAnswer>;
      try {
        answer = readAnswer(readFileSync(j.kept, "utf8"), j.text);
      } catch (err) {
        if (err instanceof VoiceStop) err.message += `. The answer is kept in ${j.kept}; take it away to buy another`;
        throw err;
      }
      const [mp3, film, mp4] = ["take.mp3", "film.mp4", "voiced.mp4"].map((f) => join(j.dir, f)) as [string, string, string];
      writeFileSync(mp3, answer.mp3);
      writeFileSync(film, j.film);
      const ffmpeg = o.ffmpeg ?? "ffmpeg";
      const samples = samplesOf(mp3, ffmpeg);
      const laid = layLines(j.script, answer.letters, (cut) => inThePause(samples, cut));
      const captions = captionsOf(j.script, laid.pieces);
      const article = withSeconds(j.article, chapterSeconds(j.script, laid.pieces));
      const ff = spawnSync(
        ffmpeg,
        ["-hide_banner", "-loglevel", "error", "-y", "-i", mp3, "-i", film, "-filter_complex", filterFor(laid), "-map", "[v]", "-map", "[a]", ...X264_ARGS, "-ac", "1", "-c:a", "aac", "-b:a", "96k", mp4],
        { encoding: "utf8", timeout: 600_000 },
      );
      if (ff.error || ff.status !== 0) stop(`ffmpeg ${ff.error ? ff.error.message : `exited ${ff.status}: ${(ff.stderr ?? "").trim().split("\n").pop() ?? ""}`}`);
      const bytes = new Uint8Array(readFileSync(mp4));
      const read = readMp4(bytes);
      if (!read.ok) return stop(`the finished video ${read.reason}`);
      if (Math.abs(read.value.durationSeconds - laid.seconds) > 1) stop(`the finished video runs ${read.value.durationSeconds} s, not ${laid.seconds.toFixed(1)} s`);
      if (bytes.length > VIDEO_LIMITS.mp4) stop(`the finished video is ${bytes.length} bytes; at most ${VIDEO_LIMITS.mp4}`);
      const out = join(o.root, "videos", o.app, j.slug);
      done.push({ path: `${out}.mp4`, bytes }, { path: `${out}.vtt`, bytes: captions }, { path: j.files.article, bytes: article });
      const speeds = laid.pieces.map((p) => p.speed);
      say(`SPOKEN ${j.slug}: ${laid.seconds.toFixed(1)} s, was ${j.script.seconds} s; ${laid.pieces.length} lines; the film runs at ${Math.min(...speeds).toFixed(2)} to ${Math.max(...speeds).toFixed(2)} times its speed; ${bytes.length} bytes`);
    }
    at = "";
    for (const d of done) writeFileSync(d.path, d.bytes);
    say(`WRITTEN ${jobs.length} videos, their captions and chapter times. ElevenLabs: ${spent.calls} requests, ${spent.characters} letters`);
    return { code: 0, ...spent };
  } catch (err) {
    const why = err instanceof VoiceStop ? err.message : `something broke: ${err instanceof Error ? err.message : String(err)}`;
    say(`VOICE STOPPED${at === "" ? "" : ` at ${at}`}: ${why}. Nothing was written in the repository. ElevenLabs: ${spent.calls} requests, ${spent.characters} letters`);
    return { code: 1, ...spent };
  }
}

/** ELEVENLABS_API_KEY from this program's environment, or from one line of the file `envFile` names. Never printed. */
export function keyFrom(env: Record<string, string | undefined>, envFile: string | undefined): string | null {
  const own = env.ELEVENLABS_API_KEY?.trim();
  if (own) return own;
  if (envFile === undefined || !existsSync(envFile)) return null;
  const line = /^[ \t]*(?:export[ \t]+)?ELEVENLABS_API_KEY[ \t]*=[ \t]*(?:"([^"\n]*)"|'([^'\n]*)'|([^\s#]*))/m.exec(readFileSync(envFile, "utf8"));
  return (line?.[1] ?? line?.[2] ?? line?.[3])?.trim() || null;
}
