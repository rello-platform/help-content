/**
 * What the video recorder's pointer looks at before it acts (prompt 469): where a target stands once it stands still, what
 * lies under the pointer just before a press, and which field a key would go to. It reads the page and changes nothing.
 *
 * Why: a page may move while the pointer is on its way. Rallyroo's side menu is wide under the pointer and narrows when the
 * pointer leaves it, so a tab measured from the menu stands 112 px further left when the pointer arrives, and the press
 * landed on the tab beside it. That press looks right in the film.
 *
 * Whatever is under the pointer is named by its tag and its mark or id, never by its words: the name goes into a message,
 * and the words may be a figure the masks cover.
 */
import type { ElementHandle, Frame, Locator, Page } from "playwright";

export interface Point {
  x: number;
  y: number;
}

/** A target stands still when it has been in one place this long: longer than a menu waits before it narrows. */
const STILL_MS = 250;
const STILL_POLL_MS = 50;
/** How long a target gets to come to a stop (a smooth scroll, a menu that opens). */
const STILL_LIMIT_MS = 4_000;

/** Two places a viewer can't tell apart. */
export const samePlace = (a: Point, b: Point): boolean => Math.abs(a.x - b.x) <= 1 && Math.abs(a.y - b.y) <= 1;

/**
 * The middle of the target, in the page's own pixels (an iframe's offset counted in), once it stands still in the view. The
 * target is looked up again at every reading, so one the page draws anew is measured where the new one is. The reason, when
 * it doesn't come to a stop.
 */
export async function stillCentre(page: Page, target: Locator): Promise<Point | { never: string }> {
  await target.waitFor({ state: "visible" });
  const deadline = Date.now() + STILL_LIMIT_MS;
  let at: Point | null = null;
  let since = 0;
  for (;;) {
    // Playwright waits here for two pictures in a row that agree, so an endless move ends in its own time-out: not still.
    const inView = await target.scrollIntoViewIfNeeded({ timeout: Math.max(1, deadline - Date.now()) }).then(
      () => true,
      (err: unknown) => {
        if (err instanceof Error && err.name === "TimeoutError") return false;
        throw err;
      },
    );
    const box = inView ? await target.boundingBox() : null;
    const now = box ? { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) } : null;
    if (now !== null && at !== null && samePlace(now, at)) {
      if (Date.now() - since >= STILL_MS) return now;
    } else {
      at = now;
      since = Date.now();
    }
    if (Date.now() >= deadline) return { never: `the target never held still in ${STILL_LIMIT_MS / 1000} s${at ? `; it was last at ${at.x}, ${at.y}` : ""}` };
    await page.waitForTimeout(STILL_POLL_MS);
  }
}

/** What an element is called in a message, nearest mark first. */
const MARKS = ["data-guide", "data-help", "data-testid", "id", "role"] as const;
/** Pressing one of these inside a label works it, not the label's own field. */
const WORKS_ITSELF = "a[href], button, input, select, textarea, summary, [role='button'], [role='link'], [role='checkbox'], [role='switch'], [role='tab']";

interface Look {
  /** What is there in place of `el`; null when it is `el`, something inside it, or its own label. */
  over: string | null;
  /** The point inside `el`, when that is an iframe. */
  inside: Point;
}

