// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { applyBlockArrangement } from "../src/features/slide-blocks/block-edit";
import { buildImprovementPrompt } from "../src/features/ai-prompt/art-direction";
import { resolveSlideAnswer } from "../src/features/ai-prompt/edit-blocks";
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

describe("pasted answers", () => {
  it("with notes before the code are still read", () => {
    expect(resolveSlideAnswer(notes + "```html\n" + slide + "\n```", slide)).toBe(slide);
    expect(resolveSlideAnswer(notes + "<<<<<<< FIND\n<h3>A</h3>\n=======\n<h3>B</h3>\n>>>>>>> REPLACE", slide)).toContain("<h3>B</h3>");
    expect(parseContentAnswer(notes + '```json\n{"slides":[{"id":"a","title":"T"}]}\n```', ["a"]).get("a")!.title).toBe("T");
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

describe("full canvas", () => {
  const root = (attributes: string): string => `<!doctype html><html><head></head><body><main class="pm-slide"${attributes}><p>x</p></main></body></html>`;
  const answer = "```html\n" + root("") + "\n```";
  it("is given to redesigned slides, and older slides keep their margin when modified", () => {
    expect(resolveSlideAnswer(answer, root(""), true)).toBe(root(' data-pm-canvas="full"'));
    expect(resolveSlideAnswer(answer, root(""))).toBe(root(""));
    expect(resolveSlideAnswer(answer, root(' data-pm-canvas="full"'))).toBe(root(' data-pm-canvas="full"'));
  });
});

describe("second message", () => {
  it("carries the slide as it is and the measured problems", () => {
    const prompt = buildImprovementPrompt({ title: "T", html: slide, problems: ["Text X leaves the slide."] });
    expect(prompt).toContain(slide);
    expect(prompt).toContain("- Text X leaves the slide.");
    expect(buildImprovementPrompt({ title: "T", html: slide, problems: [] })).not.toContain("measured");
  });
});
