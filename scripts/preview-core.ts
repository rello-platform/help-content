/**
 * The article preview (unit P-8, platform spec §4.2 "Preview before publish"; §6 UNITS P-8).
 *
 * `startPreview` builds one app's bundle the way `npm run build` does (same buildApp, same refusals) and serves it on
 * this machine only:
 *   /                    the Help Center home (rello-ui HelpCenterHome, M1)
 *   /<slug>              each article as a page (HelpArticle variant="page", M2); `?embed=1` without the preview bar
 *   /tab?path=<route>    the bubble's Help tab at 380 px (HelpTab, M3) with `articlesForPath` for that route
 *   /phone/<slug>        the article in a 390 px phone frame
 *   ?plans=a,b           on any page: the reader's plan keys (R-20's plan line); absent = the plan is not known
 * Pages are rendered on the server (each answers with its own heading) and hydrated in the browser with the same
 * components, so search, glossary pop-ups and the tab's open/Back work.
 *
 * Only this machine can read it, by construction:
 *   - It listens only on a loopback name (127.0.0.1, localhost, ::1); any other host is refused before anything
 *     is built.
 *   - A request whose Host header is not a loopback name gets 421 (a page on another site can't reach it through
 *     DNS rebinding).
 *   - Every page carries a Content-Security-Policy that lets it load scripts, styles, images and data only from this
 *     server, so the preview can't call any other host. Images are the bundle's own: stand-ins render as rello-ui's
 *     "Stand-in" box, and real shots are served from images/<app>/ by the content hash in their `src`.
 * It never writes a file in the repo: the compiled page code lives in a temporary folder removed on close.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { build as esbuild, type BuildOptions } from "esbuild";
import { createHelpSearch } from "../src/search.js";
import type { HelpBundle, HelpSearchHit } from "../src/types.js";
import { buildApp, readGit } from "./build.js";
import { todayUtc } from "./load-content.js";
import { PREVIEW_CSS, type PreviewPageData, type PreviewView } from "./preview-page.js";

/** The only names the preview listens on, and the only Host headers it answers. */
export const PREVIEW_HOSTS: ReadonlySet<string> = new Set(["127.0.0.1", "localhost", "::1"]);
export const DEFAULT_PORT = 4400;
const APP_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** Paths the preview owns. An article with one of these slugs couldn't be reached, so the preview refuses to start. */
const RESERVED_SLUGS = new Set(["tab", "phone"]);

export const PREVIEW_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  // rello-ui's help components ship their stylesheet as a <style> element (help-styles.tsx).
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self'",
  "font-src 'self'",
  "connect-src 'self'",
  "frame-src 'self'",
  "frame-ancestors 'self'",
  "base-uri 'none'",
  "form-action 'none'",
  "object-src 'none'",
].join("; ");

export interface PreviewOptions {
  root: string;
  app: string;
  /** A loopback name; default 127.0.0.1. */
  host?: string;
  /** Default 4400; 0 = a free port (tests). */
  port?: number;
  today?: string;
  log?: (line: string) => void;
}

export interface Preview {
  /** `http://<host>:<port>/` */
  url: string;
  /** The build's summary line, `BUILD <app>: …` (paste it into the PR). */
  summary: string;
  bundle: HelpBundle;
  close(): Promise<void>;
}

type RenderFn = (bundle: HelpBundle, data: PreviewPageData, search: (query: string) => HelpSearchHit[]) => string;

/** True for a Host header naming this machine: a loopback name, with or without a port (`[::1]:4400` included). */
export function isLoopbackHostHeader(value: string | undefined): boolean {
  if (!value) return false;
  const v = value.trim().toLowerCase();
  const name = v.startsWith("[") ? v.slice(1, v.indexOf("]")) : v.split(":")[0];
  return name !== undefined && PREVIEW_HOSTS.has(name);
}

/** Content hash (first 8 hex of sha256) → file, for every .webp under images/<app>/ (the bundle's `src` names). */
export function imageFiles(root: string, app: string): Map<string, string> {
  const dir = join(root, "images", app);
  const out = new Map<string, string>();
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    if (!name.endsWith(".webp")) continue;
    const file = join(dir, name);
    out.set(createHash("sha256").update(readFileSync(file)).digest("hex").slice(0, 8), file);
  }
  return out;
}

/** The first route in the bundle's route map, for the bar's "Help tab" link; "/" when it has none. */
function sampleRoute(bundle: HelpBundle): string {
  return Object.keys(bundle.routes)[0] ?? "/";
}

