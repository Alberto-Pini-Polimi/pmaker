// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { listReplaceableImages, replaceImageSource } from "../src/core/model/replaceable-images";

const page = (body: string): string => `<!doctype html><html><head></head><body>${body}</body></html>`;
const parse = (html: string): Document => new DOMParser().parseFromString(html, "text/html");
const names = (body: string): string[] => listReplaceableImages(parse(page(body))).map((element) => element.id);

describe("replaceable images", () => {
  it("lists pictures, declared placeholders and drawings in an image frame, in order", () => {
    expect(names(`<img id="a"><svg id="deco"><circle/></svg><svg id="b" data-pm-image="Portrait"><circle/></svg>
      <figure class="pm-image"><svg id="c"><circle/></svg></figure><svg><image id="d" href="x.png"/></svg>
      <div id="e" data-pm-image="Logo"><svg><circle/></svg></div>`)).toEqual(["a", "b", "c", "d", "e"]);
  });
  it("designates one target per picture", () => {
    expect(names(`<div id="frame" data-pm-image="x"><img id="in"></div>
      <figure class="pm-image" id="fig" data-pm-image="y"><svg id="drawing"/></figure>`)).toEqual(["in", "fig"]);
  });
  it("turns a drawn placeholder into an image of the same size", () => {
    const out = replaceImageSource(page(`<svg class="photo" data-step="1" data-pm-image="Portrait of Anna" viewBox="0 0 1 1"><circle/></svg><p>Anna</p>`), 0, "images/anna.jpg", { width: 131.6, height: 132 })!;
    const image = parse(out).querySelector("img")!;
    expect(image.getAttribute("src")).toBe("images/anna.jpg");
    expect(image.className).toBe("photo");
    expect(image.dataset.step).toBe("1");
    expect(image.alt).toBe("Portrait of Anna");
    expect(image.style.width).toBe("132px");
    expect(image.style.objectFit).toBe("cover");
    expect(image.hasAttribute("viewBox")).toBe(false);
    expect(parse(out).querySelector("svg")).toBeNull();
    // Still replaceable, same index.
    expect(replaceImageSource(out, 0, "images/other.jpg")).toContain("images/other.jpg");
  });
  it("fills a declared frame and updates an SVG image", () => {
    const body = `<div class="f" data-pm-image="Logo"><svg><circle/></svg></div><svg><image href="old.png" x="1"/></svg>`;
    const framed = parse(replaceImageSource(page(body), 0, "images/logo.png")!);
    expect(framed.querySelector(".f")!.children).toHaveLength(1);
    expect(framed.querySelector(".f > img")!.getAttribute("src")).toBe("images/logo.png");
    expect(parse(replaceImageSource(page(body), 1, "images/new.png")!).querySelector("image")!.getAttribute("href")).toBe("images/new.png");
    expect(replaceImageSource(page(body), 2, "x.png")).toBeUndefined();
  });
});
