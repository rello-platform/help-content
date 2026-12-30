/**
 * R-191: `npm run voice -- --app <app> --work <dir> --max-characters <n> [--max-requests <n>] [--env-file <file>] <slug> [<slug> …]`
 *
 * Puts the voice on the videos named, from their scripts in `voice/<app>/` (the tool is scripts/voice-core.ts), and writes
 * videos/<app>/<slug>.mp4 and .vtt and the article's chapter seconds. It asks ElevenLabs once for each script it has no
 * kept answer for, one after another, never for more letters than --max-characters and never more often than --max-requests (40
 * when not given). The answers are kept in the work
 * folder, which lies outside the repository. The key is ELEVENLABS_API_KEY, from the environment or from --env-file. It is
 * never an argument and never printed. Needs ffmpeg with libx264 (macOS: brew install ffmpeg).
 *
 * Exit 0: all written. 1: stopped; the last line says whether a file was written. 2: bad arguments.
 */
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { keyFrom, runVoice } from "./voice-core.js";

const USAGE = "usage: npm run voice -- --app <app> --work <dir> --max-characters <n> [--max-requests <n>] [--env-file <file>] <slug> [<slug> …]";

async function main(argv: string[]): Promise<number> {
  const bad = (why: string): number => {
    console.error(`voice: ${why}\n${USAGE}`);
    return 2;
  };
  let given;
  try {
    given = parseArgs({ args: argv, allowPositionals: true, options: { app: { type: "string" }, work: { type: "string" }, "max-characters": { type: "string" }, "max-requests": { type: "string" }, "env-file": { type: "string" } } });
  } catch (err) {
    return bad(err instanceof Error ? err.message : String(err));
  }
  const { app, work, "max-characters": max, "max-requests": requests, "env-file": envFile } = given.values;
  if (!app || !work || !max) return bad("--app, --work and --max-characters are required");
  if (!/^\d+$/.test(max)) return bad("--max-characters must be a whole number");
  if (requests !== undefined && !/^\d+$/.test(requests)) return bad("--max-requests must be a whole number");
  if (![app, ...given.positionals].every((s) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s))) return bad("the app and each slug are lowercase words with hyphens");
  if (new Set(given.positionals).size !== given.positionals.length) return bad("a slug is given twice");
  if (given.positionals.length === 0) return bad("name at least one slug");
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  return (await runVoice({ root, app, slugs: given.positionals, work: resolve(work), maxCharacters: Number(max), ...(requests === undefined ? {} : { maxRequests: Number(requests) }), key: () => keyFrom(process.env, envFile) })).code;
}

process.exitCode = await main(process.argv.slice(2));
