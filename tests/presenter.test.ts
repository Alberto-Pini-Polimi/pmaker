// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { FflateArchiveCodec } from "../src/adapters/archive/fflate-archive-codec";
import { exportPresentationHtml } from "../src/adapters/export/html-presentation-export";
import { readAllSlideNotes, readSlideNotes, writeSlideNotes } from "../src/core/model/slide-notes";
import { readDeckContent, sameContentFields, writeDeckContent } from "../src/core/model/deck-content";

function loadLuca() {
  return new FflateArchiveCodec().decode(new Uint8Array(readFileSync(resolve(__dirname, "../examples/luca-agency-meeting.pmaker"))));
}

describe("speaker notes and presenter view", () => {
  it("stores notes per slide, in the content file for 3-step slides", () => {
    const document = loadLuca();
    const [first, second] = document.manifest.chapters[0].slides;
    const content = readDeckContent(document);
    content.slides[second.id] = { title: "T", points: [], data: [], notes: "old", brief: "", stage: "design" };
    writeDeckContent(document, content);

    writeSlideNotes(document, first.id, "Hello everyone");
    writeSlideNotes(document, second.id, "From the content step");
    expect(readSlideNotes(document, first.id)).toBe("Hello everyone");
    expect(readDeckContent(document).slides[second.id].notes).toBe("From the content step");
    expect(readAllSlideNotes(document)).toEqual({ [first.id]: "Hello everyone", [second.id]: "From the content step" });

    const reopened = new FflateArchiveCodec().decode(new FflateArchiveCodec().encode(document));
    expect(readSlideNotes(reopened, first.id)).toBe("Hello everyone");
  });

  it("does not mark a design as outdated when only the notes change", () => {
    const base = { title: "T", points: ["a"], data: [], notes: "x" };
    expect(sameContentFields(base, { ...base, notes: "y" })).toBe(true);
    expect(sameContentFields(base, { ...base, points: ["b"] })).toBe(false);
  });

  it("exports notes, presenters, the presenter view and the overview in the single HTML file", () => {
    const document = loadLuca();
    const slide = document.manifest.chapters[0].slides[0];
    writeSlideNotes(document, slide.id, "Say hi </script>");
    const result = exportPresentationHtml(document, { withNotes: true, scope: { kind: "all" }, labels: { previous: "P", next: "N", fullscreen: "F", controls: "C" } });
    const start = result.html.indexOf('id="pm-deck">') + 'id="pm-deck">'.length;
    const block = result.html.slice(start, result.html.indexOf("</script>", start));
    const deck = JSON.parse(block);
    expect(deck.slides[0].notes).toBe("Say hi </script>");
    expect(deck.presenterSource).toContain("presenter view");
    expect(deck.labels.presenterView).toBe("Presenter view (P)");
    expect(result.html).toContain('id="pm-presenter"');
    expect(result.html).toContain('id="pm-grid"');
  });
});
