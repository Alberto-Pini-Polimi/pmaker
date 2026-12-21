import {
  contentFields,
  readDeckContent,
  sameContentFields,
  writeDeckContent,
  type DeckContent,
  type SlideContent,
  type SlideContentFields
} from "../../core/model/deck-content";
import type { SlideReference } from "../../core/model/deck-manifest";
import type { PmakerDocument } from "../../core/model/pmaker-document";
import { createChapter, createSlide, deleteChapter } from "../../core/use-cases/deck-structure";
import { renderDraftSlideHtml } from "./draft-slide";
import type { OutlineChapter } from "./outline";

/** Document operations of the 3-step creation. Each one leaves content.json in sync. */

export interface CreationSlide {
  slide: SlideReference;
  chapterTitle: string;
  content: SlideContent;
  /** The content changed after the design was made: the design can be updated. */
  outdated: boolean;
}

/** Slides that belong to the 3-step creation, in deck order. */
export function listCreationSlides(document: PmakerDocument, content = readDeckContent(document)): CreationSlide[] {
  return document.manifest.chapters.flatMap((chapter) =>
    chapter.slides.flatMap((slide) => {
      const entry = content.slides[slide.id];
      if (!entry) return [];
      return [{
        slide,
        chapterTitle: chapter.title,
        content: entry,
        outdated: entry.stage === "design" && Boolean(entry.designedFrom) && !sameContentFields(entry, entry.designedFrom!)
      }];
    })
  );
}

/**
 * Creates one chapter per outline chapter and one draft slide per outline
 * slide, after the existing ones, or instead of them when `replace` is set.
 */
export function createSlidesFromOutline(
  document: PmakerDocument,
  outline: OutlineChapter[],
  options: { replace: boolean; language: string | undefined; sourceText: string }
): string[] {
  const content = readDeckContent(document);
  if (options.replace) {
    for (const chapter of [...document.manifest.chapters]) deleteChapter(document, chapter.id);
    content.slides = {};
  }
  content.sourceText = options.sourceText;
  const created: string[] = [];
  for (const outlineChapter of outline) {
    const chapter = createChapter(document.manifest, outlineChapter.title);
    for (const outlineSlide of outlineChapter.slides) {
      const slide = createSlide(document, chapter.id);
      slide.title = outlineSlide.title;
      const entry: SlideContent = { title: outlineSlide.title, points: [], data: [], notes: "", brief: outlineSlide.brief, stage: "outline" };
      content.slides[slide.id] = entry;
      writeSlideHtml(document, slide, renderDraftSlideHtml(entry, options.language, document.manifest.slideSize));
      created.push(slide.id);
    }
  }
  writeDeckContent(document, content);
  return created;
}

/**
 * Saves edited content for a slide. A draft slide is redrawn; a designed
 * slide keeps its HTML (it is the reference) and becomes "to update".
 */
export function setSlideContent(
  document: PmakerDocument,
  slideId: string,
  fields: SlideContentFields,
  language: string | undefined,
  content: DeckContent = readDeckContent(document)
): void {
  const entry = content.slides[slideId];
  const slide = findSlideReference(document, slideId);
  if (!entry || !slide) return;
  Object.assign(entry, contentFields(fields));
  if (entry.stage === "outline" && (fields.points.length || fields.notes)) entry.stage = "content";
  if (fields.title.trim()) slide.title = fields.title.trim();
  if (entry.stage !== "design") {
    writeSlideHtml(document, slide, renderDraftSlideHtml(entry, language, document.manifest.slideSize));
  }
  writeDeckContent(document, content);
}

/** Records a designed slide: its HTML becomes the reference. */
export function applySlideDesign(document: PmakerDocument, slideId: string, html: string): boolean {
  const content = readDeckContent(document);
  const entry = content.slides[slideId];
  const slide = findSlideReference(document, slideId);
  if (!slide) return false;
  writeSlideHtml(document, slide, html);
  if (entry) {
    entry.stage = "design";
    entry.designedFrom = contentFields(entry);
    writeDeckContent(document, content);
  }
  return true;
}

/**
 * Copies the current HTML of several slides to backups/<stamp>/ inside the
 * .pmaker before a modification of several slides. Returns the folder.
 */
export function backupSlides(document: PmakerDocument, slideIds: string[], now = new Date()): string | undefined {
  const slides = slideIds.map((id) => findSlideReference(document, id)).filter((slide): slide is SlideReference => Boolean(slide));
  if (slides.length === 0) return undefined;
  const pad = (value: number) => String(value).padStart(2, "0");
  const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const folder = `backups/${stamp}`;
  for (const slide of slides) {
    const file = document.files.find((entry) => entry.path === slide.file);
    if (!file) continue;
    const path = `${folder}/${slide.file}`;
    if (!document.files.some((entry) => entry.path === path)) {
      document.files.push({ path, data: file.data.slice() });
    }
  }
  return folder;
}

export function readSlideHtml(document: PmakerDocument, slideId: string): string | undefined {
  const slide = findSlideReference(document, slideId);
  const file = slide ? document.files.find((entry) => entry.path === slide.file) : undefined;
  return file ? new TextDecoder().decode(file.data) : undefined;
}

export function findSlideReference(document: PmakerDocument, slideId: string): SlideReference | undefined {
  for (const chapter of document.manifest.chapters) {
    const slide = chapter.slides.find((item) => item.id === slideId);
    if (slide) return slide;
  }
  return undefined;
}

function writeSlideHtml(document: PmakerDocument, slide: SlideReference, html: string): void {
  const data = new TextEncoder().encode(html);
  const file = document.files.find((entry) => entry.path === slide.file);
  if (file) file.data = data;
  else document.files.push({ path: slide.file, data });
}
