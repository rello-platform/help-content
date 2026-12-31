// Types for scripts/publish-ci.mjs (plain ESM: Workers Builds runs it with node, no tsx step).
export declare const MISSING_KEY: string;
export interface PublishCommand {
  cmd: string;
  args: string[];
}
export interface PublishOptions {
  /** The content repo (where wrangler.jsonc, images/ and the git checkout are). */
  root: string;
  /** Default: <root>/node_modules/.bin/wrangler. */
  wrangler?: PublishCommand;
  /** Default: npm run build --; publish-ci appends --all --out <temp>. */
  build?: PublishCommand;
  env?: Record<string, string>;
  /** Default: console.log. Every PUBLISHED / POINTER / FAILED / HISTORY line goes here. */
  log?: (line: string) => void;
  /** "inherit" (default) streams the build's output; "pipe" captures it into log on failure. */
  stdio?: "inherit" | "pipe";
  /** Default: global fetch. Reads <base>/<app>/current.json after the deploy (step 4). */
  fetch?: (url: string, init?: RequestInit) => Promise<Response>;
  /** Default: setTimeout. Step 4 calls it once with READ_WAIT_MS before reading current.json (HA-102, R-35). */
  wait?: (ms: number) => Promise<void>;
}
/** How long step 4 waits once before its read: the Worker's pointer cache + 1 s (11 s). */
export declare const READ_WAIT_MS: number;
/** R-204: how many pictures and films of one app are asked for or written at the same time. */
export declare const FILES_AT_A_TIME: number;
/** Runs the steps; resolves to the process exit code (0 or 1). */
export declare function publishCi(opts: PublishOptions): Promise<number>;
