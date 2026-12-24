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
import { drawnPage, type DrawnWindow } from "./drawn-page.js";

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
/** What the browser itself makes work, and what holds a page of its own. (`*|href`: a link in a drawing may have its address in another namespace.) */
const NATIVE = "a[*|href], area[href], button, input, select, textarea, summary, audio[controls], video[controls], iframe, frame, embed, object";
/** What a page says a person can work. */
const ROLES = ["button", "link", "checkbox", "switch", "radio", "tab", "option", "menuitem", "menuitemcheckbox", "menuitemradio", "treeitem", "combobox", "textbox", "searchbox", "spinbutton", "slider", "scrollbar"] as const;
export const GUARD_ARGS = { marks: MARKS, native: NATIVE, roles: ROLES };

type PressEvent = "pointerdown" | "mousedown" | "pointerup" | "mouseup" | "click";
/** The press being made, in one document. */
interface PressNow {
  /** The target, or null in a document the target isn't in. */
  el: Element | null;
  /** The target and all that held it when the press started. */
  held: Element[];
  reached: boolean;
  clicked: boolean;
  /** The name of what would have got the press, or part of it, in place of the target. */
  stopped: string | null;
  /** What of the press was stopped, when the page has heard the part before it. */
  part: "it" | "its release" | "its click" | null;
}
/** What the recorder keeps in each document: the one rule for what a press may meet, and what the press being made has met. */
interface PressGuard {
  up(n: Element | null): Element[];
  /** Whether the page set a handler of its own for `type` on `n` (`onclick`, …). React sets one wherever it is given an onClick. */
  handles(n: Element, type: PressEvent): boolean;
  /**
   * Whether a person can work `n` by itself. `later`: the release or the click that is on its way there, after the page has changed.
   * Then only what works by that alone counts, and what held the target from the start isn't another control for having a handler.
   */
  works(n: Element, held: readonly Element[], later?: PressEvent): boolean;
  /** What a press on `hit` works: the target (its own label works it, and a label that is the target has a field of its own), another control, or nothing. */
  met(el: Element | null, hit: Element | null, held: readonly Element[], later?: PressEvent): "target" | "other" | "nothing";
  nameOf(hit: Element | null): string;
  /**
   * A release on its way to another control. A list that opens on the press may lie under the pointer when the button comes up. Radix's
   * Select then calls that release off (preventDefault, in a listener on the document), so that a quick press opens the list and picks
   * nothing. So the document hears the release, and it is stopped right below it: no control hears it, whatever the page says. The step
   * fails unless the page has called it off.
   */
  release(e: Event, now: PressNow, name: string): void;
  /** The name of what `hit` is in place of `el`; null when a press there is a press of `el`. */
  over(el: Element, hit: Element | null): string | null;
  /** Null when no press is being made. */
  now: PressNow | null;
  start(el: Element | null): void;
  hears: boolean;
  listen(): void;
  heard(e: Event): void;
}
type Guarded = Window & { __helpPress?: PressGuard };

/**
 * Runs in every document, before its own scripts (so it hears a press first), and does nothing until a press is being made.
 * A press that meets something else than the target is stopped here: the page never hears of it. One that meets the target is
 * let through untouched. Only real input is looked at, never an event the page makes itself.
 *
 * The page may change under a press. So its release and its click are looked at as well, and neither gets to another control. When
 * one would, the step fails; with one exception, a release the page itself calls off (`release` below).
 */
