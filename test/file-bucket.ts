/**
 * An R2Bucket stand-in over test/fake-wrangler.mjs's store (<store>/<bucket>/<key> files), so a test can ask the real
 * Worker handler (worker/index.ts) what it serves after publish-ci ran against the fake wrangler. Implements the two
 * calls the Worker makes: get(key) and list({ prefix, limit, cursor }), in R2's order (keys ascending, UTF-8 bytes).
 * `failGet` / `failList` make those calls throw, as R2 does when it can't answer.
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

export interface FileBucketOptions {
  failGet?: RegExp;
  failList?: boolean;
}

function allKeys(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  const walk = (d: string) => {
    for (const name of readdirSync(d)) {
      const abs = join(d, name);
      if (statSync(abs).isDirectory()) walk(abs);
      else if (!name.endsWith(".meta.json")) out.push(relative(dir, abs).split(sep).join("/"));
    }
  };
  walk(dir);
  return out.sort((a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b)));
}

export class FileBucket {
  constructor(
    private readonly dir: string,
    private readonly opts: FileBucketOptions = {},
  ) {}

  async get(key: string): Promise<{ key: string; httpEtag: string; body: ReadableStream; text(): Promise<string> } | null> {
    if (this.opts.failGet?.test(key)) throw new Error(`R2 get failed (test): ${key}`);
    const file = join(this.dir, key);
    if (!existsSync(file) || statSync(file).isDirectory()) return null;
    const bytes = readFileSync(file);
    return {
      key,
      httpEtag: `"${bytes.length}"`,
      body: new Response(bytes).body as ReadableStream,
      text: async () => bytes.toString("utf8"),
    };
  }

  async list(o: { prefix?: string; limit?: number; cursor?: string } = {}): Promise<{ objects: { key: string }[]; truncated: boolean; cursor?: string; delimitedPrefixes: string[] }> {
    if (this.opts.failList) throw new Error("R2 list failed (test)");
    const keys = allKeys(this.dir).filter((k) => k.startsWith(o.prefix ?? ""));
    const start = o.cursor ? Number(o.cursor) : 0;
    const limit = o.limit ?? 1000;
    const page = keys.slice(start, start + limit);
    const truncated = start + limit < keys.length;
    return { objects: page.map((key) => ({ key })), truncated, ...(truncated ? { cursor: String(start + limit) } : {}), delimitedPrefixes: [] };
  }
}

/** A fetch that answers from the real Worker handler over a FileBucket: what a reader would get after the run. */
export async function workerFetch(store: string, bucket: string, opts: FileBucketOptions = {}, vars: Record<string, string> = {}) {
  const { pathToFileURL } = await import("node:url");
  const { resolve, dirname } = await import("node:path");
  const { fileURLToPath } = await import("node:url");
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const mod = (await import(pathToFileURL(join(root, "worker", "index.ts")).href)) as {
    default: { fetch: (req: Request, env: unknown) => Promise<Response> };
  };
  const env = { HELP_CONTENT: new FileBucket(join(store, bucket), opts), ...vars };
  return (input: string, init?: RequestInit): Promise<Response> => mod.default.fetch(new Request(input, init), env);
}
