/**
 * Markdown → help blocks (platform spec §4.1 "Body", §4.2 steps 2–3). The bundle never carries HTML: apps render these
 * blocks with React, so no sanitizer is needed, and an unsafe link cannot be expressed.
 *
 * - Directives: `:::step{title shot goTo guide}` … `:::`, `:::callout{kind title}` … `:::`, `::figure{image caption}`.
 * - `[[slug]]` / `[[slug|words]]` link another article; `{{term:Name}}` / `{{term:Name|words}}` mark a glossary term.
 * - `{{app}}`, `{{plan:<key>}}` and `{{support}}` are substituted; an unknown token, or a `{{` left after, is refused.
 * - Bold inside a step is an on-screen label (`ui`). Raw HTML is refused (an HTML comment is dropped: never shown).
 * - Links: `https:`, `mailto:`, `tel:`, an app path starting with one `/`, or `[[slug]]`. Anything else is refused.
 *
 * The rendered text of every compiled block, step and list item is reported to `ctx.visible` with its line, for the
 * brand and banned-word scans (`visible.ts`: the scan reads the output, not a list of node kinds; HA-42). Every prose
 * unit goes to `ctx.prose` (for the reading level). Every refusal goes to `ctx.issue` with its line.
 */
import type { Heading, List, Paragraph, PhrasingContent, Root, RootContent } from "mdast";
import type { ContainerDirective, LeafDirective } from "mdast-util-directive";
import remarkDirective from "remark-directive";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { unlistedScreen } from "../routes.js";
import { validateGoTo } from "../schema.js";
import type { HelpAppConfig, HelpBlock, HelpCalloutKind, HelpGoTo, HelpInline, HelpNames, HelpStep } from "../types.js";
import { markUnit, visibleUnits } from "./visible.js";

export type BuildRule =
  | "schema"
  | "markdown"
  | "html"
  | "link"
  | "token"
  | "article-link"
  | "brand"
  | "banned-word"
  | "reading-level"
  | "shot"
  | "go-to"
  /** The build's own output failed its check (R-31): a compiler bug, never a content fix. */
  | "output";

export interface CompileContext {
  file: string;
  /** Added to a Markdown line to give the file line (the body's first line − 1). */
  lineOffset: number;
  names: HelpNames;
  /** plan key → plan name. */
  planNames: Record<string, string>;
  /** The app file's key and its listed screens, for a step's goTo. */
  app: Pick<HelpAppConfig, "app" | "screens">;
  /** folded term or alias → the glossary term. */
  terms: ReadonlyMap<string, string>;
  /** slug → substituted title, for `[[slug]]`. */
  titles: ReadonlyMap<string, string>;
  /** Shot ids the front matter lists. */
  shots: ReadonlySet<string>;
  /** Shot ids the body uses (filled in). */
  usedShots: Set<string>;
  /** The `{{…}}` tokens swapped out before parsing (filled in by the parse). */
  tokens: string[];
  issue(rule: BuildRule, line: number | null, message: string): void;
  visible(text: string, line: number | null): void;
  prose(text: string, line: number | null): void;
}

export const CALLOUT_KINDS: readonly HelpCalloutKind[] = ["before-you-start", "good-to-know", "tip", "troubleshooting"];

const processor = unified().use(remarkParse).use(remarkDirective);

/**
 * remark-directive reads the `:rates` in `{{plan:rates}}` as a text directive, so each `{{…}}` is swapped for a
 * private-use placeholder before parsing and restored inside text, code, labels and attributes.
 */
const PLACEHOLDER = /\uE000(\d+)\uE001/g;

export function parseMarkdown(text: string, tokens: string[]): Root {
  const protectedText = text.replace(/\{\{[^{}]*\}\}/g, (t) => {
    tokens.push(t);
    return `\uE000${tokens.length - 1}\uE001`;
  });
  return processor.parse(protectedText);
}

function restore(text: string, ctx: CompileContext): string {
  return text.replace(PLACEHOLDER, (whole, i: string) => ctx.tokens[Number(i)] ?? whole);
}

export function fold(s: string): string {
  return s.trim().replace(/\s+/g, " ").toLowerCase();
}

// ─── Tokens ──────────────────────────────────────────────────────────────────────────────────────────────────────

