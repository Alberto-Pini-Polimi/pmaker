// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { listReplaceableImages } from "../src/core/model/replaceable-images";
import { replaceVideoSource, withoutUnusedVideos } from "../src/core/model/slide-videos";
import { textIndexShift } from "../src/adapters/preview/slide-preview-document";
import { applyMotion, readMotionChange } from "../src/features/slide-blocks/block-motion";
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
