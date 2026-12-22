import type { PmakerDocument } from "./pmaker-document";

/**
 * Content written during the 3-step creation (structure → content → design).
 * Stored in the .pmaker as pmaker/content.json, next to the slides. Once a
 * slide is designed, its HTML is the reference; this content only feeds the
 * speaker notes and targeted updates of the design.
 */
export const DECK_CONTENT_FILE = "pmaker/content.json";

export type SlideContentStage = "outline" | "content" | "design";

export interface SlideContentFields {
  title: string;
  /** Key points shown on the slide, in reading order. */
  points: string[];
  /** Figures, dates or facts the slide must show exactly. */
  data: string[];
  /** Speaker notes (not shown on the slide). */
  notes: string;
}

export interface SlideContent extends SlideContentFields {
  /** One-line intent of the slide, from the structure step. */
  brief: string;
  stage: SlideContentStage;
  /** Content used for the current design, to detect later changes. */
  designedFrom?: SlideContentFields;
}

export interface DeckContent {
  version: 1;
  /** Text pasted at the structure step. */
  sourceText: string;
  slides: Record<string, SlideContent>;
}

export function createEmptyDeckContent(): DeckContent {
  return { version: 1, sourceText: "", slides: {} };
}

/** Reads the content file; a missing or damaged file gives an empty content. */
export function readDeckContent(document: PmakerDocument): DeckContent {
  const file = document.files.find((entry) => entry.path === DECK_CONTENT_FILE);
  if (!file) return createEmptyDeckContent();
  try {
    return sanitizeDeckContent(JSON.parse(new TextDecoder().decode(file.data)));
  } catch {
    return createEmptyDeckContent();
  }
}

/** Writes the content file, dropping entries of slides that no longer exist. */
export function writeDeckContent(document: PmakerDocument, content: DeckContent): void {
  const slideIds = new Set(document.manifest.chapters.flatMap((chapter) => chapter.slides.map((slide) => slide.id)));
  const slides: Record<string, SlideContent> = {};
  for (const [id, value] of Object.entries(content.slides)) {
    if (slideIds.has(id)) slides[id] = value;
  }
  const kept: DeckContent = { version: 1, sourceText: content.sourceText, slides };
  const data = new TextEncoder().encode(JSON.stringify(kept, null, 2));
  const existing = document.files.find((entry) => entry.path === DECK_CONTENT_FILE);
  if (!kept.sourceText && Object.keys(slides).length === 0) {
    if (existing) document.files.splice(document.files.indexOf(existing), 1);
    return;
  }
  if (existing) existing.data = data;
  else document.files.push({ path: DECK_CONTENT_FILE, data });
}

export function contentFields(content: SlideContentFields): SlideContentFields {
  return { title: content.title, points: [...content.points], data: [...content.data], notes: content.notes };
}

/** True when what the slide shows is unchanged (speaker notes are not shown, so they do not count). */
export function sameContentFields(left: SlideContentFields, right: SlideContentFields): boolean {
  const shown = (content: SlideContentFields) => JSON.stringify({ ...contentFields(content), notes: "" });
  return shown(left) === shown(right);
}

function sanitizeDeckContent(value: unknown): DeckContent {
  const content = createEmptyDeckContent();
  if (!value || typeof value !== "object") return content;
  const record = value as Record<string, unknown>;
  if (typeof record.sourceText === "string") content.sourceText = record.sourceText;
  const slides = record.slides;
  if (slides && typeof slides === "object") {
    for (const [id, raw] of Object.entries(slides as Record<string, unknown>)) {
      const slide = sanitizeSlideContent(raw);
      if (slide) content.slides[id] = slide;
    }
  }
  return content;
}

function sanitizeSlideContent(value: unknown): SlideContent | undefined {
  if (!value || typeof value !== "object") return undefined;
  const record = value as Record<string, unknown>;
  const fields = sanitizeFields(record);
  const stage: SlideContentStage = record.stage === "design" || record.stage === "content" ? record.stage : "outline";
  const slide: SlideContent = {
    ...fields,
    brief: typeof record.brief === "string" ? record.brief : "",
    stage
  };
  if (record.designedFrom && typeof record.designedFrom === "object") {
    slide.designedFrom = sanitizeFields(record.designedFrom as Record<string, unknown>);
  }
  return slide;
}

function sanitizeFields(record: Record<string, unknown>): SlideContentFields {
  return {
    title: typeof record.title === "string" ? record.title : "",
    points: stringList(record.points),
    data: stringList(record.data),
    notes: typeof record.notes === "string" ? record.notes : ""
  };
}

function stringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}