const TOKEN = /\{\{([^{}]*)\}\}|\[\[([^[\]]*)\]\]/g;

/** `{{app}}`, `{{plan:<key>}}`, `{{support}}` → their words; null for anything else (the caller refuses it). */
function nameToken(body: string, ctx: CompileContext): string | null {
  const t = body.trim();
  if (t === "app") return ctx.names.app;
  if (t === "support") return ctx.names.supportName;
  if (t.startsWith("plan:")) return ctx.planNames[t.slice("plan:".length).trim()] ?? null;
  return null;
}

function tokenProblem(body: string): string {
  const t = body.trim();
  if (t.startsWith("plan:")) return `unknown token {{${t}}}: no plan "${t.slice(5).trim()}" in apps/<app>.yaml`;
  return `unknown token {{${t}}} (known: {{app}}, {{support}}, {{plan:<key>}}, {{term:<Name>}})`;
}

function checkLeftover(text: string, line: number | null, ctx: CompileContext): void {
  if (text.includes("{{")) ctx.issue("token", line, `a "{{" is left after substitution in "${text.trim()}" (a token is not closed or not known)`);
}

/** Substitutes name tokens in a plain string (titles, labels, captions, glossary, topics). */
export function substPlain(text: string, line: number | null, ctx: CompileContext): string {
  const out = text.replace(TOKEN, (whole, curly: string | undefined, square: string | undefined) => {
    if (square !== undefined) {
      ctx.issue("article-link", line, `[[${square}]] is only allowed in article text, not in "${text.trim()}"`);
      return "";
    }
    const body = curly ?? "";
    if (body.trim().startsWith("term:")) {
      ctx.issue("token", line, `{{${body.trim()}}} is only allowed in article text, not in "${text.trim()}"`);
      return "";
    }
    const v = nameToken(body, ctx);
    if (v === null) {
      ctx.issue("token", line, tokenProblem(body));
      return "";
    }
    return v;
  });
  checkLeftover(out, line, ctx);
  return out;
}

/** Substitutes tokens in article text: names, glossary terms and article links. */
function substInline(text: string, line: number | null, ctx: CompileContext): HelpInline[] {
  const parts: HelpInline[] = [];
  let last = 0;
  for (const m of text.matchAll(TOKEN)) {
    const at = m.index;
    if (at > last) parts.push({ t: "text", v: text.slice(last, at) });
    last = at + m[0].length;
    const curly = m[1];
    const square = m[2];
    if (square !== undefined) {
      const [slugRaw, wordsRaw] = square.split("|");
      const slug = (slugRaw ?? "").trim();
      const title = ctx.titles.get(slug);
      if (title === undefined) {
        ctx.issue("article-link", line, `[[${square}]]: no article "${slug}" in this app`);
        continue;
      }
      const words = wordsRaw?.trim() ? substPlain(wordsRaw.trim(), line, ctx) : title;
      parts.push({ t: "article", slug, c: [{ t: "text", v: words }] });
      continue;
    }
    const body = (curly ?? "").trim();
    if (body.startsWith("term:")) {
      const [nameRaw, wordsRaw] = body.slice("term:".length).split("|");
      const name = (nameRaw ?? "").trim();
      const term = ctx.terms.get(fold(name));
      if (term === undefined) {
        ctx.issue("token", line, `{{term:${name}}}: no term or alias "${name}" in the glossary`);
        continue;
      }
      const words = wordsRaw?.trim() ? substPlain(wordsRaw.trim(), line, ctx) : name;
      parts.push({ t: "term", term, c: [{ t: "text", v: words }] });
      continue;
    }
    const v = nameToken(body, ctx);
    if (v === null) {
      ctx.issue("token", line, tokenProblem(body));
      continue;
    }
    parts.push({ t: "text", v });
  }
  if (last < text.length) parts.push({ t: "text", v: text.slice(last) });
  for (const p of parts) if (p.t === "text") checkLeftover(p.v, line, ctx);
  return parts;
}

// ─── Inlines ─────────────────────────────────────────────────────────────────────────────────────────────────────

const LINK_RULE = "a link must be https: (with no username or password), mailto:, tel:, an app path starting with /, or [[slug]]";

