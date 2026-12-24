/** What the recorder's browser tests share (record-pointer.test.ts, record-local.test.ts): one step to film, and a run of it. */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium, type Browser, type Page } from "playwright";
import { runRecord, type HelpVideoAction, type HelpVideoScene, type RecordOptions, type RecordRun } from "../scripts/record-core.js";
import type { HelpBundle, HelpShotList } from "../src/types.js";
import { FIXTURE_PERSONA } from "./fixture-app/server.js";

export const SLUG = "press-it";

/** The guide: `steps` steps called "Step", each saying `words`. */
export const bundleOf = (steps = 1, words = "It is there."): HelpBundle =>
  ({ articles: [{ slug: SLUG, type: "how-to", body: [{ t: "steps", items: Array.from({ length: steps }, () => ({ title: "Step", body: [{ t: "p", c: [{ t: "text", v: words }] }] })) }] }] }) as unknown as HelpBundle;

export const shotList = (port: number, over: Record<string, unknown> = {}): HelpShotList =>
  ({ app: "fixture", baseUrl: "http://127.0.0.1", port, modeProbePath: "/api/dev/help-shoot-mode", signInPath: null, widths: { desktop: { width: 480, height: 300 }, phone: { width: 390, height: 300 } }, personas: { officer: FIXTURE_PERSONA }, shots: [], ...over }) as unknown as HelpShotList;

export const sceneOf = (path: string, actions: HelpVideoAction[], over: Partial<HelpVideoScene> = {}): HelpVideoScene => ({ step: 1, persona: "officer", path, mask: [], writes: "local", actions, ...over });

export interface Filmed extends RecordRun {
  lines: string[];
  /** Why the first step failed, or "". */
  why: string;
}
export async function film(work: string, list: HelpShotList, scenes: HelpVideoScene[], over: Partial<RecordOptions> = {}): Promise<Filmed> {
  const lines: string[] = [];
  const run = await runRecord({ root: join(work, "repo"), list, videos: { app: "fixture", videos: [{ article: SLUG, scenes }] }, article: SLUG, bundle: bundleOf(scenes.length), work, log: (l) => void lines.push(l), settleTimeoutMs: 6_000, ...over });
  return { ...run, lines, why: run.failed[0]?.reason ?? "" };
}

/** A browser whose pages do `before` as a picture is about to be taken and `after` as soon as it has been: what no look round the picture sees by itself. */
export const underPicture = (before: (page: Page) => Promise<unknown>, after: (page: Page) => Promise<unknown>) => async (): Promise<Browser> => {
  const browser = await chromium.launch();
  const open = browser.newContext.bind(browser);
  browser.newContext = async (o) => {
    const context = await open(o);
    context.on("page", (page) => {
      const take = page.screenshot.bind(page);
      page.screenshot = async (how) => {
        await before(page);
        const png = await take(how);
        await after(page);
        return png;
      };
    });
    return context;
  };
  return browser;
};

export interface SceneFile {
  frames: { file: string; ms: number }[];
  cues: { startMs: number; text: string }[];
}
export const sceneFile = (work: string, step = 1): SceneFile => JSON.parse(readFileSync(join(work, SLUG, `scene-${step}`, "scene.json"), "utf8")) as SceneFile;
export const sha = (file: string): string => createHash("sha256").update(readFileSync(file)).digest("hex");
