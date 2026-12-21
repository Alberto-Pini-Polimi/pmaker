// @vitest-environment jsdom
import { mkdirSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { exportPresentationHtml } from "../src/adapters/export/html-presentation-export";
import { createEmptyPmakerDocument } from "../src/core/use-cases/create-empty-pmaker-document";

const labels = { previous: "Previous", next: "Next", fullscreen: "Full screen", controls: "Controls" };

const stepSlide = `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{width:1280px;height:720px;margin:0;font:32px sans-serif}
</style></head><body><main>
<h1>Three pillars</h1>
<p data-step="1" id="a">First</p>
<p data-step="2" id="b">Second</p>
<p data-step="3" id="c">Third</p>
</main></body></html>`;

function stepDeck() {
  const document = createEmptyPmakerDocument("Steps");
  const chapter = document.manifest.chapters[0]!;
  chapter.slides.push(
    { id: "slide-steps", file: "slides/steps.html", title: "Steps" },
    { id: "slide-end", file: "slides/end.html", title: "End" }
  );
  document.files.push(
    { path: "slides/steps.html", data: new TextEncoder().encode(stepSlide) },
    { path: "slides/end.html", data: new TextEncoder().encode("<!doctype html><html><body><h1>End</h1></body></html>") }
  );
  return document;
}

describe("native data-step runtime", () => {
  it("is injected into every exported slide", () => {
    const result = exportPresentationHtml(stepDeck(), { scope: { kind: "all" }, labels, language: "en" });
    expect(result.slideCount).toBe(3);
    const dataBlock = result.html.slice(result.html.indexOf('id="pm-deck">') + 'id="pm-deck">'.length);
    const deck = JSON.parse(dataBlock.slice(0, dataBlock.indexOf("</script>")));
    for (const slide of deck.slides) expect(slide.html).toContain("data-pmaker-steps");
    if (process.env.PMAKER_EXPORT_OUT) {
      mkdirSync(process.env.PMAKER_EXPORT_OUT, { recursive: true });
      writeFileSync(`${process.env.PMAKER_EXPORT_OUT}/steps.html`, result.html);
    }
  });
});
