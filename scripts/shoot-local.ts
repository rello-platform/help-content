/**
 * The LOCAL kind of shoot (help-pages prompt 345), for an app that has no dev-only probe or sign-in route of its own and
 * must not get one (Rello: nothing for pictures goes into its src/). A list that names `localRun` is shot from a local
 * demo run: a made-up database on this Mac, started and fenced by the app repo's own scripts (Rello: scripts/help-demo).
 *
 *   - The demo's own process answers the mode probe, at 127.0.0.1:<answerPort>. The host is fixed here, not in the list.
 *   - The answer must name the database `<app>_help_demo`, development mode and the app's port. The name comes from the
 *     app's slug, so neither a list nor an answer can bring another one.
 *   - A persona signs in from the session file the demo writes (`--sessions <folder>`), good for localhost only.
 *   - Everything else is the runner's: this Mac only, one origin, GET only. A local list may not widen any of it (no extra
 *     origin, no allowPost, no allowRequest).
 *   - The video recorder (scripts/record-core.ts, prompt 469) films from the same run under the same rules, but for one thing: a
 *     scene with `writes: "local"` does its step, so its own writes reach the demo's app, and nothing else (R-112).
 *   - A screen drawn only from the answer to a POST gets a made-up one (`answer`), given inside the browser during that
 *     shot: the app is not asked, so nothing is written there either.
 *   - A marker may name its target by role and name (`role=button[name="Add window"]`) where the app ships no mark, and
 *     every marker target must be on the phone picture too, not only on the desktop one, unless its shot says
 *     `phoneMarks: false` (next).
 *   - A screen a phone lays out differently (a table drawn as cards) may say `phoneMarks: false`: the markers are the
 *     desktop picture's alone, and the phone picture does not look for them.
 *
 *   - Some of an app's screens are drawn by another app (a homeowner's page is Home Scout's). Those are a list of their own,
 *     `shots/<app>.<other app>.shots.ts`, run with `--from <other app>`: `servedBy` names the app whose demo runs, and the
 *     pictures still go to `images/<app>/` beside the rest (prompt 354).
 *
 * The list's extra keys are typed here and not in src/types.ts: apps import that file, and this is none of their business.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { BrowserContextOptions, Page } from "playwright";
import type { HelpShot, HelpShotList, HelpShotStep, HelpShotWidthName } from "../src/types.js";
import type { Checked, Probe } from "./shoot-core.js";

export interface LocalRun {
  /** The port, on 127.0.0.1, where the demo's own process answers `modeProbePath`. */
  answerPort: number;
  /** The app whose demo draws these screens, when it isn't the list's own app. Its database is the one asked for. */
  servedBy?: string;
}
/** Presses the control that opens the file picker and picks a made-up picture from this repo's shots/ folder. */
export interface UploadStep {
  upload: string;
  file: string;
}
/**
 * Scrolls the page so that this element's top is so many CSS px below the top of the view: clear of a sticky header.
 * `top` may name the phone picture alone: the desktop picture is then left where the page put it. Only that form is
 * allowed in a list that isn't local.
 */
export interface PlaceStep {
  place: string;
  top: { phone: number; desktop?: number };
}
/** The one form a list that isn't local may use: the phone picture alone. */
export type PhonePlaceStep = PlaceStep & { top: { desktop?: never } };
/** The one POST a shot answers by itself, and what the page is told. The app never receives it. */
export interface MadeUpAnswer {
  path: string;
  body: Record<string, unknown>;
}
export type LocalShot = Omit<HelpShot, "steps"> & { steps: (HelpShotStep | UploadStep | PlaceStep)[]; answer?: MadeUpAnswer; phoneMarks?: false };
/** A list that isn't local and places something in its phone picture. */
export type PlacedShotList = Omit<HelpShotList, "shots"> & { shots: (Omit<HelpShot, "steps"> & { steps: (HelpShotStep | PhonePlaceStep)[] })[] };
/** What `shots/<app>.shots.ts` satisfies when the app is shot from a local run. */
export type LocalShotList = Omit<HelpShotList, "shots"> & { localRun: LocalRun; shots: LocalShot[] };
export type SessionState = Exclude<NonNullable<BrowserContextOptions["storageState"]>, string>;