export function guardPresses({ marks, native, roles }: { marks: readonly string[]; native: string; roles: readonly string[] }): void {
  const w = window as Guarded & DrawnWindow;
  if (w.__helpPress) {
    w.__helpPress.listen();
    return;
  }
  const PRESS: readonly PressEvent[] = ["pointerdown", "mousedown", "pointerup", "mouseup", "click"];
  // No named function in here, only methods written as methods: tsx's keepNames would wrap one in a __name() the page doesn't have.
  const guard: PressGuard = {
    now: null,
    up(n) {
      return w.__helpDrawn?.up(n) ?? [];
    },
    handles(n, type) {
      return typeof (n as unknown as Record<string, unknown>)[`on${type}`] === "function";
    },
    works(n, held, later) {
      const focus = parseInt(n.getAttribute("tabindex") ?? "", 10); // the property says 0 for a link with no address
      if (n.matches(native) || focus >= 0 || (n instanceof HTMLLabelElement && n.control !== null)) return true;
      if ((n.getAttribute("role") ?? "").toLowerCase().split(/\s+/).some((r) => roles.includes(r))) return true;
      if (later) return guard.handles(n, later) && !held.includes(n);
      const drawn = w.__helpDrawn;
      return focus < 0 || n.shadowRoot?.delegatesFocus === true || PRESS.some((t) => guard.handles(n, t)) || (drawn !== undefined && drawn.types(n) && !drawn.up(n).slice(1).some(drawn.types));
    },
    met(el, hit, held, later) {
      const own: (Element | null)[] = el ? [el, ...((el as HTMLInputElement).labels ?? []), el instanceof HTMLLabelElement ? el.control : null] : [];
      // Going up from what is under the pointer, the target has to come before any control that isn't the target.
      const first = guard.up(hit).find((n) => own.includes(n) || guard.works(n, held, later));
      return !first ? "nothing" : own.includes(first) ? "target" : "other";
    },
    nameOf(hit) {
      if (!hit) return "nothing (the pointer is outside the view)";
      const named = guard.up(hit).flatMap((n) => {
        const mark = marks.find((m) => n.getAttribute(m));
        return mark ? [{ n, name: `<${n.tagName.toLowerCase()} ${mark}="${n.getAttribute(mark) ?? ""}">` }] : [];
      })[0];
      const tag = `<${hit.tagName.toLowerCase()}>`;
      return !named ? tag : named.n === hit ? named.name : `${tag} in ${named.name}`;
    },
    release(e, now, name) {
      now.stopped = name;
      now.part = "its release";
      document.documentElement.addEventListener(
        e.type,
        (x) => {
          if (x !== e) return;
          x.stopImmediatePropagation();
          if (!x.defaultPrevented) return;
          now.stopped = null;
          now.part = null;
        },
        { capture: true, once: true },
      );
    },
    start(el) {
      guard.now = { el, held: guard.up(el), reached: false, clicked: false, stopped: null, part: null };
    },
    hears: false,
    listen() {
      // A page that writes itself anew (document.open) loses its listeners and keeps its window. There, a listener of the page's own on
      // the window comes before this one and hears the whole of a wrong press, to the click; nothing on the page itself does.
      guard.hears = false;
      window.dispatchEvent(new Event("help-press-ping"));
      if (!guard.hears) for (const type of ["help-press-ping", ...PRESS]) window.addEventListener(type, guard.heard, true);
    },
    heard(e) {
      if (e.type === "help-press-ping") guard.hears = true;
      const now = guard.now;
      if (!now || !e.isTrusted) return;
      const type = e.type as PressEvent;
      const hit = e.composedPath()[0];
      const at = hit instanceof Element ? hit : null;
      if (now.stopped === null) {
        if (type === "pointerdown" || type === "mousedown") {
          if (now.el && guard.met(now.el, at, now.held) === "target") now.reached = true;
          else {
            now.stopped = guard.nameOf(at);
            now.part = now.reached ? "it" : null;
          }
        } else if (type !== "click" || !now.clicked) {
          now.clicked = type === "click"; // a label's press makes a second click, on its field
          // The page may have drawn itself anew under the press (a list that opens): the rest of it then goes to what lies there now, or to
          // what holds both. That is the page's own affair, unless it would work another control.
          if (guard.met(now.el, at, now.held, type) === "other") {
            if (type !== "click") return guard.release(e, now, guard.nameOf(at));
            now.stopped = guard.nameOf(at);
            now.part = "its click";
          }
        }
      }
      if (now.stopped === null) return;
      e.stopImmediatePropagation();
      if (type !== "pointerdown") e.preventDefault(); // a refused pointerdown sends no mousedown, whose own refusal keeps the focus away
    },
    over(el, hit) {
      return guard.met(el, hit, []) === "target" ? null : guard.nameOf(hit);
    },
  };
  Object.defineProperty(w, "__helpPress", { value: guard });
  guard.listen();
}
/** Makes a document ready to be looked at and pressed in; again and again does no harm. */
async function watchIn(doc: Frame): Promise<void> {
  await doc.evaluate(drawnPage);
  await doc.evaluate(guardPresses, GUARD_ARGS);
}

interface Look {
  /** What is there in place of `el`; null when a press there is a press of `el`. */
  over: string | null;
  /** The point inside `el`, when that is an iframe. */
  inside: Point;
}

/** Runs in the page, on the target or on an iframe round it. The pointer the recorder draws takes no press, so it is never what is found. */
function lookAt(el: Element, at: Point): Look {
  let hit = document.elementFromPoint(at.x, at.y);
  while (hit?.shadowRoot) {
    const deeper = hit.shadowRoot.elementFromPoint(at.x, at.y);
    if (!deeper || deeper === hit) break;
    hit = deeper;
  }
  // Words put straight into a custom element are found as that element, though they are drawn in its slot, and a press there goes to the slot.
  for (const n of hit?.childNodes ?? []) {
    if (!(n instanceof Text) || !n.assignedSlot) continue;
    const words = document.createRange();
    words.selectNodeContents(n);
    if ([...words.getClientRects()].some((r) => at.x >= r.left && at.x <= r.right && at.y >= r.top && at.y <= r.bottom)) {
      hit = n.assignedSlot;
      break;
    }
  }
  const box = el.getBoundingClientRect();
  const style = getComputedStyle(el);
  const wide = (el as HTMLElement).offsetWidth || box.width;
  const high = (el as HTMLElement).offsetHeight || box.height;
  const inside = {
    x: (at.x - box.left) * (wide / box.width) - el.clientLeft - parseFloat(style.paddingLeft),
    y: (at.y - box.top) * (high / box.height) - el.clientTop - parseFloat(style.paddingTop),
  };
  const guard = (window as Guarded).__helpPress;
  return { over: guard ? guard.over(el, hit) : "a page that can't be looked at", inside };
}

