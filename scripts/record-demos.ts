/**
 * Prompt 479: the demos of our own that one video may be filmed from, besides the demo of its own list. All run on this Mac, at 127.0.0.1.
 * The names are fixed here: a plan picks one, and can't bring an address.
 */
import { connect } from "node:net";
import { join, relative } from "node:path";
import type { HelpShotList } from "../src/types.js";
import { probeMode, type Checked } from "./shoot-core.js";
import { localRunOf } from "./shoot-local.js";

/**
 * How a demo is shown. By a list of its own, `shots/<app>.<demo>.shots.ts` (the one its pictures are taken from), which has its address, its
 * people and its check. Or inside the list's own app, at /apps/<demo>, signed in as the same person: then this is its own port on this Mac.
 */
export type Demo = { ownList: true } | { insideOnPort: number };
export type DemoTable = Readonly<Record<string, Demo>>;
export const DEMOS: DemoTable = {
  "home-scout": { ownList: true },
  "harvest-home": { insideOnPort: 4392 },
  "the-oven": { insideOnPort: 4394 },
};
/** The other demos of a run: their lists, by name, and the folder each one writes to (`<its clone>/node_modules/.cache/help-demo`). */
export interface OtherDemos {
  lists?: Readonly<Record<string, HelpShotList>>;
  folders?: Readonly<Record<string, string>>;
  /** Tests only. */
  table?: DemoTable;
}

const demoIn = (table: DemoTable, name: string): Demo | undefined => (Object.hasOwn(table, name) ? table[name] : undefined);

/** The name of the list a scene is filmed by: its demo's own, or the video list's app. Two scenes with the same one share one address. */
export function listNameOf(demo: string | undefined, app: string, table: DemoTable): string {
  const d = demo === undefined ? undefined : demoIn(table, demo);
  return demo !== undefined && d !== undefined && "ownList" in d ? demo : app;
}

/** What is wrong with the `demo` a scene names, or null. */
export function demoError(demo: unknown, shots: HelpShotList, others: OtherDemos): string | null {
  const table = others.table ?? DEMOS;
  if (!localRunOf(shots)) return "is for an app filmed from its own local demo";
  if (demo === shots.app) return null;
  const d = typeof demo === "string" ? demoIn(table, demo) : undefined;
  if (typeof demo !== "string" || d === undefined) return `must be one of ${[shots.app, ...Object.keys(table)].join(", ")}`;
  if (!("ownList" in d)) return null;
  const list = others.lists?.[demo];
  if (!list) return `needs shots/${shots.app}.${demo}.shots.ts, which isn't there`;
  if (localRunOf(list)?.servedBy !== demo) return `needs shots/${shots.app}.${demo}.shots.ts to say localRun.servedBy ${JSON.stringify(demo)}`;
  const [a, b] = [shots.widths.desktop, list.widths.desktop];
  return a.width === b.width && a.height === b.height ? null : `is drawn ${b.width} by ${b.height}, and the video ${a.width} by ${a.height}`;
}

/** The demo inside the list's own app that draws one of these addresses, other than the one the scene names; null when there is none. */
export function strangeDemo(urls: readonly string[], origin: string, named: string | undefined, table: DemoTable): string | null {
  for (const [name, d] of Object.entries(table)) {
    if ("ownList" in d || name === named) continue;
    if (urls.some((u) => u === `${origin}/apps/${name}` || ["/", "?", "#"].some((c) => u.startsWith(`${origin}/apps/${name}${c}`)))) return name;
  }
  return null;
}

/** macOS takes a socket's path up to 103 letters; longer ones are cut off without a word. */
const SOCKET_MAX = 103;
const ASK_LIMIT_MS = 20_000;

/** One word to the run a demo's `demo.sh start` left, and its answer. It never starts or stops anything. */
function askReady(folder: string): Promise<string> {
  const whole = join(folder, "run.sock");
  const path = [whole, relative(process.cwd(), whole)].sort((a, b) => a.length - b.length)[0]!;
  if (Buffer.byteLength(path) > SOCKET_MAX) return Promise.reject(new Error("its folder's path is too long for this Mac; run the recorder from nearer to it"));
  return new Promise((resolve, reject) => {
    let said = "";
    const socket = connect(path);
    socket.setTimeout(ASK_LIMIT_MS, () => socket.destroy(new Error(`no answer in ${ASK_LIMIT_MS / 1000} s`)));
    socket.once("connect", () => socket.write("ready\n"));
    socket.on("data", (c) => (said += String(c)));
    socket.once("error", reject);
    socket.once("close", () => resolve(said.trim()));
  });
}

/**
 * The check of a demo that is shown inside the list's own app. It has no page that says which database it is on. But the run that its demo.sh
 * started has a socket in its own folder, and answers "ready" there only while its own server holds the demo's port; and it starts that server on
 * the demo's database and nothing else. What answers on the port must also say that it is this app.
 */
export async function checkInside(name: string, port: number, folder: string | undefined, fetchFn: typeof fetch): Promise<Checked<string>> {
  const no = (why: string): Checked<string> => ({ ok: false, errors: [`the ${name} demo: ${why}`] });
  if (folder === undefined) return no(`--demo-${name} <folder> must say where it writes to (<its clone>/node_modules/.cache/help-demo)`);
  let said: string;
  try {
    said = await askReady(folder);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    return no(code === "ENOENT" || code === "ECONNREFUSED" ? `no run was started from that clone; start it with its demo.sh` : `its run can't be asked (${err instanceof Error ? err.message : String(err)})`);
  }
  if (said !== "ready") return no("its run is not up yet");
  const answer = await probeMode(`http://127.0.0.1:${port}`, "/api/health", fetchFn, undefined, (url, status, body) =>
    status === 200 && (body as { app?: unknown } | null)?.app === name ? { ok: true, branch: name, persona: null } : { ok: false, reason: `GET ${url} answered ${status} and doesn't say it is ${name}` },
  );
  return answer.ok ? { ok: true, value: `${name} on 127.0.0.1:${port}` } : no(answer.reason);
}
