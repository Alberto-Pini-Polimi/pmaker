// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { exportPresentationHtml } from "../src/adapters/export/html-presentation-export";
import { setLanguage } from "../src/i18n/i18n";
import { createTutorialDocument } from "../src/tutorial/tutorial-document";

describe("guided tour", () => {
  it.each(["en", "fr", "it"] as const)("is complete in %s, with the names of the buttons", (language) => {
    setLanguage(language);
    const tour = createTutorialDocument();
    const slides = tour.manifest.chapters.flatMap((chapter) => chapter.slides);
    expect(slides).toHaveLength(9);
    for (const slide of slides) {
      const html = new TextDecoder().decode(tour.files.find((file) => file.path === slide.file)!.data);
      expect(html).not.toMatch(/undefined|>[^<{]*\{\w+\}/);
      expect(html).toContain("data-pm-block");
    }
  });

  it("exports the speaker notes only when asked", () => {
    setLanguage("en");
    const tour = createTutorialDocument();
    const html = (withNotes?: boolean) => exportPresentationHtml(tour, { scope: { kind: "all" }, labels: { previous: "P", next: "N", fullscreen: "F", controls: "C" }, withNotes }).html;
    expect(html()).not.toContain("These are speaker notes");
    expect(html(true)).toContain("These are speaker notes");
  });
});
