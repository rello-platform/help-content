/**
 * Where a picture's outlines are drawn (prompt 365). The screenshot runner measures the thing a guide marks, edge to
 * edge, and `images/<app>/manifest.json` keeps that measured place. Drawn there, the outline's own border sits on the
 * thing and hides the first letter of tight words. So the build moves every side of a box out, once, as the bundle is
 * made: every guide in every app gets it, no picture is retaken, and the manifest stays the truth.
 *
 * The clearance is in guide pixels, not the picture's: the border is drawn 3 px wide in the guide whatever size the
 * picture is shown at, and a picture taken 1440 px wide is shown at about half that.
 */
import type { HelpImageVariant, HelpMarker } from "../types.js";

/** How wide a step's picture is on a computer: measured in `npm run preview` with rello-ui's article page. */
export const GUIDE_PICTURE_WIDTH = 662;
/**
 * Guide pixels between the marked thing and its outline's outer edge: the 3 px border and a hair of space (about 7.6 px on
 * a page 1440 px wide). Measured over all 106 pictures with a box: 3 to 4 covers the least text. At 6 the outline
 * leaves the thing it marks and runs into the label above a form box (890 square px of text covered, against 388).
 */
export const OUTLINE_CLEARANCE = 3.5;
/** How wide the guide draws the outline's border, in guide pixels; it lies inside the clearance. */
export const OUTLINE_BORDER = 3;
/** Guide pixels left between two outlines that share the space between them. */
export const OUTLINE_SLIT = 2;

interface Side {
  /** Where the side was measured, and how far out it may move, in guide pixels. */
  at: number;
  out: number;
}
interface Box {
  left: Side;
  top: Side;
  right: Side;
  bottom: Side;
}

const round5 = (v: number): number => Math.round(v * 100000) / 100000;

/**
 * Guide pixels: sides nearer than this share one edge (HA-1382). 0.2 + 0.1 is a hair more than 0.3, and the manifest's four
 * places can put a tenth of a pixel between two things that touch.
 */
const SAME_EDGE = 0.1;
const gapOf = (v: number): number => (Math.abs(v) <= SAME_EDGE ? 0 : v);

/** Gives two facing sides, `gap` apart, no more than half of what is left after the slit. */
function share(a: Side, b: Side, gap: number): void {
  const each = Math.max(0, (gap - OUTLINE_SLIT) / 2);
  a.out = Math.min(a.out, each);
  b.out = Math.min(b.out, each);
}

/**
 * The marks as they are drawn on `picture`: each box moved out on every side, kept inside the picture. Two boxes that
 * would touch share the space between them; boxes that already overlap (one inside another) each keep the clearance.
 * A circle marks a point and stays where it is. The given list is not changed.
 */
export function outlinesClearOf(markers: readonly HelpMarker[], picture: Pick<HelpImageVariant, "w" | "h">): HelpMarker[] {
  const width = GUIDE_PICTURE_WIDTH;
  const height = (GUIDE_PICTURE_WIDTH * picture.h) / picture.w;
  const side = (at: number): Side => ({ at, out: OUTLINE_CLEARANCE });
  const boxes = markers.map((m): Box | null =>
    m.kind === "box" && m.w !== undefined && m.h !== undefined
      ? { left: side(m.x * width), top: side(m.y * height), right: side((m.x + m.w) * width), bottom: side((m.y + m.h) * height) }
      : null,
  );
  boxes.forEach((a, i) => {
    if (!a) return;
    for (const b of boxes.slice(i + 1)) {
      if (!b) continue;
      const [l, r] = a.left.at <= b.left.at ? [a, b] : [b, a];
      const [t, d] = a.top.at <= b.top.at ? [a, b] : [b, a];
      const across = gapOf(r.left.at - l.right.at);
      const down = gapOf(d.top.at - t.bottom.at);
      // Apart on one axis is apart: the wider gap is the one to keep. Neither: they overlap already.
      if (across >= down && across >= 0) share(l.right, r.left, across);
      else if (down >= 0) share(t.bottom, d.top, down);
    }
  });
  return markers.map((m, i) => {
    const b = boxes[i];
    if (!b) return { ...m };
    const x = round5(Math.max(0, (b.left.at - b.left.out) / width));
    const y = round5(Math.max(0, (b.top.at - b.top.out) / height));
    const right = round5(Math.min(1, (b.right.at + b.right.out) / width));
    const bottom = round5(Math.min(1, (b.bottom.at + b.bottom.out) / height));
    return { ...m, x, y, w: round5(right - x), h: round5(bottom - y) };
  });
}
