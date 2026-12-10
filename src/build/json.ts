/**
 * Deterministic JSON (platform spec §4.2: the same commit always produces the same bytes): object keys sorted at every
 * depth, arrays kept in order, `undefined` left out, no spaces, one trailing newline.
 */
export function stableStringify(value: unknown): string {
  return `${JSON.stringify(sortKeys(value))}\n`;
}

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value).sort()) {
      const v = (value as Record<string, unknown>)[key];
      if (v !== undefined) out[key] = sortKeys(v);
    }
    return out;
  }
  return value;
}