/** The persona value of a picture nobody is signed in for (the sign-in pages). */
export const SIGNED_OUT = "signed-out";
/** The demo's own role names ("A", "A-new"), or any other plain word: never something that could be a path. */
export const LOCAL_PERSONA = /^[A-Za-z0-9]+(?:-[a-z0-9]+)*$/;
const APP_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** `/apps/<app>/` first when the screen is another app's, shown by this one at that address (its own calls carry it). */
const ANSWER_PATH = /^(?:\/apps\/[a-z0-9]+(?:-[a-z0-9]+)*)?\/api\/[A-Za-z0-9_\-/]*[A-Za-z0-9_\-]$/;
const ROLE_TARGET = /^role=[a-z]+\[name="[^"]+"\]$/;
const TARGET_ATTR = "data-help-shot-target";
const UPLOAD_FILE = /^shots\/[a-z0-9][a-z0-9\-/]*\.(?:png|jpe?g)$/;
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

export const localDatabase = (app: string): string => `${app.replace(/-/g, "_")}_help_demo`;
/** The app whose demo a local list is shot from. */
export const servedBy = (list: { app: string; localRun?: LocalRun }): string => list.localRun?.servedBy ?? list.app;
export const localRunOf = (list: unknown): LocalRun | null => (isObj(list) && list.localRun !== undefined ? (list.localRun as LocalRun) : null);
export const localProbeUrl = (list: { modeProbePath: string; localRun: LocalRun }): string => `http://127.0.0.1:${list.localRun.answerPort}${list.modeProbePath}`;

/** What a list that names a local run may not say. */
export function localRunErrors(list: Record<string, unknown>): string[] {
  const run = list.localRun;
  if (run === undefined) return [];
  if (!isObj(run)) return ["localRun: must be { answerPort, servedBy? }, or left out"];
  const errors = Object.keys(run)
    .filter((k) => k !== "answerPort" && k !== "servedBy")
    .map((k) => `localRun: unknown key ${JSON.stringify(k)}`);
  const p = run.answerPort;
  if (typeof p !== "number" || !Number.isInteger(p) || p < 1 || p > 65_535 || p === list.port) errors.push("localRun.answerPort: must be a port of its own, not the app's");
  if (run.servedBy !== undefined && (typeof run.servedBy !== "string" || !APP_SLUG.test(run.servedBy) || run.servedBy === list.app)) errors.push("localRun.servedBy: must be another app's slug, or left out");
  if (list.baseUrl !== "http://localhost") errors.push("localRun: baseUrl must be exactly http://localhost (the session file is good for that name only)");
  if (list.signInPath !== null) errors.push("localRun: signInPath must be null (a persona signs in from its session file)");
  for (const key of ["extraOrigins", "allowPost"]) if (list[key] !== undefined) errors.push(`localRun: ${key} must be left out (a local run has one origin and lets no write out)`);
  if (Array.isArray(list.shots)) {
    for (const [i, s] of list.shots.entries()) {
      if (!isObj(s)) continue;
      if (s.allowRequest !== undefined) errors.push(`shots[${i}].allowRequest: a local run lets no write out`);
      if (s.phoneMarks !== undefined && s.phoneMarks !== false) errors.push(`shots[${i}].phoneMarks: must be false, or left out`);
      const a = s.answer;
      if (a !== undefined && !(isObj(a) && Object.keys(a).sort().join(",") === "body,path" && typeof a.path === "string" && ANSWER_PATH.test(a.path) && isObj(a.body))) {
        errors.push(`shots[${i}].answer: must be { path: a plain /api/… or /apps/<app>/api/… path, body: { … } }`);
      }
    }
  }
  return errors;
}

/** What the page is told when it sends this request, or null: the shot's own POST, exactly, on the app's own address. */
export function madeUpAnswer(list: unknown, shot: unknown, method: string, url: string, origin: string): Record<string, unknown> | null {
  const a = localRunOf(list) && isObj(shot) ? (shot.answer as MadeUpAnswer | undefined) : undefined;
  return a && method === "POST" && url === `${origin}${a.path}` ? a.body : null;
}

/**
 * The shot with every role-and-name marker target turned into a mark on the one element it names: the runner measures
 * and scrolls by CSS selector. A name that finds none or several is refused here, with the count.
 */
