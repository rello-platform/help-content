/**
 * R-111: the help-video recorder. It is the screenshot runner (scripts/shoot-core.ts) taking many pictures in a row:
 * the same mode probe and refusals, the same fenced browser (openFencedPage: every non-GET aborted, no other origin, no
 * WebSocket), the same masks painted the same way (captureMasked) before EVERY frame, in the list's landscape desktop
 * frame. The frames are stitched into the video afterwards, rather than recorded with Playwright's recordVideo, for
 * two reasons: a frame is only ever a capture taken after the masks were painted (a live recording would carry every
 * frame between, including a rate drawn before its mask), and the time each frame shows is set by the plan (time to
 * read each caption), not by how fast the laptop happened to run.
 *
 * A plan (shots/<app>.videos.ts) gives each of the article's steps one scene: a persona, a page and the actions a
 * person takes there. The pointer moves to each control; `click` presses it (a click whose window aborts a write fails
 * the scene, so no frame shows a save the fence refused); `point` shows a control without pressing it (a save the
 * runner may not make). A page may move under the pointer, so on arrival the target is measured again and the pointer goes on to
 * where it is now, and just before every press what lies under the pointer has to be the target (scripts/record-pointer.ts).
 * Every request the fence aborts is listed in the scene's record. Captions are the article's own step words, from the build (R-88: the steps are
 * the truth): the step's title, then each sentence of its body, one cue each, timed to the frames. Silent.
 *
 * Two commands: `record` captures the scenes this run's persona can (one persona per server start, as for the
 * pictures; a list that names a local run signs each person in from the demo's own files, so one run takes them all) into a
 * work folder; `assemble` stitches every scene of the article, in step order, into
 * videos/<app>/<slug>.mp4 (H.264, yuv420p, fast-start, no sound, by ffmpeg), .vtt (WebVTT) and .webp (the poster frame,
 * WebP by Chromium's encoder, as the pictures), and prints the front matter (chapters at each step's start).
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { chromium, type Browser, type ElementHandle, type Frame, type Locator, type Page } from "playwright";
import { readMp4 } from "../src/build/video.js";
import { sectionBody, stepSections } from "../src/build/bundle.js";
import { stepBlocks } from "../src/build/steps.js";
import type { HelpBlock, HelpBundle, HelpFrameTarget, HelpInline, HelpShot, HelpShotList, HelpVideoFrontMatter } from "../src/types.js";
import { drawnPage } from "./drawn-page.js";
import { answerErrors, Answers, type SceneAnswer } from "./record-answers.js";
import { checkInside, demoError, DEMOS, listNameOf, strangeDemo, type OtherDemos } from "./record-demos.js";
import { canBeSeen, focusElsewhere, GUARD_ARGS, guardPresses, insteadOf, letGo, pressOnly, samePlace, stillCentre, type Place, type Point } from "./record-pointer.js";
import { knobAt, onValue, readSlider } from "./record-slider.js";
import { admitRun, captureMasked, checkBase, Codec, frameSelector, LOCAL_COPIES, maskedWords, openFencedPage, SETTLE_TIMEOUT_MS, ShotFailure, shotFrames, waitForSettled, type Admitted, type FenceContext } from "./shoot-core.js";
import { localRunErrors, localRunOf } from "./shoot-local.js";
import { workFolderError } from "./work-folder.js";

type FencedPage = Awaited<ReturnType<typeof openFencedPage>>;

// ─── The plan ────────────────────────────────────────────────────────────────────────────────────────────────────

/** Marks the frame a scene ends an action on as the video's poster (exactly one per plan). */
interface Marks {
  /**
   * Show the next caption of the step with this action, and hold for the time it takes to read. It starts after the action,
   * except on a click, a `type` or an `upload` whose caption tells the reader to do something ("Press Save."): that one
   * starts with the pointer on the control, before the press, while the thing it names is on the screen (HA-1461).
   */
  say?: true;
  poster?: true;
}
export type HelpVideoAction =
  | ({ click: string } & Marks)
  | ({ point: string } & Marks)
  | ({ frame: string; point: HelpFrameTarget } & Marks)
  | ({ scrollTo: string } & Marks)
  | ({ frame: string; scrollTo: HelpFrameTarget; align?: "start" | "end" } & Marks)
  | { waitFor: string }
  | ({ hold: number } & Marks)
  // R-112, only in a scene with `writes: "local"`: what a new customer does. `type` types made-up demo words into a
  // field at a readable pace (one frame per character); `frame` + `click` presses a control inside the shot's frame;
  // `upload` presses the control that opens the file picker and picks a file from this repo's shots/ folder.
  | ({ type: string; into: string } & Marks)
  | ({ frame: string; type: string; into: HelpFrameTarget } & Marks)
  | ({ frame: string; click: HelpFrameTarget } & Marks)
  | ({ upload: string; into: string } & Marks)
  | ({ frame: string; upload: string; into: HelpFrameTarget } & Marks)
  // Prompt 469: a key the guide tells the reader to press, in the field that has the focus. Shown as a typed character is: by
  // what it does on the page. No key is drawn over the app; the caption names it, and is up before it is pressed.
  | ({ press: "Enter" } & Marks)
  // Prompt 479: takes a slider's knob and drags it to a value (record-slider.ts).
  | ({ slide: string; to: number } & Marks);

/** R-112: the actions that make the account's own writes, allowed only in a scene with `writes: "local"`. */
const WRITE_SHAPES = new Set(["into,type", "frame,into,type", "click,frame", "into,upload", "frame,into,upload", "press", "slide,to"]);
/** R-112: a picked file: a PNG, a JPEG or (prompt 479) a CSV under the repo's shots/ folder (made-up art and made-up people only). */
const UPLOAD_PATH = /^shots\/[a-z0-9][a-z0-9\-/]*\.(png|jpe?g|csv)$/;
/** R-112: typed words are short made-up demo values (an NMLS, a phone, a company, an amount). */
const TYPE_MAX = 80;

export interface HelpVideoScene {
  /** The article step this scene shows (1 = the first step). */
  step: number;
  /** A persona key of the shot list. */
  persona: string;
  path: string;
  /** The shot list's extra origin, when the scene frames it (R-95 A-2: GETs only, in an --https run). */
  extraOrigin?: string;
  /** As a shot's `mask`; every [data-help-mask] is masked whatever this says. */
  mask: string[];
  hide?: string[];
  /**
   * Titles of iframes the masks and hide list reach besides the shot's own frames: one on no origin of its own, such as
   * PathfinderPro's signature Preview (`<iframe sandbox="" srcdoc>`). The scene fails if a named iframe never appears in
   * any frame of it, or if one reloads between the paint and the capture.
   */
  maskFrames?: string[];
  /**
   * R-112: the scene does the step, so its own writes reach the LOCAL app only: every non-GET to the probed origin
   * (localhost) and to the scene's extraOrigin (the local Home Scout) is let out once, never redirected, and listed.
   * Every other origin stays refused (R-102). Without it the scene lets no write out and a click that writes fails.
   */
  writes?: "local";
  /**
   * The scene picks up the previous scene's page where it left off, with no reload: a value typed in one step and saved
   * in a later one (an NMLS typed in step 3, ticked states in 4, saved in 5) is still in the field, as it is for the
   * person doing it. `path` is not loaded again. Only after the scene just before it in the plan, recorded in the same
   * run, with the same persona, extra origin and writes; never on the first scene.
   */
  continues?: true;
  /**
   * Prompt 479, in a list that names a local run: the demo that draws this scene, by its name in record-demos.ts, or the list's own app. Left
   * out: the list's own. Once one scene of a video names a demo, every scene does. `persona` is then a key of that demo's own list, when it has one.
   */
  demo?: string;
  /**
   * Prompt 479, in a list that names a local run: the made-up answers this scene's page gets (record-answers.ts). Everything it doesn't name goes
   * the way it always goes. R-131: an answer never stands in for a step that the screen would contradict, so `shown` says what is on the
   * page once the step is done, and the scene fails when its last picture doesn't show that.
   */
  answers?: SceneAnswer[];
  /** What the last picture of a scene with `answers` shows: in the view, and not see-through. */
  shown?: string;
  actions: HelpVideoAction[];
}

export interface HelpVideoPlan {
  /** The article slug. */
  article: string;
  /**
   * R-113: the id of one `##` section of the article (one audience's steps). The plan then has one scene per step of
   * that section only, `step` counts from the section's first step, and the captions and chapters are that section's
   * step words. The article's front matter names the same section once the video is ready. Left out: every step.
   */
  section?: string;
  /**
   * Paths on the app the app requests by itself (an event beacon, a dev tool), which the fence aborts and which draw
   * nothing. A click whose window aborts any other non-GET fails its scene. They stay aborted either way.
   */
  quiet?: string[];
  /** Prompt 479: selectors of the shot list's own `hide` that this video shows after all (the setup guide, in the video about it). */
  unhide?: string[];
  scenes: HelpVideoScene[];
}

