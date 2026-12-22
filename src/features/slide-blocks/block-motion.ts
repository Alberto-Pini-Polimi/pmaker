import motionCss from "../../slide-runtime/motion.css?raw";
import { findElement, type InnerElement } from "./block-edit";

/** Animations offered on an element, written as data-pm-motion on the element. */
export const MOTIONS = ["none", "fade", "rise", "left", "right", "zoom", "float", "pulse"] as const;
export type Motion = (typeof MOTIONS)[number];
export { motionCss };

export interface MotionChange {
  /** null gives the element back its own animation, if it has one. */
  motion?: Motion | null;
  /** Click that reveals the element (data-step); null keeps it always visible. */
  step?: number | null;
}

export function readMotionChange(motion: unknown, step: unknown): MotionChange {
  const change: MotionChange = {};
  if (motion === null || MOTIONS.includes(motion as Motion)) change.motion = motion as Motion | null;
  if (step === null || (typeof step === "number" && Number.isFinite(step) && step > 0)) change.step = step;
  return change;
}

/** Animates an element of the slide. Returns undefined when it is not found. */
export function applyMotion(source: string, blockId: string, change: MotionChange, inner?: InnerElement): string | undefined {
  const parsed = new DOMParser().parseFromString(source, "text/html");
  const element = findElement(parsed, blockId, inner);
  if (!element) return undefined;
  if (change.motion !== undefined) setOrRemove(element, "data-pm-motion", change.motion);
  if (change.step !== undefined) setOrRemove(element, "data-step", change.step === null ? null : String(change.step));
  // The slide carries the animations it uses, so that it stays self-contained.
  // At the end of the body: the elements before it keep their numbers.
  parsed.querySelectorAll("style[data-pm-motion-css]").forEach((style) => style.remove());
  if (parsed.querySelector("[data-pm-motion]")) {
    const style = parsed.createElement("style");
    style.setAttribute("data-pm-motion-css", "");
    style.textContent = "\n" + motionCss.replace(/\r/g, "");
    parsed.body.append(style);
  }
  return "<!doctype html>\n" + parsed.documentElement.outerHTML;
}

function setOrRemove(element: Element, name: string, value: string | null): void {
  if (value === null) element.removeAttribute(name);
  else element.setAttribute(name, value);
}