export async function markRoleTargets(page: Page, shot: HelpShot): Promise<HelpShot> {
  const markers = [];
  for (const [i, m] of shot.markers.entries()) {
    if (!ROLE_TARGET.test(m.target)) {
      markers.push(m);
      continue;
    }
    const found = page.locator(m.target);
    const count = await found.count();
    if (count !== 1) throw new Error(`marker ${m.n ?? i + 1} target ${m.target} matches ${count} elements (it must match exactly 1)`);
    await found.evaluate((el, [attr, n]) => el.setAttribute(attr, n), [TARGET_ATTR, String(i)] as const);
    markers.push({ ...m, target: `[${TARGET_ATTR}="${i}"]` });
  }
  return { ...shot, markers };
}

/** The shot as this width measures it: the phone picture of a `phoneMarks: false` shot has no marker to look for. */
export function shotForWidth(list: unknown, shot: HelpShot, width: HelpShotWidthName): HelpShot {
  return localRunOf(list) && width === "phone" && (shot as unknown as LocalShot).phoneMarks === false ? { ...shot, markers: [] } : shot;
}

/** A step that picks a file, or null when it is any other step. */
export const uploadStep = (step: unknown): UploadStep | null => (isObj(step) && "upload" in step ? (step as unknown as UploadStep) : null);
export function uploadStepOk(step: unknown): boolean {
  if (!isObj(step) || Object.keys(step).sort().join(",") !== "file,upload") return false;
  return typeof step.upload === "string" && step.upload.trim() !== "" && typeof step.file === "string" && UPLOAD_FILE.test(step.file);
}

/** A step that places an element in the view, or null when it is any other step. */
export const placeStep = (step: unknown): PlaceStep | null => (isObj(step) && "place" in step ? (step as unknown as PlaceStep) : null);
// Plain data only: an own, listed value under each name, so that what is checked here is what placeInView reads.
const plainData = (v: unknown): v is Record<string, unknown> =>
  isObj(v) &&
  ([Object.prototype, null] as unknown[]).includes(Object.getPrototypeOf(v)) &&
  Reflect.ownKeys(v).every((k) => {
    const d = Object.getOwnPropertyDescriptor(v, k);
    return typeof k === "string" && d !== undefined && d.enumerable === true && "value" in d;
  });
export function placeStepOk(step: unknown): boolean {
  if (!isObj(step) || Object.keys(step).sort().join(",") !== "place,top" || typeof step.place !== "string" || step.place.trim() === "") return false;
  const { top } = step;
  if (!plainData(top)) return false;
  // Key by key: joined into one string, a single key spelled "desktop,phone" reads like the two. `phone` is looked for
  // among the listed keys, so a hidden or an inherited one doesn't count.
  const widths = Object.keys(top);
  return widths.includes("phone") && widths.every((k) => k === "phone" || k === "desktop") && Object.values(top).every((v) => typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 4000);
}

/** Whether a step places something for the phone picture alone: the one form a list that isn't local may use. */
export const phoneOnlyPlace = (step: unknown): boolean => placeStep(step) !== null && isObj((step as PlaceStep).top) && !("desktop" in (step as PlaceStep).top);

/** The demo's answer to the mode probe, checked. `branch` is what the mode line prints as `db=`. */
export function checkLocalProbe(url: string, status: number, body: unknown, run: { app: string; port: number }): Probe {
  const no = (why: string): Probe => ({ ok: false, reason: `the local run's mode probe GET ${url} ${why}` });
  if (status >= 300 && status < 400) return no(`answered ${status} (a redirect); it must answer 200 itself`);
  if (status !== 200) return no(`answered ${status}; it must answer 200`);
  const h = isObj(body) ? body.helpShoot : undefined;
  if (!isObj(h) || h.kind !== "local") return no("did not say it is a local run (expected helpShoot.kind local)");
  if (h.dbBranch !== undefined) return no("names a Neon branch as well; a local run has none");
  const database = localDatabase(run.app);
  if (h.database !== database) return no(`does not name the database ${database}`);
  if (h.nodeEnv !== "development") return no("is not in development mode");
  if (h.appPort !== run.port) return no(`is not for the app on port ${run.port}`);
  return { ok: true, branch: database, persona: null };
}