async function look(doc: Frame, el: ElementHandle<Element>, at: Point): Promise<Look> {
  await watchIn(doc);
  return el.evaluate(lookAt, at);
}

const saidBy = (err: unknown): string => (err instanceof Error ? err.message.split("\n")[0]! : String(err));
export const letGo = async (handles: ElementHandle<Element>[]): Promise<void> => {
  for (const h of handles) await h.dispose().catch((err: unknown) => console.error(`[record] releasing an element failed: ${saidBy(err)}`));
};

/**
 * What a press at `at` would meet in place of the target, or null when it would meet the target, something inside it that is no
 * control of its own, or the target's own label. For a target in an iframe, each iframe on the way down has to be what lies there first.
 */
export async function insteadOf(handle: ElementHandle<Element>, at: Point): Promise<string | null> {
  const boxes: { el: ElementHandle<Element>; doc: Frame }[] = [];
  try {
    const own = await handle.ownerFrame();
    if (!own) return "nothing (the target is gone)";
    for (let f: Frame = own, up = f.parentFrame(); up; f = up, up = f.parentFrame()) boxes.unshift({ el: (await f.frameElement()) as ElementHandle<Element>, doc: up });
    let here = at;
    for (const box of boxes) {
      const seen = await look(box.doc, box.el, here);
      if (seen.over !== null) return seen.over;
      here = seen.inside;
    }
    return (await look(own, handle, here)).over;
  } finally {
    await letGo(boxes.map((b) => b.el));
  }
}

/** The page went away under the read: the press was let through and did that. */
const goneUnder = (err: unknown): boolean => /context was destroyed|frame (?:was|has been) detached|navigat/i.test(saidBy(err));

type Met = Pick<PressNow, "reached" | "stopped" | "part"> | null;
/** What the press being made has met in one document; null when a new page has taken its place. */
const metIn = (doc: Frame): Promise<Met> =>
  doc
    .evaluate(() => {
      const now = (window as Guarded).__helpPress?.now;
      return now ? { reached: now.reached, stopped: now.stopped, part: now.part } : null;
    })
    .catch((err: unknown) => {
      if (goneUnder(err)) return null;
      throw err;
    });

/**
 * Presses where the pointer is, without moving it once more (Playwright's own click moves it first, and a page may change under
 * that move). What was wrong with it, or null when the target got the press. What the browser hands the press to is looked at in
 * the page, in every document of it, before the page hears of it. `handle` is the very element that was looked at with insteadOf: if the
 * page takes it away in between, the press is stopped, and nothing is waited for.
 */
export async function pressOnly(page: Page, handle: ElementHandle<Element>): Promise<string | null> {
  const docs = page.frames();
  const own = await handle.ownerFrame();
  const wrong = async (): Promise<string | null> => {
    const all = await Promise.all(docs.map(async (doc) => ({ doc, met: await metIn(doc) })));
    const stopped = all.find((x) => x.met !== null && x.met.stopped !== null)?.met;
    if (stopped) return stopped.part ? `the press was stopped halfway: ${stopped.part} would have gone to ${stopped.stopped}, not the target` : `nothing was pressed: ${stopped.stopped} got the press, not the target`;
    const there = all.find((x) => x.doc === own)?.met;
    return there && !there.reached ? "the press never got to the target" : null;
  };
  try {
    if (!own) return "nothing was pressed: the target is gone";
    for (const doc of docs) {
      try {
        await watchIn(doc);
        if (doc !== own) await doc.evaluate(() => (window as Guarded).__helpPress?.start(null));
      } catch (err) {
        if (doc === own) throw err;
        console.error(`[record] a frame can't be watched during the press: ${saidBy(err)}`);
      }
    }
    await handle.evaluate((el) => (window as Guarded).__helpPress?.start(el));
    await page.mouse.down();
    let atOnce: string | null = null;
    try {
      atOnce = await wrong();
    } finally {
      await page.mouse.up();
    }
    return atOnce ?? (await wrong());
  } finally {
    for (const doc of docs) {
      await doc.evaluate(() => void Object.assign((window as Guarded).__helpPress ?? {}, { now: null })).catch((err: unknown) => {
        if (!goneUnder(err)) console.error(`[record] a frame can't be let go after the press: ${saidBy(err)}`);
      });
    }
  }
}

/** Runs in the page: what has the focus, and whether a person types in it. */
function focusIn(marks: readonly string[]): { el: Element | null; field: boolean; name: string } {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  if (!el || el === document.body || el === document.documentElement) return { el: null, field: false, name: "nothing" };
  const mark = marks.find((m) => el.getAttribute(m));
  // :read-write leaves out a field that is read-only or switched off: a person can't type there.
  const typed = el instanceof HTMLInputElement ? !/^(?:button|submit|reset|image|checkbox|radio|file|color|range|hidden)$/.test(el.type) && el.matches(":read-write") : el instanceof HTMLTextAreaElement ? el.matches(":read-write") : (el as HTMLElement).isContentEditable;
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
