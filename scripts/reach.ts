/**
 * `npm run reach -- --app <app> --app-repo <path> [--bundle <bundle.json>] [--base <help Worker URL>]`
 * (platform spec §4.7, P-10). See scripts/reach-core.ts for what it measures.
 *
 * Without --bundle it reads the bundle readers get from the help Worker: --base, else HELP_CONTENT_BASE_URL, else
 * DEFAULT_BASE (the custom domain, R-17). Exactly
 * 2 GETs (current.json, then its bundle), one pass, no retry. Exit 0 with a REACH line; exit 1 when the answer is
 * UNKNOWN (bundle or app repo unreadable); exit 2 on bad arguments.
 */
import { resolve } from "node:path";
import { DEFAULT_BASE, runReach } from "./reach-core.js";

function usage(why: string): never {
  console.error(`reach: ${why}\nusage: npm run reach -- --app <app> --app-repo <path> [--bundle <bundle.json>] [--base <url>]`);
  process.exit(2);
}

const args = process.argv.slice(2);
const opts: Record<string, string> = {};
for (let i = 0; i < args.length; i++) {
  const a = args[i] ?? "";
  if (!["--app", "--app-repo", "--bundle", "--base"].includes(a)) usage(`unknown argument ${a}`);
  const v = args[i + 1];
  if (v === undefined || v.startsWith("--")) usage(`${a} needs a value`);
  opts[a] = v;
  i++;
}
const app = opts["--app"];
const appRepo = opts["--app-repo"];
if (!app) usage("--app is required");
if (!appRepo) usage("--app-repo is required");

const code = await runReach({
  app,
  appRepo: resolve(appRepo),
  ...(opts["--bundle"] !== undefined ? { bundlePath: resolve(opts["--bundle"]) } : {}),
  base: opts["--base"] ?? (process.env.HELP_CONTENT_BASE_URL || DEFAULT_BASE),
});
process.exit(code);
