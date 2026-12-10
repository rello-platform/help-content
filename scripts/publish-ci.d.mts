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
}
/** Runs the steps; resolves to the process exit code (0 or 1). */
export declare function publishCi(opts: PublishOptions): Promise<number>;