/** The link allowlist. Returns `external` for an allowed link, null for a refused one. */
export function allowedLink(href: string): { external: boolean } | null {
  const https = /^https:\/\/([^\s/?#]+)[^\s]*$/i.exec(href);
  if (https) {
    // R-23: no username or password. An "@" anywhere in the address part is refused before the parser can read it.
    if (https[1]?.includes("@")) return null;
    try {
      const u = new URL(href);
      return u.protocol === "https:" && u.username === "" && u.password === "" ? { external: true } : null;
    } catch {
      return null;
    }
  }
  if (/^mailto:[^\s]+@[^\s]+$/i.test(href)) return { external: false };
  if (/^tel:\+?[0-9][0-9().\- ]*$/i.test(href)) return { external: false };
  if (/^\/(?![/\\])[^\s]*$/.test(href)) return { external: false };
  return null;
}

function lineOf(node: { position?: { start: { line: number } } }, ctx: CompileContext): number | null {
  return node.position ? node.position.start.line + ctx.lineOffset : null;
}

function isComment(html: string): boolean {
  return /^<!--[\s\S]*-->$/.test(html.trim());
}

function plainText(nodes: PhrasingContent[]): string {
  return nodes
    .map((n) => {
      if (n.type === "text" || n.type === "inlineCode") return n.value;
      if ("children" in n) return plainText(n.children as PhrasingContent[]);
      return "";
    })
    .join("");
}

/** Joins neighbouring text pieces. */
function merge(parts: HelpInline[]): HelpInline[] {
  const out: HelpInline[] = [];
  for (const p of parts) {
    const prev = out[out.length - 1];
    if (p.t === "text" && prev?.t === "text") prev.v += p.v;
    else if (!(p.t === "text" && p.v === "")) out.push(p);
  }
  return out;
}

function inlines(nodes: PhrasingContent[], ctx: CompileContext, inStep: boolean): HelpInline[] {
  const out: HelpInline[] = [];
  for (const n of nodes) {
    const line = lineOf(n, ctx);
    switch (n.type) {
      case "text": {
        const v = restore(n.value, ctx).replace(/\s*\n\s*/g, " ");
        out.push(...substInline(v, line, ctx));
        break;
      }
      case "strong": {
        if (inStep) {
          const v = substPlain(restore(plainText(n.children), ctx).replace(/\s*\n\s*/g, " "), line, ctx);
          out.push({ t: "ui", v });
        } else {
          out.push({ t: "strong", c: merge(inlines(n.children, ctx, inStep)) });
        }
        break;
      }
      case "emphasis":
        out.push({ t: "em", c: merge(inlines(n.children, ctx, inStep)) });
        break;
      case "inlineCode": {
        out.push({ t: "code", v: substPlain(restore(n.value, ctx), line, ctx) });
        break;
      }
      case "break":
        out.push({ t: "text", v: " " });
        break;
      case "link": {
        // The address is emitted, so the scan reads it too: a typed support@<platform domain> is refused (R-15).
        const ok = allowedLink(n.url);
        if (ok === null) {
          ctx.issue("link", line, `"${n.url}" is not allowed: ${LINK_RULE}`);
          break;
        }
        out.push({ t: "link", href: n.url, external: ok.external, c: merge(inlines(n.children, ctx, inStep)) });
        break;
      }
      case "html":
        if (!isComment(n.value)) ctx.issue("html", line, `raw HTML is not allowed in help text: ${n.value.trim()}`);
        break;
      case "textDirective": {
        // `:name` with no label or attributes is ordinary text (e.g. "10:30am"); anything more is not a directive we know.
        const hasMore = n.children.length > 0 || Object.keys(n.attributes ?? {}).length > 0;
        if (hasMore) ctx.issue("markdown", line, `":${n.name}[…]{…}" is not a known directive`);
        else {
          out.push({ t: "text", v: `:${n.name}` });
        }
        break;
      }
      default:
        ctx.issue("markdown", line, `${n.type} is not supported in help text (use ::figure for a picture)`);
    }
  }
  return merge(out);
}

/** The words a reader reads in these inlines, minus on-screen labels, code, glossary term names and article titles. */
function proseOf(c: HelpInline[]): string {
  return c
    .map((i) => {
      if (i.t === "text") return i.v;
      if (i.t === "strong" || i.t === "em" || i.t === "link") return proseOf(i.c);
      return " ";
    })
    .join("");
}

/** The quick answer: one paragraph of article text. Pass a ctx whose issue/visible/prose report the field's location. */
export function compileInlineText(text: string, ctx: CompileContext, line: number | null): HelpInline[] {
  const root = parseMarkdown(text, ctx.tokens);
  const out: HelpInline[] = [];
  for (const node of root.children) {
    if (node.type === "paragraph") {
      const c = inlines(node.children, ctx, false);
      if (out.length > 0) out.push({ t: "text", v: " " });
      out.push(...c);
    } else if (node.type === "html") {
      if (!isComment(node.value)) ctx.issue("html", line, `raw HTML is not allowed in help text: ${node.value.trim()}`);
    } else {
      ctx.issue("markdown", line, `${node.type} is not allowed in a one-paragraph field`);
    }
  }
  const merged = merge(out);
  ctx.prose(proseOf(merged), line);
  for (const u of visibleUnits(merged, line)) ctx.visible(u.text, u.line);
  return merged;
}

// ─── Blocks ──────────────────────────────────────────────────────────────────────────────────────────────────────

function attrs(node: ContainerDirective | LeafDirective, allowed: readonly string[], ctx: CompileContext): Record<string, string> {
  const line = lineOf(node, ctx);
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(node.attributes ?? {})) {
    if (!allowed.includes(k)) {
      ctx.issue("markdown", line, `unknown attribute "${k}" on ${node.name} (allowed: ${allowed.join(", ")})`);
      continue;
    }
    if (typeof v === "string" && v.trim() !== "") out[k] = restore(v, ctx);
  }
  return out;
}

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

interface Where {
  inStep: boolean;
  inCallout: boolean;
  headingIds: Map<string, number>;
}

function paragraph(node: Paragraph, ctx: CompileContext, where: Where): HelpBlock {
  const c = inlines(node.children, ctx, where.inStep);
  ctx.prose(proseOf(c), lineOf(node, ctx));
  return { t: "p", c };
}

function list(node: List, ctx: CompileContext, where: Where): HelpBlock {
  const items: HelpInline[][] = [];
  for (const item of node.children) {
    const c: HelpInline[] = [];
    for (const child of item.children) {
      if (child.type === "paragraph") {
        if (c.length > 0) c.push({ t: "text", v: " " });
        c.push(...inlines(child.children, ctx, where.inStep));
      } else if (child.type === "html" && isComment(child.value)) {
        continue;
      } else if (child.type === "html") {
        ctx.issue("html", lineOf(child, ctx), `raw HTML is not allowed in help text: ${child.value.trim()}`);
      } else {
        ctx.issue("markdown", lineOf(child, ctx), `${child.type} inside a list item is not supported (one level of list only)`);
      }
    }
    const merged = markUnit(merge(c), lineOf(item, ctx));
    ctx.prose(proseOf(merged), lineOf(item, ctx));
    items.push(merged);
  }
  return { t: node.ordered ? "ol" : "ul", items };
}

function step(node: ContainerDirective, ctx: CompileContext, where: Where): HelpStep | null {
  const line = lineOf(node, ctx);
  const a = attrs(node, ["title", "shot", "goTo", "guide"], ctx);
  if (a.title === undefined) {
    ctx.issue("markdown", line, ':::step needs a title: :::step{title="…"}');
    return null;
  }
  const s: HelpStep = markUnit({ title: substPlain(a.title, line, ctx), body: blocks(node.children, ctx, { ...where, inStep: true }) }, line);
  if (a.shot !== undefined) {
    ctx.usedShots.add(a.shot);
    if (!ctx.shots.has(a.shot)) ctx.issue("shot", line, `shot "${a.shot}" is not listed in the front matter's shots`);
    s.shotId = a.shot;
  }
  if (a.goTo !== undefined || a.guide !== undefined) {
    const raw: Record<string, string> = {};
    if (a.goTo !== undefined) raw.path = a.goTo;
    if (a.guide !== undefined) raw.guide = a.guide;
    const checked = validateGoTo(raw, ctx.file, "step");
    if (checked.ok) {
      s.goTo = checked.value satisfies HelpGoTo;
      const why = unlistedScreen(checked.value.path, ctx.app);
      if (why !== null) ctx.issue("go-to", line, `step.goTo.path: ${why}`);
    } else for (const i of checked.issues) ctx.issue("go-to", line, `${i.path}: ${i.message}${i.path.endsWith("guide") ? ' (add guide="<data-guide key>")' : ""}`);
  }
  return s;
}

function callout(node: ContainerDirective, ctx: CompileContext, where: Where): HelpBlock | null {
  const line = lineOf(node, ctx);
  const a = attrs(node, ["kind", "title"], ctx);
  const kind = CALLOUT_KINDS.find((k) => k === a.kind);
  if (kind === undefined) {
    ctx.issue("markdown", line, `:::callout needs kind= one of ${CALLOUT_KINDS.join(" | ")} (got ${JSON.stringify(a.kind ?? null)})`);
    return null;
  }
  const block: HelpBlock = { t: "callout", kind, c: blocks(node.children, ctx, { ...where, inCallout: true }) };
  if (a.title !== undefined) block.title = substPlain(a.title, line, ctx);
  return block;
}

function figure(node: LeafDirective, ctx: CompileContext): HelpBlock | null {
  const line = lineOf(node, ctx);
  const a = attrs(node, ["image", "caption"], ctx);
  if (a.image === undefined) {
    ctx.issue("markdown", line, '::figure needs image="<shot id>"');
    return null;
  }
  ctx.usedShots.add(a.image);
  if (!ctx.shots.has(a.image)) ctx.issue("shot", line, `shot "${a.image}" is not listed in the front matter's shots`);
  const block: HelpBlock = { t: "figure", imageId: a.image };
  if (a.caption !== undefined) block.caption = [{ t: "text", v: substPlain(a.caption, line, ctx) }];
  return block;
}

/** Compiles a run of block nodes. A `###` heading starts a question; the blocks up to the next heading answer it. */
export function blocks(nodes: RootContent[], ctx: CompileContext, where: Where): HelpBlock[] {
  const out: HelpBlock[] = [];
  // Every block this run emits is a scan unit with its source line (visible.ts). A block pushed without it is still
  // scanned, as part of its parent's unit.
  const put = (b: HelpBlock, at: number | null): void => {
    out.push(markUnit(b, at));
  };
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (node === undefined) continue;
    const line = lineOf(node, ctx);
    switch (node.type) {
      case "paragraph":
        put(paragraph(node, ctx, where), line);
        break;
      case "list":
        put(list(node, ctx, where), line);
        break;
      case "heading": {
        const h = node as Heading;
        if (where.inStep) {
          ctx.issue("markdown", line, "a heading cannot go inside a step");
          break;
        }
        if (h.depth === 2 && !where.inCallout) {
          const c = inlines(h.children, ctx, false);
          const base = slugify(proseOf(c) || plainText(h.children)) || "section";
          const n = (where.headingIds.get(base) ?? 0) + 1;
          where.headingIds.set(base, n);
          put({ t: "h2", id: n === 1 ? base : `${base}-${n}`, c }, line);
          break;
        }
        if (h.depth === 3) {
          const q = inlines(h.children, ctx, false);
          let j = i + 1;
          while (j < nodes.length && !(nodes[j]?.type === "heading" && (nodes[j] as Heading).depth <= 3)) j++;
          put({ t: "qa", q, a: blocks(nodes.slice(i + 1, j), ctx, where) }, line);
          i = j - 1;
          break;
        }
        ctx.issue("markdown", line, `a level-${h.depth} heading is not supported here: use ## for a section, ### for a question (the title is the front matter's)`);
        break;
      }
      case "containerDirective": {
        if (node.name === "step") {
          if (where.inStep || where.inCallout) {
            ctx.issue("markdown", line, ":::step cannot go inside a step or a callout");
            break;
          }
          const items: HelpStep[] = [];
          let j = i;
          while (j < nodes.length) {
            const n = nodes[j];
            if (n?.type !== "containerDirective" || n.name !== "step") break;
            const s = step(n, ctx, where);
            if (s) items.push(s);
            j++;
          }
          put({ t: "steps", items }, line);
          i = j - 1;
          break;
        }
        if (node.name === "callout") {
          if (where.inStep || where.inCallout) {
            ctx.issue("markdown", line, ":::callout cannot go inside a step or another callout");
            break;
          }
          const c = callout(node, ctx, where);
          if (c) put(c, line);
          break;
        }
        ctx.issue("markdown", line, `":::${node.name}" is not a known block (known: :::step, :::callout, ::figure)`);
        break;
      }
      case "leafDirective": {
        if (node.name === "figure") {
          const f = figure(node, ctx);
          if (f) put(f, line);
        } else {
          ctx.issue("markdown", line, `"::${node.name}" is not a known block (known: :::step, :::callout, ::figure)`);
        }
        break;
      }
      case "html":
        if (!isComment(node.value)) ctx.issue("html", line, `raw HTML is not allowed in help text: ${node.value.trim()}`);
        break;
      default:
        ctx.issue("markdown", line, `${node.type} is not supported in help articles`);
    }
  }
  return out;
}

