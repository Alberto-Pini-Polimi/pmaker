/** Natural size of an image or a video, or undefined when the browser cannot read the file. */
export function readMediaSize(file: File, kind: "image" | "video"): Promise<{ width: number; height: number } | undefined> {
  const url = URL.createObjectURL(file);
  return new Promise<{ width: number; height: number } | undefined>((resolve) => {
    if (kind === "image") {
      const image = new Image();
      image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
      image.onerror = () => resolve(undefined);
      image.src = url;
      return;
    }
    const video = document.createElement("video");
    video.preload = "metadata";
    video.muted = true;
    // A file with sound but no readable picture has no size.
    video.onloadedmetadata = () => resolve(video.videoWidth ? { width: video.videoWidth, height: video.videoHeight } : undefined);
    video.onerror = () => resolve(undefined);
    window.setTimeout(() => resolve(undefined), 15000);
    video.src = url;
  }).finally(() => URL.revokeObjectURL(url));
}
