import type { PmakerDocument } from "./pmaker-document";
import { readDeckContent, writeDeckContent } from "./deck-content";

/**
 * Speaker notes. Slides made with "Create in 3 steps" keep their notes in the
 * content file (written at the Content step); other slides use pmaker/notes.json.
 */
export const SLIDE_NOTES_FILE = "pmaker/notes.json";

function readNotesFile(document: PmakerDocument): Record<string, string> {
  const file = document.files.find((entry) => entry.path === SLIDE_NOTES_FILE);
  if (!file) return {};
  try {
    const value: unknown = JSON.parse(new TextDecoder().decode(file.data));
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    const notes: Record<string, string> = {};
    for (const [id, text] of Object.entries(value as Record<string, unknown>)) {
      if (typeof text === "string") notes[id] = text;
    }
    return notes;
  } catch {
    return {};
  }
}

export function readSlideNotes(document: PmakerDocument, slideId: string): string {
  const content = readDeckContent(document).slides[slideId];
  if (content) return content.notes;
  return readNotesFile(document)[slideId] ?? "";
}

/** Notes of every slide, by slide id (empty notes left out). */
export function readAllSlideNotes(document: PmakerDocument): Record<string, string> {
  const result: Record<string, string> = { ...readNotesFile(document) };
  for (const [id, entry] of Object.entries(readDeckContent(document).slides)) {
    result[id] = entry.notes;
  }
  for (const id of Object.keys(result)) if (!result[id]!.trim()) delete result[id];
  return result;
}

export function writeSlideNotes(document: PmakerDocument, slideId: string, text: string): void {
  const value = text.slice(0, 20_000);
  const content = readDeckContent(document);
  const entry = content.slides[slideId];
  if (entry) {
    entry.notes = value;
    writeDeckContent(document, content);
    return;
  }
  const notes = readNotesFile(document);
  if (value.trim()) notes[slideId] = value;
  else delete notes[slideId];
  const data = new TextEncoder().encode(JSON.stringify(notes, null, 2));
  const existing = document.files.find((file) => file.path === SLIDE_NOTES_FILE);
  if (existing) existing.data = data;
  else document.files.push({ path: SLIDE_NOTES_FILE, data });
}
