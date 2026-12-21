import type { DeckManifest, SlideReference } from "../model/deck-manifest";

/** What part of the deck goes into an exported file. */
export type ExportScope =
  | { kind: "all" }
  | { kind: "chapter"; chapterId: string }
  /** 1-based slide numbers over the whole deck, both ends included. */
  | { kind: "range"; from: number; to: number };

export interface SelectedSlide {
  slide: SlideReference;
  chapterId: string;
  chapterTitle: string;
  /** 1-based position in the whole deck. */
  deckNumber: number;
}

/**
 * Returns the slides covered by a scope, in deck order. Out-of-range numbers
 * are clamped; a range given backwards is read in deck order.
 */
export function selectSlidesForExport(manifest: DeckManifest, scope: ExportScope): SelectedSlide[] {
  const all: SelectedSlide[] = [];
  for (const chapter of manifest.chapters) {
    for (const slide of chapter.slides) {
      all.push({
        slide,
        chapterId: chapter.id,
        chapterTitle: chapter.title,
        deckNumber: all.length + 1
      });
    }
  }

  if (scope.kind === "all") return all;
  if (scope.kind === "chapter") return all.filter((entry) => entry.chapterId === scope.chapterId);

  if (all.length === 0) return [];
  const clamp = (value: number): number =>
    Math.max(1, Math.min(all.length, Number.isFinite(value) ? Math.round(value) : 1));
  const from = clamp(Math.min(scope.from, scope.to));
  const to = clamp(Math.max(scope.from, scope.to));
  return all.slice(from - 1, to);
}
