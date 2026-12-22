// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { applyBlockArrangement } from "../src/features/slide-blocks/block-edit";
import { replaceImageSource } from "../src/core/model/replaceable-images";
import { annotationHitRect, buildAnnotationRequest } from "../src/features/slide-annotate/annotation-request";

const slide = `<!doctype html><html><head><style>.a{}</style></head><body><main class="pm-slide"><h1 data-pm-block="title">Hi</h1><div data-pm-block="card" style="color: red">x</div><img src="a.png"><img src="b.png" srcset="b2.png 2x"></main></body></html>`;

describe("phase 7 arrange", () => {
  it("writes translate and size on the block only", () => {
    const out = applyBlockArrangement(slide, "card", { translateX: 12.4, translateY: -30, width: 300 })!;
    const doc = new DOMParser().parseFromString(out, "text/html");
    const card = doc.querySelector<HTMLElement>('[data-pm-block="card"]')!;
    expect(card.style.translate).toBe("12px -30px");
    expect(card.style.width).toBe("300px");
    expect(card.style.color).toBe("red");
    expect(doc.querySelector('[data-pm-block="title"]')!.getAttribute("style")).toBeNull();
  });
  it("reset removes position and size", () => {
    const moved = applyBlockArrangement(slide, "title", { translateX: 5, translateY: 5, width: 100, height: 40 })!;
    const reset = applyBlockArrangement(moved, "title", { translateX: 0, translateY: 0, reset: true })!;
    expect(new DOMParser().parseFromString(reset, "text/html").querySelector('[data-pm-block="title"]')!.hasAttribute("style")).toBe(false);
    expect(applyBlockArrangement(slide, "missing", { translateX: 1, translateY: 1 })).toBeUndefined();
  });
  it("replaces the n-th image", () => {
    const out = replaceImageSource(slide, 1, "images/new.png")!;
    const images = new DOMParser().parseFromString(out, "text/html").querySelectorAll("img");
    expect(images[0].getAttribute("src")).toBe("a.png");
    expect(images[1].getAttribute("src")).toBe("images/new.png");
    expect(images[1].hasAttribute("srcset")).toBe(false);
  });
  it("builds the annotation request with blocks and positions", () => {
    const marks = [
      { id: 1, kind: "note" as const, x: 100, y: 80, w: 0, h: 0, text: "Plus gros" },
      { id: 2, kind: "zone" as const, x: 600, y: 400, w: 300, h: 200, text: "Aligner ces cartes" }
    ];
    expect(annotationHitRect(marks[0])).toEqual({ x: 88, y: 68, w: 24, h: 24 });
    const request = buildAnnotationRequest(marks, [[{ id: "title", html: "<h1>Hi</h1>" }], [{ id: "card", html: "<div>x</div>" }, { id: "title", html: "<h1>Hi</h1>" }]], { width: 1280, height: 720 }, "Ton plus sobre");
    expect(request).toContain('1. point at x=100, y=80 (top left), on block "title":');
    expect(request).toContain('on blocks "card", "title"');
    expect(request).toContain("Ton plus sobre");
    expect(request.match(/\[title\]/g)).toHaveLength(1);
  });
});
