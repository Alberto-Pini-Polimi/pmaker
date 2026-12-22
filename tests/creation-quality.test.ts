// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { applyBlockArrangement, checkBlockOnlyChange, readContainerStyles } from "../src/features/slide-blocks/block-edit";
import { buildImprovementPrompt } from "../src/features/ai-prompt/art-direction";
import { insertBlock, nextBlockId, replaceBlock } from "../src/features/slide-blocks/new-block";
import { hasEditBlocks, parseEditBlocks, resolveSlideAnswer } from "../src/features/ai-prompt/edit-blocks";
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

describe("blocks added to a slide", () => {
  const page = `<!doctype html><html><head></head><body><main class="pm-slide"><p data-pm-block="block-1">x</p></main></body></html>`;
  it("inserts only the block, with its CSS scoped to it", () => {
    const id = nextBlockId(page);
    expect(id).toBe("block-2");
    const out = insertBlock(page, "Here:\n```html\n<style>[data-pm-block=\"block-2\"] p { color: red }</style><div data-pm-block=\"block-2\" class=\"a\" style=\"left: 1270px; top: 20px; width: 200px\"><p>Hi</p><script>1</script></div>\n```", id, { width: 1280, height: 720 })!;
    const doc = new DOMParser().parseFromString(out, "text/html");
    const block = doc.querySelector<HTMLElement>('.pm-slide > [data-pm-block="block-2"]')!;
    expect(block.style.position).toBe("absolute");
    expect(block.style.left).toBe("1080px");
    expect(doc.querySelector("script")).toBeNull();
    expect(doc.querySelector("style")!.textContent).toMatch(/@scope \(\[data-pm-block="block-2"\]\) \{\s*(?::scope){4} p \{ color: red \}/);
    expect(doc.querySelector('[data-pm-block="block-1"]')!.outerHTML).toBe('<p data-pm-block="block-1">x</p>');
    expect(insertBlock(page, "Sorry", id, { width: 1280, height: 720 })).toBeUndefined();
  });
  it("deletes an element, and accepts only known container styles", () => {
    expect(applyBlockArrangement(page, "block-1", { translateX: 0, translateY: 0, remove: true })).not.toContain("block-1");
    const styles = readContainerStyles([
      { path: [0], tag: "main", property: "overflow", value: "visible" },
      { path: [0], tag: "main", property: "background", value: "url(x)" }
    ]);
    expect(styles).toHaveLength(1);
    expect(applyBlockArrangement(page, "block-1", { translateX: 5, translateY: 0, styles })).toContain('<main class="pm-slide" style="overflow: visible;">');
  });
});

describe("answers that change a block", () => {
  const page = `<!doctype html><html><head></head><body><main class="pm-slide"><p>Keep</p><ul data-pm-block="list" data-step="2" style="translate: 5px 6px;"><li>Old</li></ul></main></body></html>`;
  it("replace the block alone and keep its position", () => {
    const out = replaceBlock(page, "Sure!\n```css\n[data-pm-block='list'] li { color: red }\n```\n```html\n<ul data-pm-block=\"list\" data-step=\"2\"><li>New</li></ul>\n```\nDone.", "list")!;
    expect(checkBlockOnlyChange(page, out, "list")).toEqual({ ok: true });
    expect(out).toContain('<ul data-pm-block="list" data-step="2" style="translate: 5px 6px;"><li>New</li></ul>');
    expect(out).toContain(":scope li { color: red }");
    expect(replaceBlock(page, '<ul data-pm-block="list"><li>Bare</li></ul>', "list")).toContain("Bare");
    expect(replaceBlock(page, "I cannot do that.", "list")).toBeUndefined();
  });
  it("accept the usual variants of FIND/REPLACE", () => {
    const expected = [{ find: "<li>Old</li>", replace: "<li>New</li>" }];
    expect(parseEditBlocks("```text\n<<<<<<< FIND\n<li>Old</li>\n=======\n<li>New</li>\n>>>>>>> REPLACE\n```")).toEqual(expected);
    expect(parseEditBlocks("<<<< SEARCH\n```html\n<li>Old</li>\n```\n====\n```html\n<li>New</li>\n```\n>>>> REPLACE")).toEqual(expected);
    expect(parseEditBlocks("**FIND**\n```html\n<li>Old</li>\n```\n\n**REPLACE WITH:**\n```html\n<li>New</li>\n```")).toEqual(expected);
    expect(hasEditBlocks(page)).toBe(false);
  });
});
