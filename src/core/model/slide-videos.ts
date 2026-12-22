import type { PmakerFile } from "./pmaker-document";
import type { ImageSize } from "./replaceable-images";

/**
 * The videos of a slide: every <video>, and every frame the AI reserves with
 * data-pm-video="what it shows" when a video was asked for. As for images,
 * the preview and the source use this list in the same order.
 */
export const VIDEO_ATTRIBUTE = "data-pm-video";
/** Folder, beside the slide, of the videos added by PMaker. */
export const VIDEO_FOLDER = "pm-videos";

export function listReplaceableVideos(parsed: Document): Element[] {
  return Array.from(parsed.body.querySelectorAll(`video, [${VIDEO_ATTRIBUTE}]`)).filter((element) =>
    element.localName === "video" || !element.querySelector("video"));
}

/** Puts a file in the n-th video or video frame of the slide. */
export function replaceVideoSource(source: string, index: number, src: string, size?: ImageSize): string | undefined {
  const parsed = new DOMParser().parseFromString(source, "text/html");
  const target = listReplaceableVideos(parsed)[index];
  if (!target) return undefined;
  if (target.localName === "video") {
    target.querySelectorAll("source").forEach((element) => element.remove());
    target.removeAttribute("poster");
    target.setAttribute("src", src);
    target.setAttribute("controls", "");
  } else {
    const video = createVideo(parsed, src);
    video.setAttribute("aria-label", target.getAttribute(VIDEO_ATTRIBUTE) ?? "");
    if (target.namespaceURI === "http://www.w3.org/1999/xhtml") {
      video.setAttribute("style", "display: block; width: 100%; height: 100%; object-fit: contain; background: #000; border-radius: inherit;");
      target.replaceChildren(video);
    } else {
      // A drawn placeholder: the video takes its place, at the same size.
      for (const name of ["class", "style", VIDEO_ATTRIBUTE]) {
        const value = target.getAttribute(name);
        if (value !== null) video.setAttribute(name, value);
      }
      if (size) {
        video.style.width = `${Math.round(size.width)}px`;
        video.style.height = `${Math.round(size.height)}px`;
      }
      video.style.objectFit = "contain";
      target.replaceWith(video);
    }
  }
  return "<!doctype html>\n" + parsed.documentElement.outerHTML;
}

export function createVideo(parsed: Document, src: string): HTMLVideoElement {
  const video = parsed.createElement("video");
  video.setAttribute("src", src);
  video.setAttribute("controls", "");
  video.setAttribute("playsinline", "");
  video.setAttribute("preload", "metadata");
  return video;
}

/**
 * Files to write in the archive: videos added by PMaker and no longer used by
 * any slide are left out (they stay in memory, so undo still works).
 */
export function withoutUnusedVideos(files: PmakerFile[]): PmakerFile[] {
  const added = (file: PmakerFile): boolean => file.path.includes(`${VIDEO_FOLDER}/`);
  if (!files.some(added)) return files;
  const decoder = new TextDecoder();
  const sources = files.filter((file) => /\.html?$/i.test(file.path)).map((file) => decoder.decode(file.data));
  return files.filter((file) => {
    if (!added(file)) return true;
    const reference = `${VIDEO_FOLDER}/${file.path.slice(file.path.lastIndexOf("/") + 1)}`;
    return sources.some((source) => source.includes(reference));
  });
}
