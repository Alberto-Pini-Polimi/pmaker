import { createVideo } from "../../core/model/slide-videos";
import type { InnerElement } from "./block-edit";
import { listSlideSteps } from "./slide-steps";

/** What "+ Add" puts in a block. Media sizes are the natural ones of the file. */
export type BlockContent =
  | { kind: "text"; text: string }
  | { kind: "image" | "video"; src: string; label: string; width: number; height: number };

/** Elements that can hold others; a text, a picture or a drawing cannot. */
const CONTAINERS = /^(div|section|article|aside|main|header|footer|figure|nav|li|td|th|blockquote|ul|ol)$/;

/**
 * Adds an element to a block: in the selected container, or right after the
 * selected text or picture. In an animated scene, whose parts are layers, the
 * element is one more layer. Returns the new source and where the element is,
 * or undefined when the block cannot hold one (a lone title, a drawing…).
 */
export function addToBlock(source: string, blockId: string, content: BlockContent, inner?: InnerElement): { html: string; path: number[] } | undefined {
  const parsed = new DOMParser().parseFromString(source, "text/html");
  const block = [...parsed.querySelectorAll("[data-pm-block]")].find((element) => element.getAttribute("data-pm-block") === blockId);
  if (!block) return undefined;
  let selected: Element = block;
  for (const index of inner?.path ?? []) {
    const child = selected.children[index];
    if (!child) return undefined;
    selected = child;
  }
  if (inner && selected.localName !== inner.tag) return undefined;

  let container: Element = selected;
  let after: Element | undefined;
  while (!CONTAINERS.test(container.localName) || (container !== block && !container.children.length)) {
    if (container === block) return undefined;
    after = container;
    container = container.parentElement!;
  }

  let element: HTMLElement = createElement(parsed, content);
  if (/^anim-/.test(blockId) && container === block) {
    element.style.position = "absolute";
    element.style.left = "24px";
    element.style.top = "24px";
    element.style.zIndex = "60";
  }
  if (/^[uo]l$/.test(container.localName)) {
    const item = parsed.createElement("li");
    if (content.kind === "text") item.textContent = content.text;
    else item.append(element);
    element = item;
  }
  // Beside parts revealed click by click, it comes with the last of them.
  const step = container.closest("[data-step]") ? undefined : listSlideSteps(container).pop();
  if (step) element.setAttribute("data-step", String(step.value));
  if (after) after.after(element);
  else container.append(element);

  const path: number[] = [];
  for (let node: Element = element; node !== block; node = node.parentElement!) {
    path.unshift(Array.prototype.indexOf.call(node.parentElement!.children, node));
  }
  return { html: "<!doctype html>\n" + parsed.documentElement.outerHTML, path };
}

function createElement(parsed: Document, content: BlockContent): HTMLElement {
  if (content.kind === "text") {
    const text = parsed.createElement("p");
    text.className = "pm-text";
    text.textContent = content.text;
    return text;
  }
  let media: HTMLElement;
  if (content.kind === "video") {
    media = createVideo(parsed, content.src);
    media.setAttribute("aria-label", content.label);
  } else {
    media = parsed.createElement("img");
    media.setAttribute("src", content.src);
    media.setAttribute("alt", content.label);
  }
  const ratio = content.width > 0 && content.height > 0 ? content.width / content.height : 16 / 9;
  // At most 320 × 240 px: large enough to be seen, small enough to be placed.
  const width = Math.round(Math.min(320, content.width || 320, 240 * ratio));
  media.setAttribute("style", `display: block; width: ${width}px; max-width: 100%; aspect-ratio: ${Number(ratio.toFixed(4))}; margin: 12px 0 0; object-fit: ${content.kind === "video" ? "contain" : "cover"}; border-radius: var(--pm-radius, 12px);`);
  return media;
}
