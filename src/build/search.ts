/**
 * The search index (platform spec §4.2 step 6): MiniSearch 7.x per app, serialized with `toJSON()`, with the options
 * stored beside it so the reader (P-4 `./search`) loads it exactly as it was built.
 *
 * - Fields: title (boost 4), quickAnswer (2), step titles (2), body (1), synonyms (1), glossary (1).
 * - Synonyms: each everyday word is folded in as an extra term on every article whose text holds one of its words.
 * - Glossary: a term and its aliases are folded in on the term's see-also article, so a glossary hit returns it.
 * - Articles are added in slug order, so the same content gives the same bytes.
 */
import MiniSearch from "minisearch";
import type { HelpArticle, HelpBlock, HelpGlossaryTerm, HelpInline, HelpSearchOptions, HelpSynonymsFile } from "../types.js";
import { wordPattern } from "./brand.js";
import { stepBlocks } from "./steps.js";

export const SEARCH_OPTIONS: HelpSearchOptions = {
  idField: "slug",
  fields: ["title", "quickAnswer", "stepTitles", "body", "synonyms", "glossary"],
  storeFields: ["slug", "title", "topic"],
  searchOptions: {
    prefix: true,
    fuzzy: 0.2,
    combineWith: "AND",
    boost: { title: 4, quickAnswer: 2, stepTitles: 2, body: 1, synonyms: 1, glossary: 1 },
  },
};

export function inlineText(c: HelpInline[]): string {
  return c.map((i) => ("v" in i ? i.v : inlineText(i.c))).join("");
}

export function blocksText(blocks: HelpBlock[], withStepTitles = true): string {
  const parts: string[] = [];
  for (const b of blocks) {
    switch (b.t) {
      case "p":
      case "h2":
        parts.push(inlineText(b.c));
        break;
      case "ul":
      case "ol":
        parts.push(...b.items.map(inlineText));
        break;
      case "steps":
        for (const s of b.items) {
          if (withStepTitles) parts.push(s.title);
          parts.push(blocksText(s.body, withStepTitles));
        }
        break;
      case "callout":
        if (b.title) parts.push(b.title);
        parts.push(blocksText(b.c, withStepTitles));
        break;
      case "qa":
        parts.push(inlineText(b.q), blocksText(b.a, withStepTitles));
        break;
      case "figure":
        if (b.caption) parts.push(inlineText(b.caption));
        break;
    }
  }
  return parts.join(" ");
}

function stepTitles(blocks: HelpBlock[]): string[] {
  return stepBlocks(blocks).flatMap((b) => b.items.map((s) => s.title));
}

export function buildSearch(articles: HelpArticle[], synonyms: HelpSynonymsFile[], glossary: HelpGlossaryTerm[]): { index: unknown; options: HelpSearchOptions } {
  const pairs = synonyms.flatMap((f) => Object.entries(f.synonyms));
  const ms = new MiniSearch({ idField: SEARCH_OPTIONS.idField, fields: SEARCH_OPTIONS.fields, storeFields: SEARCH_OPTIONS.storeFields });
  for (const a of [...articles].sort((x, y) => (x.slug < y.slug ? -1 : x.slug > y.slug ? 1 : 0))) {
    const titles = stepTitles(a.body);
    const body = blocksText(a.body, false);
    const quick = inlineText(a.quickAnswer);
    const all = `${a.title} ${quick} ${titles.join(" ")} ${body}`;
    const extra = pairs.filter(([, words]) => words.some((w) => wordPattern(w).test(all))).map(([everyday]) => everyday);
    const terms = glossary.filter((t) => t.seeAlso === a.slug).flatMap((t) => [t.term, ...t.aliases]);
    ms.add({
      slug: a.slug,
      title: a.title,
      topic: a.topic,
      quickAnswer: quick,
      stepTitles: titles.join(" "),
      body,
      synonyms: [...new Set(extra)].join(" "),
      glossary: terms.join(" "),
    });
  }
  return { index: JSON.parse(JSON.stringify(ms)) as unknown, options: SEARCH_OPTIONS };
}
