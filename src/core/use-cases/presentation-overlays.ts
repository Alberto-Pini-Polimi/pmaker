import {
  getPresentationSettings,
  overlayShownOn,
  type DeckManifest,
  type OverlayBounds,
  type PresentationOverlay
} from "../model/deck-manifest";

export interface SlidePixelRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ReservedPresentationArea {
  overlayId: string;
  overlayType: PresentationOverlay["type"];
  bounds: SlidePixelRect;
  safeArea: SlidePixelRect;
}

export interface PresentationLayoutConstraints {
  schemaVersion: 1;
  slideSize: {
    width: number;
    height: number;
  };
  reservedAreas: ReservedPresentationArea[];
}

/**
 * Returns the enabled slide-counter region that slide content should avoid.
 * Coordinates are in the slide's authoring pixel space, not browser pixels.
 * The safe area expands the visible overlay bounds by its configured margin.
 */
export function getPresentationLayoutConstraints(
  manifest: DeckManifest,
  slideId?: string
): PresentationLayoutConstraints {
  const { width, height } = manifest.slideSize;
  const overlays = getPresentationSettings(manifest).overlays;

  const reservedAreas = overlays
    .filter((overlay) => overlayShownOn(overlay, slideId))
    .map((overlay) => {
      const bounds = toPixelRect(
        overlay.type === "slide-counter" ? overlay.bounds : bandBounds(overlay.type, overlay.height, height),
        width,
        height
      );
      const margin = overlay.safeMargin;
      const left = Math.max(0, bounds.x - margin);
      const top = Math.max(0, bounds.y - margin);
      const right = Math.min(width, bounds.x + bounds.width + margin);
      const bottom = Math.min(height, bounds.y + bounds.height + margin);

      return {
        overlayId: overlay.id,
        overlayType: overlay.type,
        bounds,
        safeArea: {
          x: left,
          y: top,
          width: right - left,
          height: bottom - top
        }
      };
    });

  return {
    schemaVersion: 1,
    slideSize: { width, height },
    reservedAreas
  };
}

function bandBounds(type: "header" | "footer", bandHeight: number, slideHeight: number): OverlayBounds {
  const relative = Math.min(1, bandHeight / slideHeight);
  return { x: 0, y: type === "header" ? 0 : 1 - relative, width: 1, height: relative };
}

function toPixelRect(bounds: OverlayBounds, slideWidth: number, slideHeight: number): SlidePixelRect {
  return {
    x: bounds.x * slideWidth,
    y: bounds.y * slideHeight,
    width: bounds.width * slideWidth,
    height: bounds.height * slideHeight
  };
}