export function compileBody(text: string, ctx: CompileContext): HelpBlock[] {
  const body = blocks(parseMarkdown(text, ctx.tokens).children, ctx, { inStep: false, inCallout: false, headingIds: new Map() });
  for (const u of visibleUnits(body, null)) ctx.visible(u.text, u.line);
  return body;
}

/** One place a body draws a picture: a step (with its title) or a `::figure` (title null). `line` counts from the body's first. */
export interface ShownShot {
  id: string;
  title: string | null;
  line: number;
}

/** Every step's `shot` and every `::figure`'s `image`, in order, found by the parser the compile uses. */
export function shownShots(text: string): ShownShot[] {
  const shown: ShownShot[] = [];
  const walk = (nodes: readonly RootContent[]): void => {
    for (const n of nodes) {
      const line = n.position?.start.line ?? 1;
      if (n.type === "containerDirective" && n.name === "step" && n.attributes?.shot) shown.push({ id: n.attributes.shot, title: n.attributes.title ?? "", line });
      if (n.type === "leafDirective" && n.name === "figure" && n.attributes?.image) shown.push({ id: n.attributes.image, title: null, line });
      if ("children" in n) walk(n.children as RootContent[]);
    }
  };
  walk(parseMarkdown(text, []).children);
  return shown;
}

