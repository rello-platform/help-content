/**
 * Two questions about a page as it is drawn, asked by the video recorder's pointer (record-pointer.ts) and by the words a failed
 * step leaves (shoot-core.ts): what holds an element, and whether a person can type there. The answers live once, in the page.
 */

export interface DrawnPage {
  /**
   * `n` and everything that holds it, nearest first, as drawn: a slotted element lies in its slot, what is in a shadow root lies in
   * its host. Everything `parentElement` would name is among them.
   */
  up(n: Element | null): Element[];
  /** Whether `n` is something a person types in, or the box round it: what a page says is one, and what the browser lets them type in. */
  types(n: Element): boolean;
}
export type DrawnWindow = Window & { __helpDrawn?: DrawnPage };

/** Runs in a document, as often as you like. It changes nothing a page can see but this one name on its window. */
export function drawnPage(): void {
  const w = window as DrawnWindow;
  if (w.__helpDrawn) return;
  const drawn: DrawnPage = {
    up(n) {
      const all: Element[] = [];
      for (let at = n; at; at = at.assignedSlot ?? at.parentElement ?? (at.getRootNode() as Partial<ShadowRoot>).host ?? null) all.push(at);
      return all;
    },
    types(n) {
      if (n.matches("textarea, select, [role~='textbox' i], [role~='searchbox' i], [role~='combobox' i], [role~='spinbutton' i]")) return true;
      // isContentEditable knows the attribute and a document in designMode; the style knows what is made so by CSS or an EditContext.
      return (n as HTMLElement).isContentEditable === true || !/^(?:read-only)?$/.test(getComputedStyle(n).getPropertyValue("-webkit-user-modify"));
    },
  };
  Object.defineProperty(w, "__helpDrawn", { value: drawn });
}
