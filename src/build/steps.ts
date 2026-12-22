/**
 * The one place an article body's steps are looked for: every `steps` block, in reading order. A `###` heading compiles
 * to a `qa` block that holds what is under it (markdown.ts), so steps grouped under `###` headings sit one level down;
 * a look at the top level only misses them (prompt 370). Read by the transcript and section checks (bundle.ts), the
 * search index (search.ts) and the recorder's captions and chapters (scripts/record-core.ts).
 */
import type { HelpBlock } from "../types.js";

export type HelpStepsBlock = Extract<HelpBlock, { t: "steps" }>;

export function stepBlocks(blocks: readonly HelpBlock[]): HelpStepsBlock[] {
  return blocks.flatMap((b) => (b.t === "steps" ? [b] : b.t === "qa" ? stepBlocks(b.a) : []));
}
