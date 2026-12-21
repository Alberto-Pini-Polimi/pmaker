// @vitest-environment jsdom
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { FflateArchiveCodec } from "../src/adapters/archive/fflate-archive-codec";
import { exportPresentationHtml } from "../src/adapters/export/html-presentation-export";
import { selectSlidesForExport } from "../src/core/use-cases/export-selection";

const labels = { previous: "Previous", next: "Next", fullscreen: "Full screen", controls: "Controls" };

function loadLuca() {
  const bytes = new Uint8Array(readFileSync(resolve(__dirname, "../examples/luca-agency-meeting.pmaker")));
  return new FflateArchiveCodec().decode(bytes);
}

describe("HTML export", () => {
  it("exports the whole Luca deck as one self-contained file", () => {
    const document = loadLuca();
    const total = document.manifest.chapters.reduce((sum, chapter) => sum + chapter.slides.length, 0);
    const result = exportPresentationHtml(document, { scope: { kind: "all" }, labels, language: "en" });

    expect(result.slideCount).toBe(total);
    expect(result.missingSlides).toEqual([]);
    expect(result.html.startsWith("<!doctype html>")).toBe(true);
    // The player data block must not be closed early by slide markup.
    const dataBlock = result.html.slice(result.html.indexOf('id="pm-deck">'));
    expect(dataBlock.indexOf("</script>")).toBeGreaterThan(0);
    expect(dataBlock.slice(0, dataBlock.indexOf("</script>"))).not.toContain("<");
    // No archive-relative file is left behind.
    const deck = JSON.parse(dataBlock.slice("id=\"pm-deck\">".length, dataBlock.indexOf("</script>")));
    for (const slide of deck.slides) {
      expect(slide.html).not.toMatch(/(?:src|href)="(?!data:|https?:|#|mailto:)[^"]+\.(?:css|js|png|jpe?g|svg|webp)"/i);
      expect(slide.html).toContain("data-pmaker-player-bridge");
    }

    if (process.env.PMAKER_EXPORT_OUT) {
      mkdirSync(process.env.PMAKER_EXPORT_OUT, { recursive: true });
      writeFileSync(`${process.env.PMAKER_EXPORT_OUT}/luca.html`, result.html);
    }
  });

  it("exports one chapter or a range of slides", () => {
    const document = loadLuca();
    const chapter = document.manifest.chapters[1]!;
    const byChapter = exportPresentationHtml(document, { scope: { kind: "chapter", chapterId: chapter.id }, labels });
    expect(byChapter.slideCount).toBe(chapter.slides.length);

    const range = selectSlidesForExport(document.manifest, { kind: "range", from: 5, to: 2 });
    expect(range.map((entry) => entry.deckNumber)).toEqual([2, 3, 4, 5]);
    expect(selectSlidesForExport(document.manifest, { kind: "range", from: -3, to: 1 })).toHaveLength(1);
  });
});
