/**
 * The images a person can replace from the editor ("Replace image" chip).
 *
 * - every <img> and every SVG <image>;
 * - every element the AI declares with data-pm-image="what goes here":
 *   a placeholder (drawn SVG, empty frame…) waiting for a real picture;
 * - an <svg> placed directly in the theme's image frame (.pm-image), so
 *   slides made before data-pm-image existed also work.
 *
 * The preview and the slide source are parsed separately: both use this
 * list, in the same order, so an index designates the same image in each.
 */
export const REPLACEABLE_IMAGE_ATTRIBUTE = "data-pm-image";

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
const XLINK_NAMESPACE = "http://www.w3.org/1999/xlink";

export interface ImageSize {
  width: number;
  height: number;
}

export function listReplaceableImages(parsed: Document): Element[] {
  const candidates = Array.from(parsed.body.querySelectorAll(`img, image, .pm-image > svg, [${REPLACEABLE_IMAGE_ATTRIBUTE}]`))
    .filter((element) => isPicture(element) || !element.parentElement || element.parentElement.namespaceURI !== SVG_NAMESPACE);
  const kept: Element[] = [];
  for (const element of candidates) {
    if (isPicture(element)) {
      kept.push(element);
      continue;
    }
    // A frame that already holds a real picture: the picture is the target.
    if (element.querySelector("img, image") || element.closest("[data-pm-video]")) continue;
    // A drawing inside a declared placeholder: the placeholder is the target.
    if (kept.some((other) => other.contains(element))) continue;
    kept.push(element);
  }
  return kept;
}

/**
 * Puts a new file in the n-th replaceable image of the slide. A drawn
 * placeholder becomes an <img> of the same size (as measured in the preview).
 */
export function replaceImageSource(source: string, imageIndex: number, src: string, size?: ImageSize): string | undefined {
  const parsed = new DOMParser().parseFromString(source, "text/html");
  const target = listReplaceableImages(parsed)[imageIndex];
  if (!target) return undefined;
  const tag = target.localName;
  if (tag === "img") {
    target.setAttribute("src", src);
    target.removeAttribute("srcset");
  } else if (tag === "image") {
    target.setAttribute("href", src);
    target.removeAttributeNS(XLINK_NAMESPACE, "href");
  } else if (tag === "svg") {
    target.replaceWith(imageFromDrawing(parsed, target, src, size));
  } else {
    target.replaceChildren(imageFillingFrame(parsed, target, src));
  }
  return "<!doctype html>\n" + parsed.documentElement.outerHTML;
}

function isPicture(element: Element): boolean {
  return element.localName === "img" || element.localName === "image";
}

function imageFromDrawing(parsed: Document, drawing: Element, src: string, size?: ImageSize): HTMLImageElement {
  const image = parsed.createElement("img");
  for (const { name, value } of Array.from(drawing.attributes)) {
    if (name === "class" || name === "style" || name === "id" || name.startsWith("data-")) image.setAttribute(name, value);
  }
  image.setAttribute("src", src);
  image.setAttribute("alt", describe(drawing));
  // CSS written for "svg" no longer applies to the <img>: keep the size inline.
  if (size && size.width > 0 && size.height > 0) {
    image.style.setProperty("width", `${Math.round(size.width)}px`);
    image.style.setProperty("height", `${Math.round(size.height)}px`);
  }
  if (!image.style.display) image.style.setProperty("display", "block");
  image.style.setProperty("object-fit", "cover");
  return image;
}

function imageFillingFrame(parsed: Document, frame: Element, src: string): HTMLImageElement {
  const image = parsed.createElement("img");
  image.setAttribute("src", src);
  image.setAttribute("alt", describe(frame));
  image.setAttribute("style", "display: block; width: 100%; height: 100%; object-fit: cover; border-radius: inherit;");
  return image;
}

function describe(element: Element): string {
  return element.getAttribute(REPLACEABLE_IMAGE_ATTRIBUTE)?.trim() || element.getAttribute("aria-label")?.trim() || "";
}
