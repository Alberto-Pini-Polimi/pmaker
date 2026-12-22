/**
 * Local overlays = the blocks of a slide (elements with data-pm-block="id").
 * Helpers to ask the AI to change one block only, and to check that its
 * answer left the rest of the slide untouched.
 */

export interface SlideBlock {
  id: string;
  html: string;
}

export function listSlideBlocks(html: string): SlideBlock[] {
  const parsed = new DOMParser().parseFromString(html, "text/html");
  return Array.from(parsed.querySelectorAll<HTMLElement>("[data-pm-block]")).map((element) => ({
    id: element.getAttribute("data-pm-block") ?? "",
    html: element.outerHTML
  })).filter((block) => block.id);
}

export function findSlideBlock(html: string, blockId: string): SlideBlock | undefined {
  return listSlideBlocks(html).find((block) => block.id === blockId);
}

/** The request text sent to the AI (inside the normal slide prompt). */
export function buildBlockRequest(blockId: string, blockHtml: string, instruction: string): string {
  return [
    `Change ONLY the block data-pm-block="${blockId}". Leave every other element of the slide exactly as it is.`,
    "Keep the data-pm-block attribute on the block. Stay inside its current area so nothing else moves, and keep using the deck's component classes and style variables.",
    "If the change needs CSS, scope new rules to [data-pm-block=\"" + blockId + "\"] in the slide's <style>.",
    "",
    "Current block:",
    blockHtml,
    "",
    "What to change:",
    instruction.trim()
  ].join("\n");
}

export type BlockChangeCheck =
  | { ok: true }
  | { ok: false; reason: "missing-block" | "outside-changed" };

/**
 * True when only the block (and style rules in <head>) changed. Text outside
 * the block, other blocks and the slide structure must be identical.
 */
export function checkBlockOnlyChange(before: string, after: string, blockId: string): BlockChangeCheck {
  const oldDocument = new DOMParser().parseFromString(before, "text/html");
  const newDocument = new DOMParser().parseFromString(after, "text/html");
  const selector = `[data-pm-block="${cssEscape(blockId)}"]`;
  const oldBlock = oldDocument.querySelector(selector);
  const newBlock = newDocument.querySelector(selector);
  if (!oldBlock || !newBlock) return { ok: false, reason: "missing-block" };
  oldBlock.replaceWith(oldDocument.createComment("pm-block"));
  newBlock.replaceWith(newDocument.createComment("pm-block"));
  return normalize(oldDocument.body.innerHTML) === normalize(newDocument.body.innerHTML)
    ? { ok: true }
    : { ok: false, reason: "outside-changed" };
}

function normalize(html: string): string {
  return html.replace(/\s+/g, " ").replace(/>\s+</g, "><").trim();
}

function cssEscape(value: string): string {
  return value.replace(/["\\]/g, "\\$&");
}

export interface BlockArrangement {
  translateX: number;
  translateY: number;
  width?: number;
  height?: number;
  /** Remove the position and size set by hand. */
  reset?: boolean;
}

/**
 * Writes a block's position (CSS translate) and size into the slide source.
 * Returns undefined when the block is not found.
 */
export function applyBlockArrangement(source: string, blockId: string, change: BlockArrangement): string | undefined {
  const parsed = new DOMParser().parseFromString(source, "text/html");
  const block = parsed.querySelector<HTMLElement>(`[data-pm-block="${cssEscape(blockId)}"]`);
  if (!block) return undefined;
  if (change.reset) {
    block.style.removeProperty("translate");
    block.style.removeProperty("width");
    block.style.removeProperty("height");
  } else {
    const x = Math.round(change.translateX);
    const y = Math.round(change.translateY);
    if (x || y) block.style.setProperty("translate", `${x}px ${y}px`);
    else block.style.removeProperty("translate");
    if (change.width !== undefined && change.width > 0) block.style.setProperty("width", `${Math.round(change.width)}px`);
    if (change.height !== undefined && change.height > 0) block.style.setProperty("height", `${Math.round(change.height)}px`);
  }
  if (!block.getAttribute("style")?.trim()) block.removeAttribute("style");
  return "<!doctype html>\n" + parsed.documentElement.outerHTML;
}

/** Points the n-th <img> of the slide to a new file. */
export function replaceImageSource(source: string, imageIndex: number, src: string): string | undefined {
  const parsed = new DOMParser().parseFromString(source, "text/html");
  const image = parsed.querySelectorAll("img")[imageIndex];
  if (!image) return undefined;
  image.setAttribute("src", src);
  image.removeAttribute("srcset");
  return "<!doctype html>\n" + parsed.documentElement.outerHTML;
}
