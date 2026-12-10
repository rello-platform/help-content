/**
 * `npm run preview -- --app <app> [--port 4400] [--host 127.0.0.1]` (platform spec §4.2 "Preview before publish").
 *
 * Builds the app's bundle and serves every article as the app will show it, on this machine only (the server is
 * scripts/preview-core.ts). Read it before opening a content PR, and paste the BUILD line it prints into the PR body.
 * Restart it to pick up edits. Ctrl-C stops it.
 *
 * Exit 1: the app doesn't build, or the server couldn't start. 2: bad arguments.
 */
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { DEFAULT_PORT, startPreview } from "./preview-core.js";

const USAGE = `usage: npm run preview -- --app <app> [--port ${DEFAULT_PORT}] [--host 127.0.0.1]`;

type Args = { ok: true; app: string; port: number; host: string } | { ok: false; errors: string[] };

export function parsePreviewArgs(argv: string[]): Args {
  const errors: string[] = [];
  let app: string | undefined;
  let port = DEFAULT_PORT;
  let host = "127.0.0.1";
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    const value = argv[i + 1];
    if (flag !== "--app" && flag !== "--port" && flag !== "--host") {
      errors.push(`unknown argument "${flag ?? ""}"`);
      continue;
    }
    if (value === undefined || value.startsWith("--")) {
      errors.push(`${flag} needs a value`);
      continue;
    }
    i++;
    if (flag === "--app") app = value;
    else if (flag === "--host") host = value;
    else if (/^\d{1,5}$/.test(value) && Number(value) <= 65535) port = Number(value);
    else errors.push(`--port ${value} is not a port number`);
  }
  if (!app) errors.push("--app is required");
  return errors.length > 0 || !app ? { ok: false, errors } : { ok: true, app, port, host };
}

async function main(argv: string[]): Promise<number> {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const args = parsePreviewArgs(argv);
  if (!args.ok) {
    for (const e of args.errors) console.error(`preview: ${e}`);
    console.error(USAGE);
    return 2;
  }
  let preview;
  try {
    preview = await startPreview({ root, app: args.app, host: args.host, port: args.port });
  } catch (err) {
    const code = (err as { code?: unknown }).code;
    if (code === "EADDRINUSE") console.error(`preview: port ${args.port} is in use; pass --port <another>`);
    else console.error(err instanceof Error ? err.message : String(err));
    return 1;
  }
  const p = preview;
  await new Promise<void>((done) => {
    const stop = () => {
      p.close().then(done, (err: unknown) => {
        console.error("preview: closing the server failed", err);
        done();
      });
    };
    process.once("SIGINT", stop);
    process.once("SIGTERM", stop);
  });
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).then(
    (code) => process.exit(code),
    (err: unknown) => {
      console.error(`preview: ${err instanceof Error ? (err.stack ?? err.message) : String(err)}`);
      process.exit(1);
    },
  );
}