export interface HelpVideoList {
  app: string;
  videos: HelpVideoPlan[];
}

export type Checked<T> = { ok: true; value: T } | { ok: false; errors: string[] };

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const nonEmpty = (v: unknown): v is string => typeof v === "string" && v.trim() !== "";
/** A title frameSelector can hold as it is. */
const iframeTitle = (t: unknown): boolean => nonEmpty(t) && !/["\\]/.test(t);
const typeOk = (t: unknown): boolean => typeof t === "string" && t.length > 0 && t.length <= TYPE_MAX && !/[\u0000-\u001f]/.test(t);
const frameTargetOk = (t: unknown): boolean =>
  isObj(t) && ((Object.keys(t).join() === "text" && nonEmpty(t.text)) || (Object.keys(t).sort().join() === "name,role" && nonEmpty(t.role) && nonEmpty(t.name)));

/** How many steps a video of `slug` covers: the article's, or (R-113) one section's; null when it is not an article with steps. */
export type StepCount = (slug: string, section?: string) => number | null | { refused: string };

/** The step counts of a built bundle's articles (how-to and getting-started), for validateVideoList. */
export function stepCounter(articles: { slug: string; type: string; body: HelpBlock[] }[]): StepCount {
  return (slug, section) => {
    const a = articles.find((x) => x.slug === slug);
    if (!a || (a.type !== "how-to" && a.type !== "getting-started")) return null;
    const words = stepWords(a, section);
    if (words === null) return { refused: `"${section ?? ""}" is not a section of ${slug}; the sections that hold steps are ${stepSections(a.body).join(", ") || "none"} (R-113)` };
    if (words.length === 0) return section === undefined ? null : { refused: `"${section}" holds no steps in ${slug}; the sections that hold steps are ${stepSections(a.body).join(", ") || "none"} (R-113)` };
    return words.length;
  };
}

/** R-113: a section id is a `##` heading's id: lowercase words joined by hyphens. */
const SECTION_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Checks a plan against the shot list (personas, extra origin), the other demos' lists and the article's step count. Unknown keys are errors. */
export function validateVideoList(raw: unknown, shots: HelpShotList, stepCount: StepCount, others: OtherDemos = {}): Checked<HelpVideoList> {
  const listName = (sc: Record<string, unknown>): string => listNameOf(typeof sc.demo === "string" ? sc.demo : undefined, shots.app, others.table ?? DEMOS);
  const errors: string[] = [];
  if (!isObj(raw)) return { ok: false, errors: ["the video list must be { app, videos }"] };
  for (const k of Object.keys(raw)) if (!["app", "videos"].includes(k)) errors.push(`unknown key "${k}"`);
  if (raw.app !== shots.app) errors.push(`app must be the shot list's app (${shots.app})`);
  if (!Array.isArray(raw.videos) || raw.videos.length === 0) return { ok: false, errors: [...errors, "videos must be a non-empty list"] };
  raw.videos.forEach((v, i) => {
    const at = `videos[${i}]`;
    if (!isObj(v)) return void errors.push(`${at} must be { article, scenes }`);
    for (const k of Object.keys(v)) if (!["article", "quiet", "unhide", "section", "scenes"].includes(k)) errors.push(`${at}: unknown key "${k}"`);
    if (v.quiet !== undefined && (!Array.isArray(v.quiet) || !v.quiet.every((q) => typeof q === "string" && /^\/[^?#\s]*$/.test(q)))) errors.push(`${at}.quiet must be a list of app paths (no query)`);
    if (v.unhide !== undefined && (!Array.isArray(v.unhide) || v.unhide.length === 0 || !v.unhide.every((h) => typeof h === "string" && shots.hide?.includes(h)))) errors.push(`${at}.unhide must be a non-empty list of selectors, each as the shot list's hide has it`);
    if (v.section !== undefined && (typeof v.section !== "string" || !SECTION_ID.test(v.section))) return void errors.push(`${at}.section must be the id of a ## heading: lowercase words joined by hyphens (got ${JSON.stringify(v.section)})`);
    const section = v.section as string | undefined;
    const counted = typeof v.article === "string" ? stepCount(v.article, section) : null;
    if (counted === null) return void errors.push(`${at}.article: ${JSON.stringify(v.article)} is not an article with steps in this app`);
    if (typeof counted === "object") return void errors.push(`${at}.section: ${counted.refused}`);
    const steps = counted;
    // R-113: the words a refusal uses for what the video covers.
    const covers = section === undefined ? String(v.article) : `section "${section}" of ${String(v.article)}`;
    if (!Array.isArray(v.scenes)) return void errors.push(`${at}.scenes must be a list`);
    let posters = 0;
    const seen: number[] = [];
    v.scenes.forEach((sc, j) => {
      const sat = `${at}.scenes[${j}]`;
      if (!isObj(sc)) return void errors.push(`${sat} must be a scene`);
      for (const k of Object.keys(sc)) if (!["step", "persona", "path", "extraOrigin", "mask", "hide", "maskFrames", "writes", "continues", "demo", "answers", "shown", "actions"].includes(k)) errors.push(`${sat}: unknown key "${k}" (a scene names no request to let out: there is no allowRequest; writes: "local" lets the local app's own writes through)`);
      if (sc.writes !== undefined && sc.writes !== "local") errors.push(`${sat}.writes must be "local" or left out`);
      if (sc.continues !== undefined) {
        const prev: unknown = j > 0 ? (v.scenes as unknown[])[j - 1] : undefined;
        if (sc.continues !== true) errors.push(`${sat}.continues must be true or left out`);
        else if (!isObj(prev)) errors.push(`${sat}.continues: the first scene has no page to continue`);
        else if (listName(prev) !== listName(sc)) errors.push(`${sat}.continues: the previous scene is another demo's, at another address`);
        else if (prev.persona !== sc.persona || prev.extraOrigin !== sc.extraOrigin || prev.writes !== sc.writes) errors.push(`${sat}.continues: a scene that continues keeps the previous scene's persona, extraOrigin and writes`);
      }
      if (typeof sc.step !== "number" || !Number.isInteger(sc.step) || sc.step < 1 || sc.step > steps) errors.push(`${sat}.step must be a step of ${covers} (1 to ${steps})`);
      else seen.push(sc.step);
      const badDemo = sc.demo === undefined ? null : demoError(sc.demo, shots, others);
      if (badDemo) errors.push(`${sat}.demo ${badDemo}`);
      const its = listName(sc) === shots.app ? shots : others.lists?.[listName(sc)];
      if (!badDemo && (typeof sc.persona !== "string" || its?.personas[sc.persona] === undefined)) errors.push(`${sat}.persona must be a persona key of the shot list`);
      if (sc.answers !== undefined) {
        if (!localRunOf(shots)) errors.push(`${sat}.answers is for an app filmed from its own local demo`);
        for (const e of answerErrors(sc.answers)) errors.push(`${sat}.answers${e.startsWith("[") ? "" : " "}${e}`);
      }
      if ((sc.answers !== undefined || sc.shown !== undefined) && (sc.answers === undefined || !nonEmpty(sc.shown))) errors.push(`${sat}: answers and shown go together: shown is a selector of what the page shows once the step is done (R-131)`);
      if (typeof sc.path !== "string" || !sc.path.startsWith("/")) errors.push(`${sat}.path must start with /`);
      if (sc.extraOrigin !== undefined && sc.extraOrigin !== shots.extraOrigins?.[0]) errors.push(`${sat}.extraOrigin must be the shot list's extraOrigins entry`);
      if (!Array.isArray(sc.mask) || !sc.mask.every(nonEmpty)) errors.push(`${sat}.mask must be a list of selectors`);
      if (sc.hide !== undefined && (!Array.isArray(sc.hide) || sc.hide.length === 0 || !sc.hide.every(nonEmpty))) errors.push(`${sat}.hide must be a non-empty list of selectors`);
      if (sc.maskFrames !== undefined && (!Array.isArray(sc.maskFrames) || sc.maskFrames.length === 0 || !sc.maskFrames.every(iframeTitle))) errors.push(`${sat}.maskFrames must be a non-empty list of iframe titles (no quote or backslash)`);
      if (!Array.isArray(sc.actions) || sc.actions.length === 0) return void errors.push(`${sat}.actions must be a non-empty list`);
      sc.actions.forEach((a, k) => {
        const aat = `${sat}.actions[${k}]`;
        if (!isObj(a)) return void errors.push(`${aat} must be an action`);
        const keys = Object.keys(a).filter((x) => x !== "say" && x !== "poster");
        if (a.say !== undefined && a.say !== true) errors.push(`${aat}.say must be true or left out`);
        if (a.poster !== undefined && a.poster !== true) errors.push(`${aat}.poster must be true or left out`);
        if (a.poster === true) posters += 1;
        const shape = keys.sort().join(",");
        const ok =
          (shape === "click" && nonEmpty(a.click)) ||
          (shape === "point" && nonEmpty(a.point)) ||
          (shape === "scrollTo" && nonEmpty(a.scrollTo)) ||
          (shape === "waitFor" && nonEmpty(a.waitFor) && a.say === undefined && a.poster === undefined) ||
          (shape === "hold" && typeof a.hold === "number" && a.hold > 0 && a.hold <= 10) ||
          (shape === "frame,point" && nonEmpty(a.frame) && frameTargetOk(a.point)) ||
          ((shape === "frame,scrollTo" || shape === "align,frame,scrollTo") && nonEmpty(a.frame) && frameTargetOk(a.scrollTo) && (a.align === undefined || a.align === "start" || a.align === "end")) ||
          (shape === "press" && a.press === "Enter") ||
          (shape === "slide,to" && nonEmpty(a.slide) && typeof a.to === "number" && Number.isFinite(a.to)) ||
          (shape === "into,type" && nonEmpty(a.into) && typeOk(a.type)) ||
          (shape === "frame,into,type" && nonEmpty(a.frame) && frameTargetOk(a.into) && typeOk(a.type)) ||
          (shape === "click,frame" && nonEmpty(a.frame) && frameTargetOk(a.click)) ||
          (shape === "into,upload" && nonEmpty(a.into) && typeof a.upload === "string" && UPLOAD_PATH.test(a.upload) && !a.upload.includes("..")) ||
          (shape === "frame,into,upload" && nonEmpty(a.frame) && frameTargetOk(a.into) && typeof a.upload === "string" && UPLOAD_PATH.test(a.upload) && !a.upload.includes(".."));
        if (!ok) errors.push(`${aat} must be one of click, point, scrollTo, waitFor, hold, press (Enter, no other key), slide + to, type + into, upload + into, or frame + point / scrollTo / click / type / upload (got ${JSON.stringify(a)})`);
        else if (WRITE_SHAPES.has(shape) && sc.writes !== "local") errors.push(`${aat}: ${shape.replace(/,/g, " + ")} writes, so its scene needs writes: "local" (R-112)`);
      });
    });
    if (v.scenes.some((sc) => isObj(sc) && sc.demo !== undefined) && !v.scenes.every((sc) => isObj(sc) && sc.demo !== undefined)) errors.push(`${at}: once one scene names its demo, every scene does`);
    if (section !== undefined && v.scenes.length !== steps) errors.push(`${at}: ${v.scenes.length} scenes, but ${covers} has ${steps} steps: one scene per step of the section (R-113)`);
    for (let s = 1; s <= steps; s++) {
      const n = seen.filter((x) => x === s).length;
      if (n !== 1) errors.push(section === undefined ? `${at}: step ${s} has ${n} scenes; every step of the article has exactly one (R-111: the video shows every step and no other)` : `${at}: step ${s} of section "${section}" has ${n} scenes; every step of the section has exactly one (R-113)`);
    }
    if (seen.some((x, k) => k > 0 && x < (seen[k - 1] ?? 0))) errors.push(`${at}: scenes must follow the article's step order`);
    if (posters !== 1) errors.push(`${at}: exactly one action is the poster (has ${posters})`);
  });
  return errors.length > 0 ? { ok: false, errors } : { ok: true, value: raw as unknown as HelpVideoList };
}

/**
 * R-113: the plan's section and the article's front matter must name the same one once the video is ready (while it is
 * coming soon, the front matter names none yet; the assembler prints the section into the block it writes). The reason
 * they differ, or null.
 */
export function sectionMismatch(planSection: string | undefined, video: HelpVideoFrontMatter | null): string | null {
  if (video === null || video === "coming-soon" || video.section === planSection) return null;
  if (planSection === undefined) return `the plan names no section but the article's front matter names "${video.section ?? ""}" (R-113)`;
  return `the plan names section "${planSection}" but the article's front matter names ${video.section === undefined ? "none" : `"${video.section}"`} (R-113)`;
}

// ─── Captions: the article's own step words ──────────────────────────────────────────────────────────────────────

function inlineText(c: HelpInline[]): string {
  return c.map((i) => ("v" in i ? i.v : "c" in i ? inlineText(i.c) : "")).join("");
}

/** Prompt 377: around what the screen says (a `ui` label) while a step's text is put together; never in a caption. */
const UI_OPEN = "\uE000";
const UI_CLOSE = "\uE001";
function markedText(c: HelpInline[]): string {
  return c.map((i) => (i.t === "ui" ? `${UI_OPEN}${i.v}${UI_CLOSE}` : "v" in i ? i.v : "c" in i ? markedText(i.c) : "")).join("");
}
/** The text without those marks, and where each label starts and ends in it. */
function readMarks(marked: string): { text: string; labels: [number, number][] } {
  const labels: [number, number][] = [];
  let text = "";
  let from = 0;
  for (const ch of marked) {
    if (ch === UI_OPEN) from = text.length;
    else if (ch === UI_CLOSE) labels.push([from, text.length]);
    else text += ch;
  }
  return { text, labels };
}

/**
 * The double quotation marks of a step's text: each opening mark with the mark that closes it, and the strays, which
 * open or close nothing (one that never closes, or an inch mark: 5"). A straight mark opens at the start of a word and
 * closes anywhere else.
 */
function quoteMarks(text: string): { pairs: [number, number][]; strays: number[] } {
  const pairs: [number, number][] = [];
  const strays: number[] = [];
  let open: number | null = null;
  for (const m of text.matchAll(/["“”]/g)) {
    const at = m.index;
    const opens = m[0] === "“" || (m[0] === '"' && /^$|[\s([{—–-]/.test(text.charAt(at - 1)) && /\S/.test(text.charAt(at + 1)));
    if (opens) {
      if (open !== null) strays.push(open);
      open = at;
    } else if (open === null) strays.push(at);
    else {
      pairs.push([open, at]);
      open = null;
    }
  }
  if (open !== null) strays.push(open);
  return { pairs, strays: strays.sort((a, b) => a - b) };
}

/**
 * One caption a sentence. What the screen says inside quotation marks stays in one caption, however many sentences it
 * is, and the caption may end at its closing mark (prompt 370: `You see "Copied. Paste it …"` was cut after "Copied.").
 * A stray mark joins nothing: the text is split as if it weren't there (HA-1351). Prompt 377: so does what the screen says
 * in bold (`labels`: `It says **Saved. Checking that it reached your page…**.` was cut after "Saved."). HA-1430: a sentence
 * may start with a web address ("https:// is added for you.").
 */
function sentencesOf(text: string, labels: [number, number][]): string[] {
  const pairs = [...quoteMarks(text).pairs, ...labels];
  const out: string[] = [];
  let from = 0;
  for (const m of text.matchAll(/(?<=[.!?]["”]?)\s+(?=[A-Z0-9"“‘(]|https?:\/\/)/g)) {
    if (pairs.some(([a, b]) => a < m.index && m.index < b)) continue;
    out.push(text.slice(from, m.index));
    from = m.index + m[0].length;
  }
  out.push(text.slice(from));
  // An ellipsis at the end of a label takes no second full stop.
  return out.filter((s) => s !== "").map((s) => s.replace(/…\.$/, "…"));
}

/** Each step's title and its body as one line of text (pictures left out); null when there is no such section. */
function stepTexts(article: { body: HelpBlock[] }, section?: string): { title: string; text: string; labels: [number, number][] }[] | null {
  const body = sectionBody(article.body, section);
  if (body === null) return null;
  const out: { title: string; text: string; labels: [number, number][] }[] = [];
  for (const block of stepBlocks(body)) {
    for (const s of block.items) {
      const marked = s.body
        .map((b) => (b.t === "p" ? markedText(b.c) : b.t === "ul" || b.t === "ol" ? b.items.map(markedText).join(" ") : ""))
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
      out.push({ title: s.title, ...readMarks(marked) });
    }
  }
  return out;
}

/**
 * Each step of the article, or (R-113) of one `##` section of it: its title, and its body as sentences (pictures left
 * out). null when the article has no section with that id.
 */
export function stepWords(article: { body: HelpBlock[] }, section?: string): { title: string; sentences: string[] }[] | null {
  return stepTexts(article, section)?.map((s) => ({ title: s.title, sentences: sentencesOf(s.text, s.labels) })) ?? null;
}

/** HA-1351: every stray quotation mark in the steps' words, by step number (from 1), with the words around it. */
export function strayQuotes(article: { body: HelpBlock[] }, section?: string): { step: number; near: string }[] {
  return (stepTexts(article, section) ?? []).flatMap((s, i) => quoteMarks(s.text).strays.map((at) => ({ step: i + 1, near: s.text.slice(Math.max(0, at - 30), at + 31).trim() })));
}

/** How long a caption stays up: long enough to read at a steady pace, never under 2.2 s. */
export const readingMs = (text: string): number => Math.max(2200, 700 + text.split(/\s+/).filter(Boolean).length * 330);

/** What a caption asks of the reader's hands. "Check", "Wait" and "Look" are left out: they are about what a press did. Only a box is checked by hand. */
const HANDS = "open|click|press|choose|pick|check (?:the|its|each|every|that|this) box(?:es)?|uncheck|select|type|enter|fill in|upload|turn|switch|copy|paste|save|send|add|delete|remove|close|set|use|give|go to|change|drag";
/**
 * The verb opens the caption (after its "3. "), or follows "then", "and", "so you can" (HA-1800) or a comma. "When you press
 * it" and "You can't change it" are not orders.
 */
const TELLS = new RegExp(`(?:^(?:\\d+\\. )?|\\b(?:then|and|so you can) |, )(?:${HANDS})\\b`, "i");
/** HA-1461: whether a caption tells the reader to do something, so it has to be up before that is done. */
export const tellsToAct = (caption: string): boolean => TELLS.test(caption);

// ─── Recording one scene ─────────────────────────────────────────────────────────────────────────────────────────

/** The pointer drawn over the page: the person's mouse, which a capture doesn't show. Never takes a click. */
const POINTER_ID = "help-video-pointer";
const POINTER_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28"><path d="M4 2 L4 22 L9.5 17 L13.5 26 L17 24.5 L13 15.8 L20.5 15.8 Z" fill="#111827" stroke="#ffffff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
const MOVE_FRAMES = 9;
const MOVE_MS = 540;
const SCROLL_FRAMES = 8;
const SCROLL_MS = 640;
const AFTER_CLICK_MS = 700;
/** R-112: one frame per typed character, about nine characters a second: readable, not instant. */
const TYPE_MS = 110;

export interface SceneFrame {
  file: string;
  ms: number;
}
export interface SceneCue {
  startMs: number;
  endMs: number;
  text: string;
}
export interface SceneRecord {
  article: string;
  step: number;
  persona: string;
  frames: SceneFrame[];
  cues: SceneCue[];
  poster: string | null;
  /** Every request the fence aborted during the scene (the app's own event POSTs, other origins). */
  aborted: string[];
  /** R-112: every write let out to the local app (or the local extra origin) during the scene. */
  allowed?: string[];
  /** Prompt 479: every request the page got a made-up answer to, "METHOD /path". */
  answered?: string[];
  recordedAt: string;
}

interface SceneRun {
  page: Page;
  dir: string;
  frames: SceneFrame[];
  cues: SceneCue[];
  pending: string[];
  at: Point;
  poster: string | null;
  t: number;
  capture: () => Promise<string>;
}

/** Writes one captured frame shown for `ms`. */
async function frame(run: SceneRun, ms: number): Promise<string> {
  const file = await run.capture();
  run.frames.push({ file, ms });
  run.t += ms;
  return file;
}

/** Holds the last frame `ms` longer. */
function hold(run: SceneRun, ms: number): void {
  const last = run.frames[run.frames.length - 1];
  if (!last) throw new ShotFailure("a hold before any frame");
  last.ms += ms;
  run.t += ms;
}

function say(run: SceneRun): void {
  const text = run.pending.shift();
  if (text === undefined) return;
  run.cues.push({ startMs: run.t, endMs: run.t, text });
  hold(run, readingMs(text));
}

/** HA-1461: with the pointer on the control and nothing pressed yet, puts up the action's caption if it tells the reader to press. */
async function sayBeforePress(run: SceneRun, a: { say?: true }, always = false): Promise<boolean> {
  if (!a.say || run.pending[0] === undefined || !(always || tellsToAct(run.pending[0]))) return false;
  await frame(run, 300);
  say(run);
  return true;
}

async function centre(run: SceneRun, target: Locator, place?: Place): Promise<Point> {
  const at = await stillCentre(run.page, target, place);
  if ("never" in at) throw new ShotFailure(at.never);
  return at;
}

/** R-142: a page that changed under a frame gets this long to finish before the frame is taken again. */
const AFTER_CHANGE_MS = 200;

async function placePointer(page: Page, at: Point): Promise<void> {
  await page.evaluate(
    ([id, svg, x, y]) => {
      let el = document.getElementById(id);
      if (!el) {
        el = document.createElement("div");
        el.id = id;
        el.setAttribute("aria-hidden", "true");
        el.innerHTML = svg;
        el.style.cssText = "position:fixed;left:0;top:0;width:28px;height:28px;z-index:2147483647;pointer-events:none;margin:-3px 0 0 -5px";
        document.documentElement.append(el);
      }
      el.style.transform = `translate(${x}px, ${y}px)`;
    },
    [POINTER_ID, POINTER_SVG, at.x, at.y] as const,
  );
}

async function moveTo(run: SceneRun, to: Point): Promise<void> {
  const from = run.at;
  for (let i = 1; i <= MOVE_FRAMES; i++) {
    const f = i / MOVE_FRAMES;
    const e = f < 0.5 ? 2 * f * f : 1 - (-2 * f + 2) ** 2 / 2; // ease in and out
    run.at = { x: Math.round(from.x + (to.x - from.x) * e), y: Math.round(from.y + (to.y - from.y) * e) };
    await run.page.mouse.move(run.at.x, run.at.y);
    await frame(run, MOVE_MS / MOVE_FRAMES);
  }
}

/** Prompt 469: how often the pointer goes on after a target that was somewhere else when it arrived. */
const MAX_FOLLOWS = 4;

/** Measures again, and moves the pointer on (never jumps it) for as long as the target turns out to be somewhere else. */
async function follow(run: SceneRun, target: Locator, place?: Place): Promise<void> {
  for (let i = 0; ; i++) {
    const now = await centre(run, target, place);
    if (samePlace(now, run.at)) return;
    if (i === MAX_FOLLOWS) throw new ShotFailure(`the target never held still: it was somewhere else each of the ${MAX_FOLLOWS + 1} times the pointer got to it, last at ${now.x}, ${now.y}`);
    await moveTo(run, now);
  }
}

/** Moves the pointer to the target and stays with it. */
async function goTo(run: SceneRun, target: Locator, place?: Place): Promise<void> {
  await moveTo(run, await centre(run, target, place));
  await follow(run, target, place);
}

/**
 * Every press of the recorder goes through here: the page may have moved while the caption went up, so the pointer follows once
 * more, and then the press is made only when it would meet the target. The page can still change between that look and the press,
 * so the press itself is watched and stopped when something else gets it. `watch` starts just before it, and its answer is returned.
 * A drag is a press too: `place` is where on the target it starts, and `whileDown` what the pointer does before the button comes up.
 */
async function press<T>(run: SceneRun, target: Locator, watch: () => Promise<T>, place?: Place, whileDown?: () => Promise<void>): Promise<T> {
  await follow(run, target, place);
  const it = (await target.elementHandle()) as ElementHandle<Element>;
  const instead = await insteadOf(it, run.at);
  if (instead !== null) throw new ShotFailure(`nothing was pressed: ${instead} lies under the pointer at ${run.at.x}, ${run.at.y}, not the target`);
  const pressing = async (): Promise<void> => {
    const wrong = await pressOnly(run.page, it, whileDown);
    if (wrong !== null) throw new ShotFailure(`${wrong} (at ${run.at.x}, ${run.at.y})`);
  };
  try {
    const [seen] = await Promise.all([watch(), pressing()]);
    return seen;
  } finally {
    await letGo([it]);
  }
}
const nothingToWatch = async (): Promise<void> => {};

/** How often the knob is moved on, a little, when the drag ended beside the value. */
const MAX_NUDGES = 12;
/** Prompt 479: takes the slider's knob, drags it to `to` and lets go, in the film too. */
async function slideTo(run: SceneRun, target: Locator, to: number, say: () => Promise<void>): Promise<void> {
  const knob: Place = (t) => knobAt(t, to);
  await goTo(run, target, knob);
  await say();
  await press(run, target, nothingToWatch, knob, async () => {
    const there = await knobAt(target, to, to);
    if (there) await moveTo(run, there);
    for (let i = 0; i < MAX_NUDGES; i++) {
      const now = await readSlider(target, to);
      if (onValue(now, to)) return;
      const width = (await target.boundingBox())?.width ?? 0;
      const by = Math.max(1, Math.round((Math.abs(to - now.value) / (now.max - now.min)) * width));
      run.at = { x: run.at.x + (to > now.value ? by : -by), y: run.at.y };
      await run.page.mouse.move(run.at.x, run.at.y);
      await frame(run, MOVE_MS / MOVE_FRAMES);
    }
  });
}

function frameLocator(page: Page, title: string, t: HelpFrameTarget): Locator {
  const f = page.frameLocator(frameSelector(title));
  return "text" in t ? f.getByText(t.text, { exact: true }) : f.getByRole(t.role, { name: t.name, exact: true });
}

/**
 * The documents of the iframes titled as the scene names. An iframe with no document fails the capture (a frame is never
 * taken unmasked); a title no iframe has yet is the caller's to judge.
 */
async function framesTitled(page: Page, titles: readonly string[]): Promise<{ title: string; frame: Frame }[]> {
  const out: { title: string; frame: Frame }[] = [];
  for (const title of titles) {
    for (const el of await page.locator(frameSelector(title)).elementHandles()) {
      const doc = await el.contentFrame();
      await el.dispose().catch((err: unknown) => console.error(`[record] releasing the iframe handle "${title}" failed: ${err instanceof Error ? err.message : String(err)}`));
      if (!doc) throw new ShotFailure(`the iframe "${title}" has no document to mask`);
      out.push({ title, frame: doc });
    }
  }
  return out;
}

/**
 * A click may start a navigation: the page's own scripts are then torn down mid-read. Waits for the load, then for the
 * page to settle, reading again (up to 3 times) when the old document goes away under the read.
 */
async function settleAfterNav(page: Page, settle: () => Promise<void>): Promise<void> {
  for (let i = 0; ; i++) {
    await page.waitForTimeout(300);
    await page.waitForLoadState("load");
    try {
      await settle();
      return;
    } catch (err) {
      const gone = /Execution context was destroyed|navigat/i.test(err instanceof Error ? err.message : String(err));
      if (!gone || i >= 2) throw err;
    }
  }
}

export interface RecordOptions {
  root: string;
  list: HelpShotList;
  videos: HelpVideoList;
  article: string;
  /** The built bundle of the app (scripts/build.ts), for the article's step words. */
  bundle: HelpBundle;
  /** Record only this step (a persona whose steps need two server starts, e.g. one --https). */
  step?: number;
  /** Where scene frames go: <work>/<article>/scene-<step>/. */
  work: string;
  dbBranch?: string;
  branchExpires?: string;
  https?: boolean;
  /** A list that names a local run: the folder the demo writes its sign-in files to. */
  sessions?: string;
  fetch?: typeof fetch;
  launch?: () => Promise<Browser>;
  log?: (line: string) => void;
  now?: () => Date;
  settleTimeoutMs?: number;
  /** Prompt 479: the other demos the plan names: their lists, and the folder each writes to. */
  demos?: OtherDemos;
}

export interface RecordRun {
  code: 0 | 1;
  refused: string | null;
  modeLine: string | null;
  recorded: number[];
  skipped: { step: number; reason: string }[];
  failed: { step: number; reason: string }[];
  aborted: string[];
  /** R-112: every write let out to the local app during the run. */
  allowed: string[];
}

/** Records every scene of the article this run's persona (and https) can, into the work folder. */
export async function runRecord(opts: RecordOptions): Promise<RecordRun> {
  const log = opts.log ?? ((l: string) => console.log(l));
  const now = opts.now ?? (() => new Date());
  const run: RecordRun = { code: 1, refused: null, modeLine: null, recorded: [], skipped: [], failed: [], aborted: [], allowed: [] };
  /** Prompt 310: the files this run's `upload` actions picked (by name), whose bytes the fence puts back into an upload's body. */
  const pickedFiles = new Map<string, Buffer>();
  const refuse = (why: string): RecordRun => {
    log(`RECORD REFUSED app=${opts.list.app} reason=${why}`);
    run.refused = why;
    return run;
  };
  const plan = opts.videos.videos.find((v) => v.article === opts.article);
  if (!plan) return refuse(`no video plan for ${opts.article} in shots/${opts.list.app}.videos.ts`);
  const article = opts.bundle.articles.find((a) => a.slug === opts.article);
  if (!article) return refuse(`${opts.article} is not in the built bundle`);
  const words = stepWords(article, plan.section);
  if (words === null) return refuse(`${opts.article} has no section "${plan.section ?? ""}" (R-113)`);
  const badFolder = workFolderError(opts.root, opts.work, opts.article);
  if (badFolder) return refuse(badFolder);
  const table = opts.demos?.table ?? DEMOS;
  const listOf = (sc: HelpVideoScene): string => listNameOf(sc.demo, opts.list.app, table);
  const chosen = plan.scenes.filter((sc) => opts.step === undefined || sc.step === opts.step);
  // A list of its own for each demo this run films from, asked on its own address. Every one of them is asked before a browser opens.
  const stages = new Map<string, { list: HelpShotList; origin: string; admitted: Admitted }>();
  const modes: string[] = [];
  for (const name of new Set(chosen.length > 0 ? chosen.map(listOf) : [opts.list.app])) {
    const own = name === opts.list.app;
    const list = own ? opts.list : opts.demos?.lists?.[name];
    if (!list) return refuse(`there is no shot list for the ${name} demo`);
    const sessions = own ? opts.sessions : opts.demos?.folders?.[name];
    if (!own && sessions === undefined) return refuse(`the ${name} demo: --demo-${name} <folder> must say where it writes its sign-in files`);
    const base = checkBase(list, { https: opts.https === true });
    if (!base.ok) return refuse(base.errors.join("; "));
    const localErrors = localRunErrors(list as unknown as Record<string, unknown>);
    if (localErrors.length > 0) return refuse(localErrors.join("; "));
    const wanted = chosen.filter((sc) => listOf(sc) === name).map((sc) => sc.persona);
    const admitted = await admitRun(list, base.value, { ...opts, ...(sessions === undefined ? {} : { sessions }) }, wanted, now);
    if (!admitted.ok) return refuse(admitted.errors.map((e) => (own ? e : `the ${name} demo: ${e}`)).join("; "));
    stages.set(name, { list: plan.unhide ? { ...list, hide: (list.hide ?? []).filter((h) => !plan.unhide?.includes(h)) } : list, origin: base.value, admitted: admitted.value });
    modes.push(`${own ? "" : `${name} `}base=${base.value} ${admitted.value.mode}`);
  }
  for (const name of Object.keys(opts.demos?.folders ?? {})) if (!plan.scenes.some((sc) => sc.demo === name)) return refuse(`--demo-${name} is given, and no scene of this video names that demo`);
  for (const name of new Set(chosen.map((sc) => sc.demo))) {
    const d = name === undefined || name === opts.list.app ? undefined : table[name];
    if (name === undefined || d === undefined || "ownList" in d) continue;
    const checked = await checkInside(name, d.insideOnPort, opts.demos?.folders?.[name], opts.fetch ?? fetch);
    if (!checked.ok) return refuse(checked.errors.join("; "));
    modes.push(checked.value);
  }
  run.modeLine = `RECORD app=${opts.list.app} article=${opts.article} ${modes.join(" · ")}`;
  log(run.modeLine);
  for (const q of strayQuotes(article, plan.section)) log(`NOTE ${opts.article} step ${q.step}: a quotation mark that never closes, or an inch mark, in: ${q.near} (its captions are split as if the mark weren't there)`);

  const todo = plan.scenes.filter((sc) => {
    if (opts.step !== undefined && sc.step !== opts.step) {
      run.skipped.push({ step: sc.step, reason: `--step ${opts.step}` });
      return false;
    }
    const { list, admitted } = stages.get(listOf(sc))!;
    const { probe, localRun } = admitted;
    const persona = list.personas[sc.persona];
    if (!localRun && list.signInPath === null && persona !== probe.persona) {
      run.skipped.push({ step: sc.step, reason: `persona ${sc.persona} (${persona ?? "?"}) is not this run's (${probe.persona ?? "none"})` });
      return false;
    }
    if (sc.extraOrigin !== undefined && opts.https !== true) {
      run.skipped.push({ step: sc.step, reason: `it frames ${sc.extraOrigin}, recorded only in an --https run` });
      return false;
    }
    return true;
  });
  for (const s of run.skipped) log(`SKIPPED step ${s.step}: ${s.reason}`);
  if (todo.length === 0) {
    log(`RECORD DONE ${opts.article}: nothing recorded (0 of ${plan.scenes.length})`);
    return run;
  }
  // What an earlier run left of these steps goes first, so nothing old can pass for this run's.
  const failureOf = (n: number): string => join(opts.work, opts.article, `failed-step-${n}`);
  for (const sc of todo) for (const ext of ["png", "txt"]) rmSync(`${failureOf(sc.step)}.${ext}`, { force: true });
  let browser: Browser;
  try {
    browser = await (opts.launch ?? (() => chromium.launch()))();
  } catch (err) {
    log(`RECORD FAILED: Chromium did not start (${err instanceof Error ? err.message : String(err)})`);
    return run;
  }
  /** The page a scene left open for the next scene, which continues it (`continues`). */
  type Carry = { step: number; context: FencedPage; shot: HelpShot; aborted: string[]; allowed: string[]; answers: Answers; at: Point };
  let carry: Carry | null = null;
  const closeCarry = async (): Promise<void> => {
    if (carry === null) return;
    const c = carry;
    carry = null;
    await c.context.context.close().catch((err: unknown) => console.error(`[record] closing the context kept after step ${c.step} failed: ${err instanceof Error ? err.message : String(err)}`));
  };
  try {
    for (const [ti, sc] of todo.entries()) {
      const planIndex = plan.scenes.indexOf(sc);
      const before = planIndex > 0 ? plan.scenes[planIndex - 1] : undefined;
      const nextSc = todo[ti + 1];
      // This scene's page stays open only for the scene right after it in the plan, recorded next in this run.
      const keepOpen = nextSc !== undefined && nextSc.continues === true && plan.scenes.indexOf(nextSc) === planIndex + 1;
      if (sc.continues === true && (carry === null || before === undefined || carry.step !== before.step)) {
        const reason = `it continues step ${before?.step ?? "?"}, which was not recorded just before it in this run (record the steps together, without --step)`;
        await closeCarry();
        run.failed.push({ step: sc.step, reason });
        log(`FAILED step ${sc.step}: ${reason}`);
        continue;
      }
      if (sc.continues !== true) await closeCarry();
      const kept: Carry | null = sc.continues === true ? carry : null;
      carry = null;
      const sceneAborted: string[] = kept ? kept.aborted : [];
      const allowed: string[] = kept ? kept.allowed : [];
      // A continued page's fence still writes into the arrays it was opened with: empty them for this scene.
      sceneAborted.length = 0;
      allowed.length = 0;
      const { list, origin, admitted } = stages.get(listOf(sc))!;
      const answers: Answers = kept ? kept.answers : new Answers(origin, opts.root);
      const ctx: FenceContext = { browser, origin, list, answers, aborted: sceneAborted, allowed, extraGets: [], log, localCopies: LOCAL_COPIES, holdWebSockets: true, session: admitted.sessions.get(list.personas[sc.persona] ?? "") ?? null, ...(sc.writes === "local" ? { localWrites: { except: plan.quiet ?? [] }, pickedFiles } : {}) };
      const fresh: HelpShot = {
        id: `video.${opts.article}.step-${sc.step}`,
        persona: sc.persona,
        path: sc.path,
        steps: [],
        alt: "",
        markers: [],
        mask: sc.mask,
        widths: ["desktop"],
        ...(sc.hide ? { hide: sc.hide } : {}),
        ...(sc.extraOrigin ? { extraOrigin: sc.extraOrigin } : {}),
      };
      // A continued page's fence reads the shot it was opened with (its log names shot.id): make that object this scene's.
      const shot: HelpShot = kept ? Object.assign(kept.shot, fresh) : fresh;
      if (kept && fresh.hide === undefined) delete shot.hide;
      const dir = join(opts.work, opts.article, `scene-${sc.step}`);
      rmSync(dir, { recursive: true, force: true });
      mkdirSync(dir, { recursive: true });
      const failedAt = failureOf(sc.step);
      const size = list.widths.desktop;
      const opened: FencedPage = kept ? kept.context : await openFencedPage(ctx, shot, "desktop", size, 1);
      const { context, page, inFlight, stayOn } = opened;
      let sceneOk = false;
      // R-112: a Copy button writes to the clipboard; the page may, as in a person's browser. Only in a writes scene.
      if (sc.writes === "local" && !kept) {
        for (const o of [origin, ...(sc.extraOrigin ? [sc.extraOrigin] : [])]) {
          await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: o }).catch((err: unknown) => console.error(`[record] clipboard permission for ${o} failed: ${err instanceof Error ? err.message : String(err)}`));
        }
      }
      if (!kept) await context.addInitScript(drawnPage);
      if (!kept) await context.addInitScript(guardPresses, GUARD_ARGS); // in every page and frame it opens, before their own scripts
      const settle = (after: string): Promise<void> => waitForSettled(page, inFlight, opts.settleTimeoutMs ?? SETTLE_TIMEOUT_MS, after, () => shotFrames(page, shot));
      let n = 0;
      const step = words[sc.step - 1];
      /** The maskFrames titles painted in at least one frame of this scene. */
      const painted = new Set<string>();
      /** Why a picture of this scene was not kept, if one wasn't: the scene ends there. */
      let refused: unknown = null;
      /** A demo that was not asked is never filmed: one shown inside this app is there without anybody having named it. */
      const refuseStrange = (): void => {
        const strange = admitted.localRun ? strangeDemo(page.frames().map((f) => f.url()), origin, sc.demo, table) : null;
        if (strange !== null) throw new ShotFailure(`the page is ${strange}'s (/apps/${strange}), and the scene doesn't say demo: "${strange}"`);
      };
      /** HA-1993: whether the last picture taken shows the scene's `shown`: it could be seen just before that picture and just after it. */
      let inPicture = false;
      const showsIt = async (): Promise<boolean> =>
        sc.shown !== undefined &&
        (await canBeSeen(page.locator(sc.shown)).catch((err: unknown) => {
          console.error(`[record] step ${sc.step}: looking for ${sc.shown} failed: ${err instanceof Error ? err.message.split("\n")[0] : String(err)}`);
          return false; // the page went away under the look: the picture is taken again, or the step ends without it
        }));
      /**
       * The one way the recorder takes a picture. Before each: the picture runner's masks and hide list, in the page, the shot's
       * frames and the scene's named iframes. `read` gets those frames while the covers are on.
       */
      const picture = async (read: (frames: readonly Frame[]) => Promise<void> = async () => {}): Promise<Buffer> => {
        let named: { title: string; frame: Frame }[] = [];
        let covered: Frame[] = [];
        const ready = async (again: boolean): Promise<Frame[]> => {
          if (again) await page.waitForTimeout(AFTER_CHANGE_MS);
          refuseStrange();
          named = await framesTitled(page, sc.maskFrames ?? []);
          await placePointer(page, r.at); // before the covers: it adds a node the first time
          covered = [...(await shotFrames(page, shot)), ...named.map((x) => x.frame)];
          return covered;
        };
        const { png } = await captureMasked(list, page, shot, ready, async () => {
          await read(covered);
          const before = await showsIt();
          const taken = await page.screenshot({ type: "png", animations: "disabled", caret: "hide" });
          inPicture = before && (await showsIt());
          refuseStrange(); // HA-1994: the page may have gone there since the look before the picture
          return taken;
        }).catch((err: unknown) => {
          refused = err;
          throw err;
        });
        for (const { title } of named) painted.add(title);
        return png;
      };
      /** Prompt 469: what the page showed when the step failed, as a frame would: covered, or not at all. Beside the scenes. */
      const keepFailure = async (): Promise<void> => {
        try {
          if (refused !== null) throw refused; // the step failed because its picture couldn't be kept: no more are tried
          stayOn("the step failed");
          let words = "";
          const png = await picture(async (frames) => void (words = await maskedWords(page, frames)));
          writeFileSync(`${failedAt}.png`, png);
          writeFileSync(`${failedAt}.txt`, words);
          log(`LOOK step ${sc.step}: ${failedAt}.png and .txt (the page as it was, covered)`);
        } catch (err) {
          log(`LOOK step ${sc.step}: no picture of the page was kept (${err instanceof Error ? err.message.split("\n")[0] : String(err)})`);
        }
      };
      const r: SceneRun = {
        page,
        dir,
        frames: [],
        cues: [],
        pending: step ? [`${sc.step}. ${step.title}`, ...step.sentences] : [],
        // The pointer starts in the right-hand gutter, over nothing: started over the page, it hovered whatever link was
        // there (on the Get started card, another step's) while the next caption named this one.
        at: kept ? kept.at : { x: size.width - 70, y: Math.round(size.height * 0.5) },
        poster: null,
        t: 0,
        capture: async () => {
          const png = await picture();
          const file = `f-${String(++n).padStart(4, "0")}.png`;
          writeFileSync(join(dir, file), png);
          return file;
        },
      };
      try {
        answers.start(sc.answers ?? []);
        if (kept) {
          // `continues`: the page as the previous step left it (typed values unsaved, the pointer where it was).
          await settle(`continuing step ${kept.step}`);
        } else {
          const res = await page.goto(`${origin}${sc.path}`, { waitUntil: "load" }).catch((err: unknown) => {
            throw new ShotFailure(`GET ${sc.path} failed: ${err instanceof Error ? err.message : String(err)}`);
          });
          if (!res || res.status() >= 400) throw new ShotFailure(`GET ${sc.path} answered ${res?.status() ?? "nothing"}`);
          stayOn(`GET ${sc.path}`);
          await settle(`GET ${sc.path}`);
        }
        await page.mouse.move(r.at.x, r.at.y);
        await frame(r, 900);
        for (const [k, a] of sc.actions.entries()) {
          let said = false;
          try {
            if ("waitFor" in a) await page.locator(a.waitFor).waitFor({ state: "visible" });
            else if ("hold" in a) hold(r, a.hold * 1000);
            else if ("type" in a) {
              // R-112: click into the field, clear what is there, then type the made-up words a character at a time.
              const field = "frame" in a ? frameLocator(page, a.frame, a.into) : page.locator(a.into);
              await goTo(r, field);
              said = await sayBeforePress(r, a);
              await press(r, field, nothingToWatch);
              // A date field takes the part that was clicked: start at the month (prompt 377).
              // Read before typing: the page may swap the field for something else once it is filled (HA-1431).
              const isDate = (await field.getAttribute("type")) === "date";
              if (isDate) for (let i = 0; i < 2; i++) await page.keyboard.press("ArrowLeft");
              await frame(r, 250);
              if ((await field.inputValue().catch(() => "")) !== "") {
                await field.selectText();
                await page.keyboard.press("Backspace");
                await frame(r, 250);
              }
              for (const ch of a.type) {
                await page.keyboard.type(ch);
                await frame(r, TYPE_MS);
              }
              const typed = await field.inputValue().catch(() => null);
              if (isDate && typed === null) throw new ShotFailure(`the date field can't be read after typing ${JSON.stringify(a.type)}, so the date it holds isn't known`);
              // A field may format what was typed ("400000" → "400,000"); its digits must still be the typed ones. A date field is
              // typed month, day, year and read back year first ("12222026" → "2026-12-22", prompt 377); no other field is
              // reordered (HA-1432).
              const digits = (x: string): string => x.replace(/\D/g, "");
              const asTyped = (x: string): string => (isDate ? x.replace(/^(\d{4})-(\d{2}-\d{2})$/, "$2-$1") : x);
              if (typed !== null && typed !== a.type && (digits(a.type) === "" || digits(asTyped(typed)) !== digits(a.type))) throw new ShotFailure(`the field reads ${JSON.stringify(typed)} after typing ${JSON.stringify(a.type)}`);
              await settle(`typing into ${"frame" in a ? JSON.stringify(a.into) : a.into}`);
              await frame(r, 300);
            } else if ("upload" in a) {
              // R-112: press the control that opens the file picker, and pick the repo's made-up demo file.
              const file = join(opts.root, a.upload);
              if (!existsSync(file)) throw new ShotFailure(`${a.upload} is not in the repo`);
              const control = "frame" in a ? frameLocator(page, a.frame, a.into) : page.locator(a.into);
              await goTo(r, control);
              said = await sayBeforePress(r, a);
              // A frame that has drawn its button but not yet wired it (Next dev still hydrating) drops the first
              // press; press once more, at the same spot, before calling the step failed.
              const pick = (waitMs: number) => press(r, control, () => page.waitForEvent("filechooser", { timeout: waitMs }));
              let picker;
              try {
                picker = await pick(6_000);
              } catch (err) {
                if (err instanceof ShotFailure) throw err; // nothing was pressed
                log(`RECORD step ${sc.step}: no file picker 6 s after pressing ${JSON.stringify(a.into)} (${err instanceof Error ? err.message.split("\n")[0] : String(err)}); pressing once more`);
                await frame(r, 300);
                picker = await pick(10_000);
              }
              await picker.setFiles(file);
              // Prompt 310: the fence puts these bytes back into the upload's body (the route is shown it empty).
              pickedFiles.set(basename(file), readFileSync(file));
              await settleAfterNav(page, () => settle(`uploading ${a.upload}`));
              stayOn(`uploading ${a.upload}`);
              await frame(r, AFTER_CLICK_MS);
            } else if ("frame" in a && "click" in a) {
              const control = frameLocator(page, a.frame, a.click);
              await goTo(r, control);
              said = await sayBeforePress(r, a);
              await press(r, control, nothingToWatch);
              await settleAfterNav(page, () => settle(`clicking ${JSON.stringify(a.click)} in ${a.frame}`));
              stayOn(`clicking ${JSON.stringify(a.click)} in ${a.frame}`);
              await frame(r, AFTER_CLICK_MS);
            } else if ("slide" in a) {
              await slideTo(r, page.locator(a.slide), a.to, async () => void (said = await sayBeforePress(r, a, true)));
              await settle(`moving ${a.slide}`);
              const now = await readSlider(page.locator(a.slide), a.to);
              if (!onValue(now, a.to)) throw new ShotFailure(`the slider is on ${now.value} after it was dragged to ${a.to}`);
              await frame(r, AFTER_CLICK_MS);
            } else if ("press" in a) {
              said = await sayBeforePress(r, a);
              const elsewhere = await focusElsewhere(page);
              if (elsewhere !== null) throw new ShotFailure(`${a.press} was not pressed: ${elsewhere} has the focus, not a field a person types in`);
              await page.keyboard.press(a.press);
              await settleAfterNav(page, () => settle(`pressing ${a.press}`));
              stayOn(`pressing ${a.press}`);
              await frame(r, AFTER_CLICK_MS);
            } else if ("click" in a || ("point" in a && !("frame" in a))) {
              const sel = "click" in a ? a.click : (a as { point: string }).point;
              await goTo(r, page.locator(sel));
              if ("click" in a) {
                said = await sayBeforePress(r, a);
                const before = sceneAborted.length;
                await press(r, page.locator(sel), nothingToWatch);
                await settleAfterNav(page, () => settle(`clicking ${sel}`));
                stayOn(`clicking ${sel}`);
                // A click that tried to write fails the scene: the fence aborted it, so the next frame could show a save
                // that never happened. Point at a control that saves; never click it. The plan's `quiet` paths (requests
                // the app sends by itself on every page, which draw nothing) are only listed.
                const writes = sceneAborted.slice(before).filter((x) => {
                  const [method, url] = x.split(" ");
                  if (method === "GET" || method === "WEBSOCKET" || !url) return false;
                  try {
                    const u = new URL(url);
                    return u.origin === new URL(origin).origin && !(plan.quiet ?? []).includes(u.pathname);
                  } catch {
                    return true;
                  }
                });
                if (writes.length > 0 && sc.writes !== "local") throw new ShotFailure(`clicking ${sel} tried to write (${writes.join(", ")}), which the fence aborted; point at a control that saves, never click it`);
                await frame(r, AFTER_CLICK_MS);
              } else await frame(r, 300);
            } else if ("frame" in a && "point" in a) {
              await goTo(r, frameLocator(page, a.frame, a.point));
              await frame(r, 300);
            } else if ("scrollTo" in a) {
              const target = "frame" in a ? frameLocator(page, a.frame, a.scrollTo) : page.locator(a.scrollTo);
              const end = "align" in a && a.align === "end";
              // Smooth: the scroll in steps, a frame at each.
              // No named function inside a page function: tsx's keepNames would wrap it in a __name() the page lacks.
              const start = await target.evaluate((el, atEnd) => {
                let box: Element | null = null;
                for (let p = el.parentElement; p; p = p.parentElement) {
                  const st = getComputedStyle(p);
                  if (/(auto|scroll)/.test(st.overflowY) && p.scrollHeight > p.clientHeight) {
                    box = p;
                    break;
                  }
                }
                if (!box) box = document.scrollingElement;
                const from = box ? box.scrollTop : 0;
                el.scrollIntoView({ block: atEnd ? "end" : "start", inline: "nearest" });
                const to = box ? Math.max(0, box.scrollTop + (atEnd ? 24 : -80)) : 0;
                if (box) box.scrollTop = from;
                return { from, to };
              }, end);
              for (let i = 1; i <= SCROLL_FRAMES; i++) {
                const f = i / SCROLL_FRAMES;
                const e = f < 0.5 ? 2 * f * f : 1 - (-2 * f + 2) ** 2 / 2;
                await target.evaluate(
                  (el, y) => {
                    for (let p = el.parentElement; p; p = p.parentElement) {
                      const s2 = getComputedStyle(p);
                      if (/(auto|scroll)/.test(s2.overflowY) && p.scrollHeight > p.clientHeight) {
                        p.scrollTop = y;
                        return;
                      }
                    }
                    if (document.scrollingElement) document.scrollingElement.scrollTop = y;
                  },
                  Math.round(start.from + (start.to - start.from) * e),
                );
                await frame(r, SCROLL_MS / SCROLL_FRAMES);
              }
              if ("frame" in a) await page.locator(frameSelector(a.frame)).evaluate((el) => el.scrollIntoView({ block: "nearest", inline: "nearest" }));
              await settle("scrolling");
              await frame(r, 200);
            }
          } catch (err) {
            throw new ShotFailure(`action ${k + 1} ${JSON.stringify(a)} failed: ${err instanceof Error ? err.message.split("\n")[0] : String(err)}`);
          }
          if ("poster" in a && a.poster) r.poster = r.frames[r.frames.length - 1]?.file ?? null;
          if ("say" in a && a.say && !said) say(r);
        }
        while (r.pending.length > 0) say(r);
        const never = (sc.maskFrames ?? []).filter((title) => !painted.has(title));
        if (never.length > 0) throw new ShotFailure(`no iframe titled ${never.map((t) => `"${t}"`).join(", ")} appeared in any frame of this step, so nothing there was masked`);
        const unmet = answers.wrong();
        if (unmet !== null) throw new ShotFailure(unmet);
        if (sc.shown !== undefined && !inPicture) {
          if (!(await page.locator(sc.shown).filter({ visible: true }).count())) throw new ShotFailure(`the page doesn't show ${sc.shown} at the end of the step, so its made-up answers stood in for something the screen contradicts`);
          throw new ShotFailure(`the last picture of the step doesn't show ${sc.shown}: it came after that picture (waitFor and hold take none), or it is out of the view or see-through. Once it is there, point at it: { point: … }`);
        }
        hold(r, 600);
        // Each cue lasts until the next starts; the last until the scene ends.
        r.cues.forEach((c, i) => (c.endMs = r.cues[i + 1]?.startMs ?? r.t));
        const rec: SceneRecord = { article: opts.article, step: sc.step, persona: sc.persona, frames: r.frames, cues: r.cues, poster: r.poster, aborted: sceneAborted, allowed, ...(answers.given.length > 0 ? { answered: answers.given } : {}), recordedAt: now().toISOString() };
        writeFileSync(join(dir, "scene.json"), `${JSON.stringify(rec, null, 2)}\n`);
        run.recorded.push(sc.step);
        run.aborted.push(...sceneAborted);
        run.allowed.push(...allowed);
        log(`RECORDED step ${sc.step} (${sc.persona})${kept ? ` continuing step ${kept.step}` : ""}: ${r.frames.length} frames, ${(r.t / 1000).toFixed(1)} s, ${r.cues.length} captions, aborted ${sceneAborted.length}${sceneAborted.length ? ` (${sceneAborted.join(", ")})` : ""}, local writes ${allowed.length}${answers.given.length > 0 ? `, made-up answers ${answers.given.length} (${answers.given.join(", ")})` : ""}`);
        sceneOk = true;
      } catch (err) {
        const reason = err instanceof ShotFailure ? err.message : `unexpected: ${err instanceof Error ? err.message : String(err)}`;
        run.failed.push({ step: sc.step, reason });
        rmSync(dir, { recursive: true, force: true });
        log(`FAILED step ${sc.step}: ${reason}`);
        await keepFailure();
      } finally {
        if (sceneOk && keepOpen) carry = { step: sc.step, context: opened, shot, aborted: sceneAborted, allowed, answers, at: r.at };
        else await context.close().catch((err: unknown) => console.error(`[record] closing the context for step ${sc.step} failed: ${err instanceof Error ? err.message : String(err)}`));
      }
    }
  } finally {
    await closeCarry();
    await browser.close().catch((err: unknown) => console.error(`[record] closing Chromium failed: ${err instanceof Error ? err.message : String(err)}`));
  }
  run.code = run.failed.length === 0 && run.recorded.length > 0 ? 0 : 1;
  log(`RECORD DONE ${opts.article}: recorded ${run.recorded.length} of ${plan.scenes.length} scenes (failed ${run.failed.length}, other runs ${run.skipped.length}) · aborted ${run.aborted.length} · local writes ${run.allowed.length}`);
  return run;
}

// ─── Assembling the video ────────────────────────────────────────────────────────────────────────────────────────

export const vttTime = (ms: number): string => {
  const t = Math.round(ms);
  const h = Math.floor(t / 3_600_000);
  const m = Math.floor((t % 3_600_000) / 60_000);
  const s = Math.floor((t % 60_000) / 1000);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(t % 1000).padStart(3, "0")}`;
};
export const vttText = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/-->/g, "→");
const chapterId = (title: string): string =>
  title
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** The x264 settings (R-111: H.264 that Safari, Chrome and Firefox play; fast-start). The recorder adds no sound; scripts/voice-core.ts does. */
export const X264_ARGS = ["-c:v", "libx264", "-preset", "slow", "-tune", "stillimage", "-crf", "24", "-profile:v", "high", "-level:v", "4.0", "-movflags", "+faststart"];
export const ENCODER_ARGS = ["-vf", "fps=30,format=yuv420p", ...X264_ARGS, "-an"];

export interface AssembleResult {
  code: 0 | 1;
  lines: string[];
  durationSeconds: number | null;
  chapters: { id: string; title: string; startSeconds: number }[];
}

/** Stitches every scene of the article (all must be recorded) into videos/<app>/<slug>.{mp4,vtt,webp}. */
export async function assembleVideo(opts: { root: string; app: string; article: string; plan: HelpVideoPlan; titles: string[]; work: string; ffmpeg?: string; launch?: () => Promise<Browser> }): Promise<AssembleResult> {
  const lines: string[] = [];
  const fail = (why: string): AssembleResult => ({ code: 1, lines: [...lines, `ASSEMBLE FAILED ${opts.article}: ${why}`], durationSeconds: null, chapters: [] });
  const badFolder = workFolderError(opts.root, opts.work, opts.article);
  if (badFolder) return fail(badFolder);
  const scenes: { rec: SceneRecord; dir: string }[] = [];
  for (const sc of opts.plan.scenes) {
    const dir = join(opts.work, opts.article, `scene-${sc.step}`);
    const file = join(dir, "scene.json");
    if (!existsSync(file)) return fail(`step ${sc.step} (persona ${sc.persona}${sc.extraOrigin ? ", --https" : ""}) is not recorded yet`);
    scenes.push({ rec: JSON.parse(readFileSync(file, "utf8")) as SceneRecord, dir });
  }
  const list: string[] = [];
  const cues: SceneCue[] = [];
  const chapters: { id: string; title: string; startSeconds: number }[] = [];
  let poster: string | null = null;
  let t = 0;
  for (const { rec, dir } of scenes) {
    // Each step starts on a whole second, so its chapter time is exact: the scene's last frame is held to it.
    const total = rec.frames.reduce((a, f) => a + f.ms, 0);
    const padded = Math.ceil(total / 1000) * 1000;
    const last = rec.frames[rec.frames.length - 1];
    if (!last) return fail(`step ${rec.step} has no frames`);
    last.ms += padded - total;
    chapters.push({ id: chapterId(opts.titles[rec.step - 1] ?? `step-${rec.step}`), title: opts.titles[rec.step - 1] ?? `Step ${rec.step}`, startSeconds: Math.round(t / 1000) });
    for (const f of rec.frames) list.push(`file '${join(dir, f.file).replace(/'/g, "'\\''")}'`, `duration ${(f.ms / 1000).toFixed(3)}`);
    for (const c of rec.cues) cues.push({ startMs: t + c.startMs, endMs: t + (c === rec.cues[rec.cues.length - 1] ? padded : c.endMs), text: c.text });
    if (rec.poster) poster = join(dir, rec.poster);
    t += padded;
  }
  // The concat demuxer drops the last entry's duration, so the last frame is listed once more for one frame, and the
  // output is cut at the planned running time (-t): the MP4 runs exactly as long as the frames say.
  const lastFile = list[list.length - 2];
  if (lastFile) list.push(lastFile, "duration 0.040");
  if (!poster) return fail("no scene marked a poster frame");
  const out = join(opts.root, "videos", opts.app);
  mkdirSync(out, { recursive: true });
  const listFile = join(opts.work, opts.article, "frames.txt");
  writeFileSync(listFile, `${list.join("\n")}\n`);
  const mp4 = join(out, `${opts.article}.mp4`);
  const ff = spawnSync(opts.ffmpeg ?? "ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", listFile, ...ENCODER_ARGS, "-t", (t / 1000).toFixed(3), mp4], { encoding: "utf8", timeout: 600_000 });
  if (ff.error || ff.status !== 0) return fail(`ffmpeg ${ff.error ? ff.error.message : `exited ${ff.status}: ${(ff.stderr ?? "").trim().split("\n").pop() ?? ""}`}`);
  const read = readMp4(new Uint8Array(readFileSync(mp4)));
  if (!read.ok) return fail(`the encoded MP4 ${read.reason}`);
  const planned = Math.round(t / 1000);
  if (read.value.durationSeconds !== planned) return fail(`the MP4 runs ${read.value.durationSeconds} s, the frames ${planned} s`);
  const vtt = ["WEBVTT", "", ...cues.flatMap((c, i) => [String(i + 1), `${vttTime(c.startMs)} --> ${vttTime(c.endMs)}`, vttText(c.text), ""])].join("\n");
  writeFileSync(join(out, `${opts.article}.vtt`), vtt);
  const browser = await (opts.launch ?? (() => chromium.launch()))();
  try {
    const codec = await Codec.open(browser);
    const webp = await codec.encode(readFileSync(poster));
    writeFileSync(join(out, `${opts.article}.webp`), webp.webp);
  } finally {
    await browser.close().catch((err: unknown) => console.error(`[record] closing Chromium failed: ${err instanceof Error ? err.message : String(err)}`));
  }
  lines.push(`ASSEMBLED videos/${opts.app}/${opts.article}.{mp4,vtt,webp}: ${planned} s, ${cues.length} captions, ${chapters.length} chapters, poster ${poster}`);
  lines.push("FRONT MATTER:", "video:", `  src: ${opts.article}.mp4`, `  captions: ${opts.article}.vtt`, `  poster: ${opts.article}.webp`, ...(opts.plan.section ? [`  section: ${opts.plan.section}`] : []), "  chapters:");
  for (const c of chapters) lines.push(`    - { id: ${c.id}, title: ${JSON.stringify(c.title)}, startSeconds: ${c.startSeconds} }`);
  return { code: 0, lines, durationSeconds: planned, chapters };
}