/** Runs in the page, on the target or on an iframe round it. The pointer the recorder draws takes no press, so it is never what is found. */
function lookAt(el: Element, { at, marks, worksItself }: { at: Point; marks: readonly string[]; worksItself: string }): Look {
  let hit = document.elementFromPoint(at.x, at.y);
  while (hit?.shadowRoot) {
    const deeper = hit.shadowRoot.elementFromPoint(at.x, at.y);
    if (!deeper || deeper === hit) break;
    hit = deeper;
  }
  const box = el.getBoundingClientRect();
  const style = getComputedStyle(el);
  const wide = (el as HTMLElement).offsetWidth || box.width;
  const high = (el as HTMLElement).offsetHeight || box.height;
  const inside = {
    x: (at.x - box.left) * (wide / box.width) - el.clientLeft - parseFloat(style.paddingLeft),
    y: (at.y - box.top) * (high / box.height) - el.clientTop - parseFloat(style.paddingTop),
  };
  const up: Element[] = [];
  for (let n: Element | null = hit; n; n = n.parentElement ?? ((n.getRootNode() as Partial<ShadowRoot>).host ?? null)) up.push(n);
  if (up.includes(el)) return { over: null, inside };
  // Its own label: a press there works the field, unless the press meets something in the label that works by itself.
  const labels = [...((el as HTMLInputElement).labels ?? [])];
  const first = up.find((n) => labels.includes(n as HTMLLabelElement) || n.matches(worksItself));
  if (first && labels.includes(first as HTMLLabelElement)) return { over: null, inside };
  if (!hit) return { over: "nothing (the pointer is outside the view)", inside };
  const named = up.flatMap((n) => {
    const mark = marks.find((m) => n.getAttribute(m));
    return mark ? [{ n, name: `<${n.tagName.toLowerCase()} ${mark}="${n.getAttribute(mark) ?? ""}">` }] : [];
  })[0];
  const tag = `<${hit.tagName.toLowerCase()}>`;
  return { over: !named ? tag : named.n === hit ? named.name : `${tag} in ${named.name}`, inside };
}

async function look(el: ElementHandle<Element>, at: Point): Promise<Look> {
  return el.evaluate(lookAt, { at, marks: MARKS, worksItself: WORKS_ITSELF });
}

/**
 * What a press at `at` would meet in place of the target, or null when it would meet the target, something inside it, or the
 * target's own label. For a target in an iframe, each iframe on the way down has to be what lies there first.
 */
export async function insteadOf(target: Locator, at: Point): Promise<string | null> {
  const handle = (await target.elementHandle()) as ElementHandle<Element>;
  const boxes: ElementHandle<Element>[] = [];
  try {
    for (let f: Frame | null = await handle.ownerFrame(); f?.parentFrame(); f = f.parentFrame()) boxes.unshift((await f.frameElement()) as ElementHandle<Element>);
    let here = at;
    for (const box of boxes) {
      const seen = await look(box, here);
      if (seen.over !== null) return seen.over;
      here = seen.inside;
    }
    return (await look(handle, here)).over;
  } finally {
    for (const h of [handle, ...boxes]) await h.dispose().catch((err: unknown) => console.error(`[record] releasing an element failed: ${err instanceof Error ? err.message : String(err)}`));
  }
}

/** Runs in the page: what has the focus, and whether a person types in it. */
function focusIn(marks: readonly string[]): { el: Element | null; field: boolean; name: string } {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  if (!el || el === document.body || el === document.documentElement) return { el: null, field: false, name: "nothing" };
  const mark = marks.find((m) => el.getAttribute(m));
  const typed = el instanceof HTMLInputElement ? !/^(?:button|submit|reset|image|checkbox|radio|file|color|range|hidden)$/.test(el.type) : el instanceof HTMLTextAreaElement || (el as HTMLElement).isContentEditable;
  return { el, field: typed, name: `<${el.tagName.toLowerCase()}${mark ? ` ${mark}="${el.getAttribute(mark) ?? ""}"` : ""}>` };
}

/** What has the focus in place of a field a person types in, or null when such a field has it. Looks into the iframe that has it. */
export async function focusElsewhere(page: Page): Promise<string | null> {
  let doc: Frame = page.mainFrame();
  for (;;) {
    const found = await doc.evaluateHandle(focusIn, MARKS);
    try {
      const el = (await found.getProperty("el")).asElement();
      const inner = el ? await el.contentFrame() : null;
      if (inner) {
        doc = inner;
        continue;
      }
      const { field, name } = await found.evaluate((x) => ({ field: x.field, name: x.name }));
      return field ? null : name;
    } finally {
      await found.dispose().catch((err: unknown) => console.error(`[record] releasing the focus failed: ${err instanceof Error ? err.message : String(err)}`));
    }
  }
}
