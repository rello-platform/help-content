/**
 * Prompt 479: a slider in a video (Zoom, in the window that crops a photo), moved as a person moves it: the pointer takes the knob, drags it
 * and lets go. The page hears the same presses and the same `input` events as from a hand. Only the browser's own slider, lying down.
 */
import type { Locator } from "playwright";
import type { Point } from "./record-pointer.js";

/** How wide the browser draws the knob. On a page that draws its own, the pointer still lands on it, and the value is read as it goes. */
const KNOB = 16;

export interface Slider {
  min: number;
  max: number;
  value: number;
}

/** The slider as it is, or why it can't be put on `to`. */
export async function readSlider(target: Locator, to: number): Promise<Slider> {
  const read = await target.evaluate((el, wanted): Slider | string => {
    if (!(el instanceof HTMLInputElement) || el.type !== "range") return "it is not a slider the browser draws (<input type=\"range\">)";
    if (el.matches(":disabled")) return "the slider is switched off";
    const style = getComputedStyle(el);
    if (style.writingMode !== "horizontal-tb" || style.direction !== "ltr") return "the slider doesn't run from left to right";
    const min = el.min === "" ? 0 : Number(el.min);
    const max = el.max === "" ? 100 : Number(el.max);
    if (!(wanted >= min && wanted <= max)) return `the slider goes from ${min} to ${max}`;
    const step = el.step === "any" ? 0 : Number(el.step) || 1;
    const steps = step === 0 ? 0 : (wanted - min) / step;
    if (Math.abs(steps - Math.round(steps)) > 1e-6) return `the slider goes by ${step} from ${min}`;
    return { min, max, value: el.valueAsNumber };
  }, to);
  if (typeof read === "string") throw new Error(read);
  return read;
}

export const onValue = (s: Slider, to: number): boolean => Math.abs(s.value - to) < 1e-6;

/** Where the knob is, in the page's own pixels, when the slider is on `value` (left out: on what it is on now); null while it is nowhere. */
export async function knobAt(target: Locator, to: number, value?: number): Promise<Point | null> {
  const box = await target.boundingBox();
  if (!box) return null;
  const s = await readSlider(target, to);
  const share = s.max === s.min ? 0 : ((value ?? s.value) - s.min) / (s.max - s.min);
  return { x: Math.round(box.x + KNOB / 2 + share * (box.width - KNOB)), y: Math.round(box.y + box.height / 2) };
}