async function compile(root: string, dir: string): Promise<{ client: string; render: RenderFn }> {
  const common: BuildOptions = {
    absWorkingDir: root,
    bundle: true,
    write: false,
    logLevel: "silent",
    legalComments: "none",
    alias: { "next/link": join(root, "scripts", "preview-next-link.ts") },
    define: { "process.env.NODE_ENV": '"production"' },
  };
  const [client, server] = await Promise.all([
    esbuild({ ...common, entryPoints: [join(root, "scripts", "preview-client.ts")], platform: "browser", format: "esm", target: "es2022", minify: true }),
    esbuild({ ...common, entryPoints: [join(root, "scripts", "preview-render.ts")], platform: "node", format: "cjs", target: "node22" }),
  ]);
  const clientJs = client.outputFiles?.[0]?.text;
  const serverJs = server.outputFiles?.[0]?.text;
  if (!clientJs || !serverJs) throw new Error("preview: esbuild produced no output");
  const file = join(dir, "render.cjs");
  writeFileSync(file, serverJs);
  const mod = (await import(pathToFileURL(file).href)) as { renderPreview?: RenderFn; default?: { renderPreview?: RenderFn } };
  const render = mod.renderPreview ?? mod.default?.renderPreview;
  if (typeof render !== "function") throw new Error("preview: the compiled render module has no renderPreview");
  return { client: clientJs, render };
}

