// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { listReplaceableImages } from "../src/core/model/replaceable-images";
import { replaceVideoSource, withoutUnusedVideos } from "../src/core/model/slide-videos";
import { textIndexShift } from "../src/adapters/preview/slide-preview-document";
import { applyMotion, readMotionChange } from "../src/features/slide-blocks/block-motion";
import { buildBlockChangePrompt, insertBlock, replaceBlock, uselessAnswer } from "../src/features/slide-blocks/new-block";
import { stepsForPrompt } from "../src/features/slide-blocks/slide-steps";
import { PendingChanges } from "../src/features/slide-blocks/pending-changes";
import { addToBlock } from "../src/features/slide-blocks/block-content";

const slide = (body: string): string => `<!doctype html><html><head></head><body><main class="pm-slide">${body}</main></body></html>`;
const video = { kind: "video", src: "pm-videos/a.mp4", label: "Demo", width: 1920, height: 1080 } as const;
const body = (html: string): string => new DOMParser().parseFromString(html, "text/html").querySelector("main")!.innerHTML;

describe("adding an element to a block", () => {
  it("goes in the selected container, or after the selected text", () => {
    const source = slide(`<div data-pm-block="card"><h3>A</h3><div><p>x</p><p>y</p></div></div>`);
    const text = { kind: "text", text: "<New>" } as const;
    const end = addToBlock(source, "card", text)!;
    expect(end.path).toEqual([2]);
    expect(end.html).toContain("&lt;New&gt;");
    expect(addToBlock(source, "card", text, { path: [1, 0], tag: "p" })!.path).toEqual([1, 1]);
    expect(addToBlock(source, "card", video, { path: [1], tag: "div" })!.path).toEqual([1, 2]);
    expect(addToBlock(source, "card", text, { path: [1], tag: "p" })).toBeUndefined();
  });
  it("adds an item to a list, a layer to a scene, and nothing to a lone title", () => {
    const source = slide(`<ul data-pm-block="list"><li>a</li></ul><h1 data-pm-block="title">T</h1><div data-pm-block="anim-x"><i></i></div>`);
    expect(body(addToBlock(source, "list", { kind: "text", text: "b" })!.html)).toContain("<li>a</li><li>b</li>");
    expect(addToBlock(source, "title", { kind: "text", text: "b" })).toBeUndefined();
    expect(addToBlock(source, "anim-x", video)!.html).toContain("position: absolute");
  });
});

describe("videos", () => {
  it("fill the frame reserved by the AI, then can be replaced", () => {
    const source = slide(`<div data-pm-block="demo" data-pm-video="Demo"><svg data-pm-image="x"></svg></div>`);
    expect(listReplaceableImages(new DOMParser().parseFromString(source, "text/html"))).toHaveLength(0);
    const filled = replaceVideoSource(source, 0, "pm-videos/a.mp4")!;
    expect(body(filled)).toMatch(/^<div data-pm-block="demo" data-pm-video="Demo"><video src="pm-videos\/a\.mp4" controls/);
    expect(body(replaceVideoSource(filled, 0, "pm-videos/b.mp4")!)).toContain('src="pm-videos/b.mp4"');
  });
  it("are saved only while a slide uses them", () => {
    const file = (path: string, text: string) => ({ path, data: new TextEncoder().encode(text) });
    const files = [file("slides/a.html", '<video src="pm-videos/a.mp4">'), file("slides/pm-videos/a.mp4", "A"), file("slides/pm-videos/b.mp4", "B"), file("videos/own.mp4", "C")];
    expect(withoutUnusedVideos(files).map((entry) => entry.path)).toEqual(["slides/a.html", "slides/pm-videos/a.mp4", "videos/own.mp4"]);
  });
});

describe("animations given by hand", () => {
  const source = slide(`<div data-pm-block="card"><h3>A</h3><p>x</p></div>`);
  it("go to the chosen element, with the styles they need, once", () => {
    const once = applyMotion(source, "card", { motion: "rise", step: 2 }, { path: [1], tag: "p" })!;
    expect(body(once)).toContain('<p data-pm-motion="rise" data-step="2">x</p>');
    const twice = applyMotion(once, "card", { motion: "float" })!;
    expect(twice.match(/<style data-pm-motion-css/g)).toHaveLength(1);
    expect(applyMotion(source, "card", { motion: "rise" }, { path: [1], tag: "div" })).toBeUndefined();
  });
  it("leave nothing behind once removed", () => {
    const animated = applyMotion(source, "card", { motion: "zoom", step: 1 })!;
    expect(applyMotion(animated, "card", { motion: null, step: null })!.replace("\n", "")).toBe(source);
  });
  it("accept only known effects", () => {
    expect(readMotionChange("spin", -1)).toEqual({});
    expect(readMotionChange("fade", undefined)).toEqual({ motion: "fade" });
  });
});