/** The persona's sign-in, or null for the signed-out one. What is in the file is never part of an error. */
export function readSession(dir: string, persona: string, now: Date): Checked<SessionState | null> {
  if (persona === SIGNED_OUT) return { ok: true, value: null };
  const name = `session-${persona}.json`;
  const no = (why: string): Checked<SessionState | null> => ({ ok: false, errors: [`${name}: ${why}`] });
  if (!LOCAL_PERSONA.test(persona)) return no("not a persona");
  const file = join(dir, name);
  if (!existsSync(file)) return no("there is no sign-in file for this person; the demo writes one (its demo.sh session)");
  let state: unknown;
  try {
    state = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return no("it can't be read as a sign-in file"); // the parser's own message quotes the text, so it is not passed on
  }
  if (!isObj(state) || !Array.isArray(state.cookies) || state.cookies.length === 0) return no("it holds no cookie");
  if (!Array.isArray(state.origins) || state.origins.length > 0) return no("it holds stored pages; only a cookie is expected");
  for (const c of state.cookies as unknown[]) {
    if (!isObj(c) || c.domain !== "localhost") return no("it holds a cookie that is not for localhost");
    if (typeof c.expires !== "number" || c.expires * 1000 <= now.getTime()) return no("the sign-in has run out; ask the demo for a fresh one");
  }
  return { ok: true, value: state as unknown as SessionState };
}

/** Presses the control and picks the file, as a person would. The page only draws it: a write can't leave the browser. */
export async function pickFile(page: Page, step: UploadStep, root: string): Promise<void> {
  const file = join(root, step.file);
  if (!existsSync(file)) throw new Error(`${step.file} is not in the repo`);
  const chooser = page.waitForEvent("filechooser");
  // Awaited together, so a press that fails doesn't leave the wait to reject on its own later.
  const [picker] = await Promise.all([chooser, page.locator(step.upload).click()]);
  await picker.setFiles(file);
}

/** Set for a moment on what lies above a placed element. */
const ABOVE_ATTR = "data-help-shot-above";

/**
 * HA-1384: whether what `selector` matches paints anything at that point. Its paint is turned all black for one picture and
 * all white for another: the two are the same only where it paints nothing, whether it is a background, a border, a shadow or
 * a gradient, and whatever its colour. The style is Playwright's own, there for the picture only.
 */
async function paintsAt(page: Page, selector: string, x: number, y: number): Promise<boolean> {
  const as = (filter: string): Promise<Buffer> =>
    page.screenshot({ clip: { x, y, width: 1, height: 1 }, animations: "disabled", style: `${selector} { filter: ${filter} !important; transition: none !important; }` });
  return !(await as("brightness(0)")).equals(await as("brightness(0) invert(1)"));
}

/** Puts the element where the step says, and fails when the page can't scroll there or something covers its middle. */
export async function placeInView(page: Page, step: PlaceStep, width: HelpShotWidthName): Promise<void> {
  const wanted = step.top[width];
  if (wanted === undefined) return;
  const r = await page.locator(step.place).evaluate(
    (el, [y, attr]) => {
      window.scrollBy({ top: el.getBoundingClientRect().top - y, behavior: "instant" });
      const box = el.getBoundingClientRect();
      const x = box.left + box.width / 2;
      const mid = box.top + box.height / 2;
      const over = document.elementFromPoint(x, mid);
      // HA-1291: that asks what a click would hit. A cover that lets clicks through hides the element all the same, so
      // look again with every element clickable, and mark what lies above this one.
      const all = document.createElement("style");
      all.textContent = "*{pointer-events:auto!important}";
      document.documentElement.append(all);
      const stack = document.elementsFromPoint(x, mid);
      all.remove();
      const above = stack.slice(0, Math.max(0, stack.findIndex((e) => el.contains(e) || e.contains(el))));
      for (const e of above) e.setAttribute(attr, "");
      return { top: Math.round(box.top), seen: over !== null && (el.contains(over) || over.contains(el)), above: above.length, x: Math.floor(x), y: Math.floor(mid) };
    },
    [wanted, ABOVE_ATTR] as const,
  );
  if (r.above > 0) {
    try {
      if (r.seen) r.seen = !(await paintsAt(page, `[${ABOVE_ATTR}]`, r.x, r.y));
    } finally {
      await page.locator(`[${ABOVE_ATTR}]`).evaluateAll((els, attr) => els.forEach((e) => e.removeAttribute(attr)), ABOVE_ATTR);
    }
  }
  if (Math.abs(r.top - wanted) > 1) throw new Error(`${step.place} is ${r.top} px from the top; the page can't scroll it to ${wanted}`);
  if (!r.seen) throw new Error(`${step.place} is covered at ${wanted} px from the top, or out of the view`);
}