const escapeHtml = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function page(title: string, body: string, data: PreviewPageData): string {
  // `<` escaped so no string in the data can close the script element.
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${escapeHtml(title)}</title>
<style>${PREVIEW_CSS}</style>
</head>
<body>
<div id="root">${body}</div>
<script type="application/json" id="help-preview-data">${json}</script>
<script type="module" src="/__preview/client.js"></script>
</body>
</html>
`;
}

/** The view for a path, and its HTTP status. */
function route(bundle: HelpBundle, url: URL): { view: PreviewView; status: number; title: string } {
  const p = url.pathname;
  const has = (slug: string) => bundle.articles.find((a) => a.slug === slug);
  if (p === "/") return { view: { kind: "home" }, status: 200, title: `${bundle.names.helpTitle} (preview)` };
  if (p === "/tab") {
    const raw = url.searchParams.get("path") ?? "/";
    const path = raw.startsWith("/") ? raw : `/${raw}`;
    return { view: { kind: "tab", path }, status: 200, title: `Help tab on ${path} (preview)` };
  }
  const phone = /^\/phone\/([^/]+)\/?$/.exec(p);
  if (phone) {
    const a = SLUG_PATTERN.test(phone[1] ?? "") ? has(phone[1] ?? "") : undefined;
    if (a) return { view: { kind: "phone", slug: a.slug }, status: 200, title: `${a.title} on a phone (preview)` };
    return { view: { kind: "missing", path: p }, status: 404, title: "Not found (preview)" };
  }
  const slug = p.replace(/^\/|\/$/g, "");
  const a = SLUG_PATTERN.test(slug) ? has(slug) : undefined;
  if (a) return { view: { kind: "article", slug: a.slug, embed: url.searchParams.get("embed") === "1" }, status: 200, title: `${a.title} (preview)` };
  return { view: { kind: "missing", path: p }, status: 404, title: "Not found (preview)" };
}

/** `?plans=a,b` → the keys the bundle has (unknown ones dropped); absent → null (the plan is not known). */
function planKeys(bundle: HelpBundle, url: URL): string[] | null {
  const raw = url.searchParams.get("plans");
  if (raw === null) return null;
  const known = new Set(bundle.plans.map((p) => p.key));
  return raw.split(",").map((k) => k.trim()).filter((k) => known.has(k));
}

export async function startPreview(opts: PreviewOptions): Promise<Preview> {
  const host = opts.host ?? "127.0.0.1";
  const port = opts.port ?? DEFAULT_PORT;
  const log = opts.log ?? ((line: string) => console.log(line));
  if (!PREVIEW_HOSTS.has(host)) {
    throw new Error(`preview: --host ${host} is not a loopback name (${[...PREVIEW_HOSTS].join(", ")}); the preview only listens on this machine`);
  }
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error(`preview: --port ${String(port)} is not a port number`);
  if (!APP_PATTERN.test(opts.app)) throw new Error(`preview: "${opts.app}" is not an app slug`);

  const built = buildApp(opts.root, opts.app, { today: opts.today ?? todayUtc(), git: readGit(opts.root) });
  if (built.issues.length > 0 || !built.bundle || !built.bundleJson) {
    const lines = built.issues.map((i) => `${i.file}:${i.line}  ${i.rule}  ${i.message}`);
    throw new Error(`preview: ${opts.app} doesn't build, so there is nothing to preview (fix these, as npm run build would ask):\n${lines.join("\n")}\n${built.summary}`);
  }
  const bundle = built.bundle;
  const bundleJson = built.bundleJson;
  const taken = bundle.articles.filter((a) => RESERVED_SLUGS.has(a.slug)).map((a) => a.slug);
  if (taken.length > 0) throw new Error(`preview: article slug(s) ${taken.join(", ")} would be hidden by the preview's own /tab and /phone pages`);

  const dir = mkdtempSync(join(tmpdir(), "help-preview-"));
  let server: Server | null = null;
  try {
    const { client, render } = await compile(opts.root, dir);
    const search = createHelpSearch(bundle);
    const images = imageFiles(opts.root, opts.app);
    const imgPath = new RegExp(`^/${opts.app}/img/([0-9a-f]{8})\\.webp$`);

    const send = (req: IncomingMessage, res: ServerResponse, status: number, type: string, body: string | Buffer, extra: Record<string, string> = {}) => {
      res.writeHead(status, {
        "content-type": type,
        "cache-control": "no-store",
        "x-content-type-options": "nosniff",
        "referrer-policy": "no-referrer",
        "content-security-policy": PREVIEW_CSP,
        ...extra,
      });
      res.end(req.method === "HEAD" ? undefined : body);
    };

    const handle = (req: IncomingMessage, res: ServerResponse) => {
      if (!isLoopbackHostHeader(req.headers.host)) return send(req, res, 421, "text/plain; charset=utf-8", "The preview only answers requests addressed to this machine (localhost).\n");
      if (req.method !== "GET" && req.method !== "HEAD") return send(req, res, 405, "text/plain; charset=utf-8", "GET only.\n", { allow: "GET, HEAD" });
      const url = new URL(req.url ?? "/", "http://127.0.0.1");
      if (url.pathname === "/__preview/client.js") return send(req, res, 200, "text/javascript; charset=utf-8", client);
      if (url.pathname === "/__preview/bundle.json") return send(req, res, 200, "application/json; charset=utf-8", bundleJson);
      if (url.pathname === "/__preview/plans") {
        return send(req, res, 200, "text/html; charset=utf-8", `<!doctype html><html lang="en"><meta charset="utf-8"><title>Plans (preview)</title><h1>Plans</h1><p>In the app, "See plans" opens the app's own plans page.</p><p><a href="/">Back to the Help Center home</a></p></html>\n`);
      }
      if (url.pathname === "/favicon.ico") return send(req, res, 204, "image/x-icon", "");
      const img = imgPath.exec(url.pathname);
      if (img) {
        const file = images.get(img[1] ?? "");
        if (!file) return send(req, res, 404, "text/plain; charset=utf-8", "No picture with that hash under images/.\n");
        return send(req, res, 200, "image/webp", readFileSync(file));
      }
      const r = route(bundle, url);
      const data: PreviewPageData = { app: opts.app, view: r.view, userPlanKeys: planKeys(bundle, url), now: Date.now(), summary: built.summary, sampleRoute: sampleRoute(bundle) };
      return send(req, res, r.status, "text/html; charset=utf-8", page(r.title, render(bundle, data, search), data));
    };

    server = createServer((req, res) => {
      try {
        handle(req, res);
      } catch (err) {
        console.error("[help-preview] render failed", req.url, err);
        if (!res.headersSent) send(req, res, 500, "text/plain; charset=utf-8", `The preview couldn't render ${req.url ?? "this page"}: ${err instanceof Error ? err.message : String(err)}\n`);
        else res.destroy();
      }
    });
    const s = server;
    await new Promise<void>((ok, fail) => {
      s.once("error", fail);
      s.listen(port, host, () => {
        s.off("error", fail);
        ok();
      });
    });
    const addr = s.address() as AddressInfo;
    const shown = host === "::1" ? "[::1]" : host;
    const url = `http://${shown}:${addr.port}/`;
    log(built.summary);
    log(`PREVIEW ${opts.app}: ${url} · ${bundle.articles.length} articles · home, /<slug>, /tab?path=<route>, /phone/<slug> · restart to pick up edits`);
    return {
      url,
      summary: built.summary,
      bundle,
      close: () =>
        new Promise<void>((ok) => {
          s.closeAllConnections();
          s.close(() => {
            rmSync(dir, { recursive: true, force: true });
            ok();
          });
        }),
    };
  } catch (err) {
    server?.close();
    rmSync(dir, { recursive: true, force: true });
    throw err;
  }
}
