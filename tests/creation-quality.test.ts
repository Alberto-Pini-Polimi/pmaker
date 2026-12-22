// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { applyBlockArrangement } from "../src/features/slide-blocks/block-edit";
import { resolveSlideAnswer } from "../src/features/ai-prompt/edit-blocks";
import { buildAiPrompt, type AiPromptContext, type AiPromptOptions } from "../src/features/ai-prompt/prompt-builder";
import { withDeepThinking } from "../src/features/ai-prompt/deep-thinking";
import { parseContentAnswer } from "../src/features/three-step/creation-prompts";

const slide = `<!doctype html><html><head><title>t</title></head><body><div data-pm-block="card"><h3>A</h3><div><p>x</p><img src="a.png"></div></div></body></html>`;
const notes = "WORKING NOTES\nCompared three layouts, kept the timeline.\n\n";

describe("arranging an element inside a block", () => {
  it("moves only that element, and refuses a stale path", () => {
    const out = applyBlockArrangement(slide, "card", { translateX: 8, translateY: -4 }, { path: [1, 1], tag: "img" })!;
    const doc = new DOMParser().parseFromString(out, "text/html");
    expect(doc.querySelector("img")!.style.translate).toBe("8px -4px");
    expect(doc.querySelectorAll("[style]")).toHaveLength(1);
    expect(applyBlockArrangement(slide, "card", { translateX: 1, translateY: 1 }, { path: [1, 0], tag: "img" })).toBeUndefined();
    expect(applyBlockArrangement(slide, "card", { translateX: 1, translateY: 1 }, { path: [4, 0], tag: "p" })).toBeUndefined();
  });
});

describe("copied prompts", () => {
  it("adds the working method after the prompt", () => {
    const prompt = withDeepThinking("BASE", "slide");
    expect(prompt.startsWith("BASE\n")).toBe(true);
    expect(prompt).toContain("WORKING NOTES");
    expect(prompt).toContain("```html");
  });
  it("answers with working notes are still read", () => {
    expect(resolveSlideAnswer(notes + "```html\n" + slide + "\n```", slide)).toBe(slide);
    expect(resolveSlideAnswer(notes + "<<<<<<< FIND\n<h3>A</h3>\n=======\n<h3>B</h3>\n>>>>>>> REPLACE", slide)).toContain("<h3>B</h3>");
    expect(parseContentAnswer(notes + '```json\n{"slides":[{"id":"a","title":"T"}]}\n```', ["a"]).get("a")!.title).toBe("T");
  });
});

describe("slide prompt", () => {
  const context = (styleSystem?: string): AiPromptContext => ({
    slideId: "a", deckTitle: "Deck", chapterTitle: "One", slideTitle: "Two", slidePosition: 2, totalSlides: 3,
    slideSize: { width: 1280, height: 720 }, currentSlideHtml: slide, currentSlideStylesheets: [],
    styleReferences: [{ title: "Neighbour", html: "<style>.old { font-size: 9px }</style><div data-pm-block=\"steps\"></div>", source: "x", stylesheets: [] } as unknown as AiPromptContext["styleReferences"][number]],
    layoutConstraints: { reservedAreas: [{ overlayType: "slide-counter", safeArea: { x: 1148.6, y: 646.2, width: 121, height: 68 } }] } as unknown as AiPromptContext["layoutConstraints"],
    styleSystem
  });
  const options = (operation: AiPromptOptions["operation"]): AiPromptOptions => ({
    operation, request: "MY REQUEST", language: "auto", theme: "match", composition: "auto", animation: { level: 2, steps: true }, useDeckStyleReferences: true
  } as unknown as AiPromptOptions);

  it("describes the neighbours without copying their code when the deck has a style system", () => {
    const prompt = buildAiPrompt(options("replace"), context("DECK STYLE SYSTEM"));
    expect(prompt).not.toContain("font-size: 9px");
    expect(prompt).toContain("- Neighbour: blocks steps");
    expect(prompt).toContain("- slide-counter: x 1148–1270, y 646–715");
    expect(prompt).toContain("grid-template-rows: auto minmax(0, 1fr)");
    expect(prompt.indexOf("LAYOUT —")).toBeLessThan(prompt.indexOf("MY REQUEST"));
  });
  it("keeps the neighbours' code for an imported deck without a style system", () => {
    expect(buildAiPrompt(options("replace"), context())).toContain("font-size: 9px");
  });
  it("gives no ready-made frame when an existing slide is only modified", () => {
    const prompt = buildAiPrompt(options("modify"), context("DECK STYLE SYSTEM"));
    expect(prompt).not.toContain("Start from this frame");
    expect(prompt).toContain("CURRENT SLIDE HTML");
  });
});

describe("blanket position rules", () => {
  it("lose their specificity, other rules are untouched", () => {
    const page = (css: string): string => `<!doctype html><html><head><style>${css}</style></head><body><p>x</p></body></html>`;
    const css = ".scene { position: absolute; }\n/* steps */\n[data-step] { position: relative; z-index: 4; }\n[data-step].a { position: relative; }\n[data-step] { color: red; }";
    const out = resolveSlideAnswer("```html\n" + page(css) + "\n```", "");
    expect(out).toBe(page(css.replace("[data-step] { position", ":where([data-step]) { position")));
  });
});
