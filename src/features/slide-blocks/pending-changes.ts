import { findSlideBlock } from "./block-edit";

/**
 * Blocks changed by hand and not harmonised yet, per slide. A block counts as
 * long as its elements differ from those it had: undoing the change is enough
 * to remove it from the list.
 */
export class PendingChanges {
  private readonly slides = new Map<string, Map<string, string | undefined>>();

  /** To call with the slide as it was before the change. */
  track(slideId: string, blockId: string, htmlBefore: string): void {
    const blocks = this.slides.get(slideId) ?? new Map<string, string | undefined>();
    if (!blocks.has(blockId)) blocks.set(blockId, shapeOf(htmlBefore, blockId));
    this.slides.set(slideId, blocks);
  }

  done(slideId: string, blockId: string): void {
    this.slides.get(slideId)?.delete(blockId);
  }

  ignore(slideId: string): void {
    this.slides.delete(slideId);
  }

  /** Blocks to harmonise, in the order they were changed. */
  list(slideId: string, html: string): Array<{ blockId: string; isNew: boolean }> {
    return [...this.slides.get(slideId) ?? []].filter(([blockId, before]) => {
      const now = shapeOf(html, blockId);
      return now !== undefined && now !== before;
    }).map(([blockId, before]) => ({ blockId, isNew: before === undefined }));
  }

  has(slideId: string): boolean {
    return Boolean(this.slides.get(slideId)?.size);
  }
}

/** The elements of a block, without their texts nor their styles; undefined when it does not exist. */
function shapeOf(html: string, blockId: string): string | undefined {
  const block = findSlideBlock(html, blockId);
  if (!block) return undefined;
  const template = document.createElement("template");
  template.innerHTML = block.html;
  return [...template.content.querySelectorAll("*")].map((element) => element.localName + (element.getAttribute("src") ?? "")).join(" ");
}
