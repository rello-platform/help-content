/**
 * Prompt 479: the made-up answers one scene of a video gives to its page, for what can't happen on this Mac (a text that would be sent, a
 * photo put into storage). The page gets them inside the browser; the app is not asked. The pictures have their own, one POST a shot
 * (shoot-local.ts). Every answer is matched exactly, by method and path on the app's own address, and is used as often as the scene says:
 * not once less, and not once more. An answer never stands in for a page the browser goes to, nor for anything outside /api/.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const METHODS = ["GET", "POST", "PUT", "PATCH"] as const;
export interface SceneAnswer {
  method: (typeof METHODS)[number];
  /** A plain path, /api/… or /apps/<app>/api/…, with no query. */
  path: string;
  times: number;
  /** What the page is told, as JSON, with status 200. */
  body?: Record<string, unknown>;
  /** In place of `body`, for a GET: a picture from this repo's shots/ folder. */
  file?: string;
}

const PATH = /^(?:\/apps\/[a-z0-9]+(?:-[a-z0-9]+)*)?\/api(?:\/[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*)+$/;
const PICTURE = /^shots\/[a-z0-9][a-z0-9\-/]*\.(?:png|jpe?g)$/;
const TIMES_MAX = 20;
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** What is wrong with a scene's `answers`, each as a sentence that follows its name. */
export function answerErrors(raw: unknown): string[] {
  if (!Array.isArray(raw) || raw.length === 0) return ["must be a non-empty list"];
  return raw.flatMap((a: unknown, i) => {
    const said = `[${i}] must be { method: ${METHODS.join(", ")}, path: a plain /api/… or /apps/<app>/api/… path, times: 1 to ${TIMES_MAX}, and body: { … } or, for a GET, file: a picture in shots/ }`;
    if (!isObj(a) || !METHODS.some((m) => m === a.method) || typeof a.path !== "string" || !PATH.test(a.path)) return [said];
    if (typeof a.times !== "number" || !Number.isInteger(a.times) || a.times < 1 || a.times > TIMES_MAX) return [said];
    const keys = Object.keys(a).sort().join(",");
    if (keys === "body,method,path,times" && isObj(a.body)) return [];
    if (keys === "file,method,path,times" && a.method === "GET" && typeof a.file === "string" && PICTURE.test(a.file)) return [];
    return [said];
  });
}

export interface Told {
  contentType: string;
  body: string | Buffer;
}

/** The answers of the scene being filmed. The page's fence asks it about every request (openFencedPage); a continued page keeps the same one. */
export class Answers {
  /** Every request answered in this scene, "METHOD /path". */
  given: string[] = [];
  private named: { key: string; url: string; times: number; left: number; told: Told }[] = [];
  private over: string[] = [];

  constructor(
    private readonly origin: string,
    private readonly root: string,
  ) {}

  /** Starts a scene: what the one before it named is gone. */
  start(answers: readonly SceneAnswer[]): void {
    this.given = [];
    this.over = [];
    this.named = answers.map((a) => ({ key: `${a.method} ${a.path}`, url: `${this.origin}${a.path}`, times: a.times, left: a.times, told: this.told(a) }));
  }

  /** What the page is told; "spent" when the scene names this request and has used its answers up; null when it doesn't name it. */
  take(method: string, url: string): Told | "spent" | null {
    const its = this.named.filter((x) => x.key.startsWith(`${method} `) && x.url === url);
    if (its.length === 0) return null;
    const next = its.find((x) => x.left > 0);
    if (!next) {
      this.over.push(its[0]!.key);
      return "spent";
    }
    next.left -= 1;
    this.given.push(next.key);
    return next.told;
  }

  /** Why the scene fails at its end, or null. */
  wrong(): string | null {
    const why = [
      ...this.named.filter((x) => x.left === x.times).map((x) => `the page never asked for the made-up answer to ${x.key}`),
      ...this.named.filter((x) => x.left > 0 && x.left < x.times).map((x) => `the page asked for the made-up answer to ${x.key} ${x.times - x.left} of ${x.times} times`),
      ...[...new Set(this.over)].map((key) => `the page asked for ${key} more often than the scene answers it`),
    ];
    return why.length > 0 ? why.join("; ") : null;
  }

  private told(a: SceneAnswer): Told {
    if (a.file === undefined) return { contentType: "application/json", body: JSON.stringify(a.body) };
    const file = join(this.root, a.file);
    if (!existsSync(file)) throw new Error(`${a.file} is not in the repo`);
    return { contentType: a.file.endsWith(".png") ? "image/png" : "image/jpeg", body: readFileSync(file) };
  }
}