/**
 * The shot ids a body draws. A picture the front matter lists and this doesn't find is never shown
 * (scripts/load-content.ts refuses it).
 */
export function usedShotIds(text: string): Set<string> {
  return new Set(shownShots(text).map((s) => s.id));
}

/**
 * The numbers a guide's words call a picture's marks by, written "number 2" or "numbers 1 and 2", in its body, step
 * titles and captions. A block's words are read joined, as a person sees them, so "number **2**" counts (HA-1380); the start
 * of a phone number, "number 1 800 555 0100", doesn't (HA-1383). A mark carries a number only when it is one of these (scripts/load-content.ts): its badge covers
 * the words beside the mark.
 */
export function numbersInWords(text: string): Set<number> {
  const found = new Set<number>();
  const read = (words: string | null | undefined): void => {
    for (const m of (words ?? "").matchAll(/\bnumbers?\s+(\d{1,2}(?:(?:\s*,\s*|\s*,?\s+(?:and|or)\s+)\d{1,2})*)(?![\w-])(?!(?:\.|\s+)\(?\d{3})/gi)) for (const n of (m[1] ?? "").match(/\d+/g) ?? []) found.add(Number(n));
  };
  const words = (n: RootContent): string => (n.type === "text" || n.type === "inlineCode" ? n.value : n.type === "break" ? " " : "children" in n ? (n.children as RootContent[]).map(words).join("") : "");
  const walk = (nodes: readonly RootContent[]): void => {
    for (const n of nodes) {
      if (n.type === "paragraph" || n.type === "heading" || n.type === "tableCell") {
        read(words(n));
        continue;
      }
      if (n.type === "containerDirective" || n.type === "leafDirective") for (const key of ["title", "caption"]) read(n.attributes?.[key]);
      if ("children" in n) walk(n.children as RootContent[]);
    }
  };
  walk(parseMarkdown(text, []).children);
  return found;
}