describe("numbers of the texts", () => {
  it("follow the elements added while writing", () => {
    const before = slide(`<p>a</p><p>b</p>`);
    expect(textIndexShift(before, before.replace("<p>a</p>", "<p>a<br>c</p>"), 4)).toEqual({ index: 4, last: 4, delta: 1 });
  });
});

describe("the order of appearance", () => {
  const stepped = slide(`<h1 data-pm-block="t">T</h1><p data-pm-block="a" data-step="1">First</p><p data-pm-block="b" data-step="2">Second</p><div data-pm-block="v">V</div>`);
  const size = { width: 1280, height: 720 };
  const answer = (attributes: string): string => "```html\n<div data-pm-block=\"block-1\"" + attributes + "><p>x</p></div>\n```";
  const stepOf = (html: string, id: string): string | null => new DOMParser().parseFromString(html, "text/html").querySelector(`[data-pm-block="${id}"]`)!.getAttribute("data-step");
  it("gives a new block the step the AI chose, or the last one", () => {
    expect(stepOf(insertBlock(stepped, answer(' data-step="1.5"'), "block-1", size)!, "block-1")).toBe("1.5");
    expect(stepOf(insertBlock(stepped, answer(""), "block-1", size)!, "block-1")).toBe("3");
    expect(stepOf(insertBlock(slide("<p>x</p>"), answer(' data-step="1"'), "block-1", size)!, "block-1")).toBeNull();
  });
  it("is kept when the changed block forgets it, and can be given to a block that had none", () => {
    expect(stepOf(replaceBlock(stepped, `<p data-pm-block="b">New</p>`, "b")!, "b")).toBe("2");
    expect(stepOf(replaceBlock(stepped, `<div data-pm-block="v" data-step="2">V</div>`, "v")!, "v")).toBe("2");
  });
  it("is explained in the prompts of a slide that has one", () => {
    const lines = stepsForPrompt(stepped, ["v"], false).join("\n");
    expect(lines).toContain('- data-step="2": [b] Second');
    expect(lines).toContain("visible from the start, before everything else");
    expect(stepsForPrompt(slide("<p>x</p>"), ["v"], false)).toEqual([]);
  });
});

describe("changes to harmonise", () => {
  it("lists the blocks changed by hand, until they are undone or done", () => {
    const before = slide(`<div data-pm-block="a"><p>x</p></div><div data-pm-block="b"><p>y</p></div>`);
    const withText = addToBlock(before, "a", { kind: "text", text: "new" })!.html;
    const changes = new PendingChanges();
    changes.track("s", "a", before);
    expect(changes.list("s", withText)).toEqual([{ blockId: "a", isNew: false }]);
    expect(changes.list("s", before)).toEqual([]);
    changes.track("s", "c", withText);
    const withBlock = insertBlock(withText, `<div data-pm-block="c"><p>z</p></div>`, "c", { width: 1280, height: 720 })!;
    expect(changes.list("s", withBlock)).toEqual([{ blockId: "a", isNew: false }, { blockId: "c", isNew: true }]);
    changes.done("s", "a", withBlock);
    expect(changes.list("s", withBlock)).toEqual([{ blockId: "c", isNew: true }]);
  });
});

describe("answers pasted for a block", () => {
  const slide = `<!doctype html><html><head></head><body><main class="pm-slide"><div data-pm-block="a"><p>One</p></div></main></body></html>`;
  const block = `<div data-pm-block="a"><p>One</p></div>`;

  it("recognises the prompt itself and an unchanged block", () => {
    const prompt = buildBlockChangePrompt({ blocks: [{ blockId: "a", blockHtml: block }], instruction: "x", slideSize: { width: 1280, height: 720 }, slideHtml: slide, layoutConstraints: { reservedAreas: [] } as never });
    expect(uselessAnswer(slide, prompt, ["a"])).toBe("prompt");
    expect(uselessAnswer(slide, "```html\n" + block + "\n```", ["a"])).toBe("same");
    expect(uselessAnswer(slide, block.replace("One", "Two"), ["a"])).toBeUndefined();
    expect(uselessAnswer(slide, `<style>p{color:red}</style>${block}`, ["a"])).toBeUndefined();
  });

  it("accepts a block without its id, and refuses plain text", () => {
    expect(replaceBlock(slide, "<div><p>Two</p></div>", "a")).toContain(`<div data-pm-block="a"><p>Two</p></div>`);
    expect(replaceBlock(slide, "Here is an idea", "a")).toBeUndefined();
  });
});
