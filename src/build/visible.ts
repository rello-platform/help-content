/**
 * The text a reader sees in compiled help output, for the brand and banned-word scans (platform spec §4.2 step 4; HA-42).
 *
 * The scan reads the compiled blocks, not the Markdown nodes they came from: every string in the output is visible
 * unless its key is in HIDDEN_KEYS. So a new inline or block kind, or a new field on one, is scanned without anyone
 * listing it here; only a key a reader never sees has to be named, and naming one wrongly hides text in plain sight
 * of this file.
 *
 * - An inline's own words (`v`, `c`) run on into its neighbours' with no break, as the reader sees them:
 *   `Ral**lyroo**` reads "Rallyroo", and so does a term or article link whose custom label is "Rallyroo".
 * - Every other field (a step's title, a figure's caption, a link's address) is scanned as its own string, never put
 *   into the run it sits in: `[Ral](https://…)lyroo` reads "Rallyroo", and the address is checked on its own (HA-46).
 * - The compiler marks each block, step and list item it emits as a unit with its source line (`markUnit`). A unit is
 *   scanned on its own and stands as a word break inside its parent, so the refusal names that unit's line, and words
 *   from two paragraphs never run together.
 */

/** Keys whose string values a reader never sees: kinds, ids, slugs, the glossary term a label points at, goTo. */
export const HIDDEN_KEYS: ReadonlySet<string> = new Set(["t", "id", "kind", "slug", "term", "imageId", "shotId", "goTo", "external"]);

/** An inline's own words: they run on into the text beside it. */
const RUN_KEYS: ReadonlySet<string> = new Set(["v", "c"]);

const BREAK = "\n";

const unitLines = new WeakMap<object, number | null>();

/** Marks `o` (a compiled block, step or list item) as a scan unit whose refusals name `line`. Returns `o`. */
export function markUnit<T extends object>(o: T, line: number | null): T {
  unitLines.set(o, line);
  return o;
}

/** One string to scan: a unit's run, or one of its other fields. */
export interface VisibleUnit {
  text: string;
  line: number | null;
}

/**
 * The rendered text of `root` and of every unit inside it: each unit's run, then each of its other fields, every one
 * with the unit's line. A unit with no line of its own takes its parent's. Strings with no visible text are left out.
 */
export function visibleUnits(root: object, line: number | null): VisibleUnit[] {
  const out: VisibleUnit[] = [];
  const pending: object[] = [root];
  const lines = new Map<object, number | null>([[root, line]]);
  while (pending.length > 0) {
    const unit = pending.shift();
    if (unit === undefined) break;
    const own = lines.get(unit) ?? null;
    const fields: string[] = [];
    const run = render(unit, unit, fields, (child) => {
      lines.set(child, unitLines.get(child) ?? own);
      pending.push(child);
    });
    for (const text of [run, ...fields]) if (text.trim() !== "") out.push({ text, line: own });
  }
  return out;
}

/**
 * The run `v` reads as. A field outside RUN_KEYS (a link's address, a step's title) goes to `fields` as its own string
 * and adds nothing to the run, so the words on either side of it still join.
 */
function render(v: unknown, self: object, fields: string[], onUnit: (o: object) => void): string {
  if (typeof v === "string") return v;
  if (typeof v !== "object" || v === null) return ""; // numbers and booleans are not words
  if (v !== self && unitLines.has(v)) {
    onUnit(v);
    return BREAK;
  }
  if (Array.isArray(v)) return v.map((x) => render(x, self, fields, onUnit)).join("");
  let run = "";
  for (const [k, x] of Object.entries(v)) {
    if (HIDDEN_KEYS.has(k)) continue;
    if (RUN_KEYS.has(k)) run += render(x, self, fields, onUnit);
    else fields.push(render(x, self, fields, onUnit));
  }
  return run;
}
