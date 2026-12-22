export const DECK_MANIFEST_FILENAME = "deck.json";
export const DECK_FORMAT_VERSION = 1;

export interface Presenter {
  id: string;
  name: string;
  color: string;
  icon?: string;
}

export interface SlideReference {
  id: string;
  file: string;
  title?: string;
  /**
   * undefined = inherit the chapter presenter; null = explicitly unassigned.
   */
  presenterId?: string | null;
}

export interface DeckChapter {
  id: string;
  title: string;
  /**
   * Default presenter for slides that do not override the assignment.
   */
  presenterId?: string | null;
  slides: SlideReference[];
}

export interface OverlayBounds {
  /** Normalized horizontal position of the top-left corner (0..1). */
  x: number;
  /** Normalized vertical position of the top-left corner (0..1). */
  y: number;
  /** Normalized width relative to the slide width (0..1). */
  width: number;
  /** Normalized height relative to the slide height (0..1). */
  height: number;
}

export interface SlideCounterOverlayStyle {
  fontFamily: "system" | "serif" | "monospace";
  fontSize: number;
  fontWeight: 400 | 500 | 600 | 700;
  textAlign: "left" | "center" | "right";
  textColor: string;
  backgroundColor: string;
  backgroundOpacity: number;
  borderColor: string;
  borderWidth: number;
  borderRadius: number;
  padding: number;
  shadow: boolean;
}

export interface SlideCounterOverlay {
  id: string;
  type: "slide-counter";
  enabled: boolean;
  bounds: OverlayBounds;
  /** Extra exclusion margin around the visible overlay, in slide pixels. */
  safeMargin: number;
  format: "current-total" | "current";
  style: SlideCounterOverlayStyle;
  /** Slides on which this overlay is hidden. */
  hiddenOn?: string[];
}

/**
 * General overlay drawn as a band across the top (header) or the bottom
 * (footer) of every slide: texts on the left, centre and right, with an
 * optional logo. Texts may use {title}, {chapter}, {slide}, {total}, {date}.
 */
export interface BandOverlay {
  id: string;
  type: "header" | "footer";
  enabled: boolean;
  /** Band height in slide pixels. */
  height: number;
  /** Extra reserved space inside the slide, below/above the band. */
  safeMargin: number;
  left: string;
  center: string;
  right: string;
  /** Archive path of the logo image. */
  logo?: string;
  logoSide: "left" | "right";
  style: BandOverlayStyle;
  hiddenOn?: string[];
}

export interface BandOverlayStyle {
  /** "theme" follows the global style; "custom" uses the colours below. */
  colors: "theme" | "custom";
  textColor: string;
  backgroundColor: string;
  backgroundOpacity: number;
  fontSize: number;
  /** Thin line between the band and the slide content. */
  divider: boolean;
}

export type PresentationOverlay = SlideCounterOverlay | BandOverlay;

export function createDefaultBandOverlay(type: "header" | "footer"): BandOverlay {
  return {
    id: type,
    type,
    enabled: false,
    height: type === "header" ? 56 : 48,
    safeMargin: 8,
    left: type === "header" ? "{chapter}" : "{title}",
    // The footer keeps its right side free for the slide counter.
    center: type === "header" ? "" : "{date}",
    right: "",
    logoSide: type === "header" ? "right" : "left",
    style: {
      colors: "theme",
      textColor: "#242435",
      backgroundColor: "#FFFFFF",
      backgroundOpacity: 0,
      fontSize: 14,
      divider: true
    }
  };
}

/** True when the overlay is shown on this slide. */
export function overlayShownOn(overlay: PresentationOverlay, slideId: string | undefined): boolean {
  return overlay.enabled && !(slideId && overlay.hiddenOn?.includes(slideId));
}

export interface PresentationSettings {
  overlays: PresentationOverlay[];
}

export interface DeckManifest {
  formatVersion: typeof DECK_FORMAT_VERSION;
  id: string;
  title: string;
  slideSize: {
    width: number;
    height: number;
  };
  chapters: DeckChapter[];
  presenters?: Presenter[];
  theme?: string;
  /**
   * Language of the presentation content (BCP 47 tag such as "fr"), used for
   * the AI prompts and the exported HTML. Independent from the interface
   * language. Undefined = not chosen.
   */
  language?: string;
  presentation?: PresentationSettings;
}

export function createDefaultPresentationSettings(): PresentationSettings {
  return {
    overlays: [
      {
        id: "slide-counter",
        type: "slide-counter",
        enabled: true,
        bounds: {
          x: 0.91,
          y: 0.92,
          width: 0.07,
          height: 0.05
        },
        safeMargin: 16,
        format: "current-total",
        style: {
          fontFamily: "system",
          fontSize: 16,
          fontWeight: 600,
          textAlign: "center",
          textColor: "#FFFFFF",
          backgroundColor: "#202020",
          backgroundOpacity: 0.82,
          borderColor: "#FFFFFF",
          borderWidth: 0,
          borderRadius: 12,
          padding: 8,
          shadow: false
        }
      },

    ]
  };
}

export function getPresentationSettings(
  manifest: Pick<DeckManifest, "presentation">
): PresentationSettings {
  return manifest.presentation ?? createDefaultPresentationSettings();
}

export class DeckFormatError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DeckFormatError";
  }
}

export function parseDeckManifest(source: string): DeckManifest {
  let value: unknown;

  try {
    value = JSON.parse(source) as unknown;
  } catch {
    throw new DeckFormatError("deck.json is not valid JSON.");
  }

  validateDeckManifest(value);
  return value;
}

export function validateDeckManifest(value: unknown): asserts value is DeckManifest {
  if (!isRecord(value)) {
    throw new DeckFormatError("The deck manifest must be a JSON object.");
  }

  if (value.formatVersion !== DECK_FORMAT_VERSION) {
    throw new DeckFormatError(
      `Unsupported deck format version: ${String(value.formatVersion)}.`
    );
  }

  requireNonEmptyString(value.id, "deck id");
  if (typeof value.title !== "string") throw new DeckFormatError("deck title must be a string.");

  if (!isRecord(value.slideSize)) {
    throw new DeckFormatError("slideSize must be an object.");
  }

  if (
    !isPositiveFiniteNumber(value.slideSize.width) ||
    !isPositiveFiniteNumber(value.slideSize.height)
  ) {
    throw new DeckFormatError("slideSize width and height must be positive numbers.");
  }

  const presentersValue = value.presenters ?? [];
  if (!Array.isArray(presentersValue)) {
    throw new DeckFormatError("presenters must be an array.");
  }

  const presenterIds = new Set<string>();
  for (const presenterValue of presentersValue) {
    if (!isRecord(presenterValue)) {
      throw new DeckFormatError("Each presenter must be an object.");
    }

    requireNonEmptyString(presenterValue.id, "presenter id");
    requireNonEmptyString(presenterValue.name, "presenter name");

    if (typeof presenterValue.color !== "string" || !/^#[0-9a-fA-F]{6}$/.test(presenterValue.color)) {
      throw new DeckFormatError(`Presenter ${presenterValue.id} must have a six-digit hex color.`);
    }

    if (presenterValue.icon !== undefined && typeof presenterValue.icon !== "string") {
      throw new DeckFormatError(`Presenter icon for ${presenterValue.id} must be a string.`);
    }

    if (presenterIds.has(presenterValue.id)) {
      throw new DeckFormatError(`Duplicate presenter id: ${presenterValue.id}.`);
    }
    presenterIds.add(presenterValue.id);
  }

  if (!Array.isArray(value.chapters)) {
    throw new DeckFormatError("chapters must be an array.");
  }

  const chapterIds = new Set<string>();
  const slideIds = new Set<string>();
  const slideFiles = new Set<string>();

  for (const chapterValue of value.chapters) {
    if (!isRecord(chapterValue)) {
      throw new DeckFormatError("Each chapter must be an object.");
    }

    requireNonEmptyString(chapterValue.id, "chapter id");
    requireNonEmptyString(chapterValue.title, "chapter title");
    validatePresenterReference(chapterValue.presenterId, presenterIds, "chapter");

    if (chapterIds.has(chapterValue.id)) {
      throw new DeckFormatError(`Duplicate chapter id: ${chapterValue.id}.`);
    }
    chapterIds.add(chapterValue.id);

    if (!Array.isArray(chapterValue.slides)) {
      throw new DeckFormatError(`Slides in chapter ${chapterValue.id} must be an array.`);
    }

    for (const slideValue of chapterValue.slides) {
      if (!isRecord(slideValue)) {
        throw new DeckFormatError("Each slide reference must be an object.");
      }

      requireNonEmptyString(slideValue.id, "slide id");
      requireNonEmptyString(slideValue.file, "slide file");
      validatePresenterReference(slideValue.presenterId, presenterIds, "slide");

      if (!isSafeRelativePath(slideValue.file)) {
        throw new DeckFormatError(
          `Slide path is not a safe relative path: ${slideValue.file}.`
        );
      }

      if (slideValue.title !== undefined && typeof slideValue.title !== "string") {
        throw new DeckFormatError(`Slide title for ${slideValue.id} must be a string.`);
      }

      if (slideIds.has(slideValue.id)) {
        throw new DeckFormatError(`Duplicate slide id: ${slideValue.id}.`);
      }
      if (slideFiles.has(slideValue.file)) {
        throw new DeckFormatError(`A slide file is referenced more than once: ${slideValue.file}.`);
      }

      slideIds.add(slideValue.id);
      slideFiles.add(slideValue.file);
    }
  }

  if (
    value.language !== undefined &&
    (typeof value.language !== "string" || !/^[a-zA-Z]{2,3}(?:-[a-zA-Z0-9]{1,8})*$/.test(value.language))
  ) {
    throw new DeckFormatError("language must be a language tag such as \"fr\" or \"en\".");
  }

  if (value.theme !== undefined) {
    if (typeof value.theme !== "string" || !isSafeRelativePath(value.theme)) {
      throw new DeckFormatError("theme must be a safe relative file path.");
    }
  }
 
  if (value.presentation !== undefined) {
    validatePresentationSettings(value.presentation);
  }
}

function validatePresentationSettings(value: unknown): asserts value is PresentationSettings {
  if (!isRecord(value) || !Array.isArray(value.overlays)) {
    throw new DeckFormatError("presentation.overlays must be an array.");
  }

  // Earlier version-1 files may contain experimental HTML header/footer/custom overlays.
  // Remove those entries while preserving the native slide counter.
  const legacyTypes = new Set(["header", "footer", "custom"]);
  const overlays: unknown[] = value.overlays;
  let removedLegacyOverlays = false;
  const retainedOverlays = overlays.filter((overlayValue) => {
    // Native header/footer bands (phase 5) have a "left" text; older HTML ones do not.
    if (isRecord(overlayValue) && (overlayValue.type === "header" || overlayValue.type === "footer") && typeof overlayValue.left === "string") {
      return true;
    }
    if (isRecord(overlayValue) && legacyTypes.has(String(overlayValue.type))) {
      removedLegacyOverlays = true;
      return false;
    }
    return true;
  });
  if (removedLegacyOverlays && !retainedOverlays.some((entry) => isRecord(entry) && entry.type === "slide-counter")) {
    retainedOverlays.push(createDefaultPresentationSettings().overlays[0]!);
  }
  value.overlays = retainedOverlays;

  const counterCount = retainedOverlays.filter((entry) =>
    isRecord(entry) && entry.type === "slide-counter"
  ).length;
  if (counterCount > 1) {
    throw new DeckFormatError("Only one slide-counter overlay is supported.");
  }

  for (const type of ["header", "footer"]) {
    if (retainedOverlays.filter((entry) => isRecord(entry) && entry.type === type).length > 1) {
      throw new DeckFormatError(`Only one ${type} overlay is supported.`);
    }
  }

  const overlayIds = new Set<string>();
  for (const overlayValue of retainedOverlays) {
    if (!isRecord(overlayValue)) throw new DeckFormatError("Each presentation overlay must be an object.");
    requireNonEmptyString(overlayValue.id, "overlay id");
    if (overlayIds.has(overlayValue.id)) throw new DeckFormatError(`Duplicate presentation overlay id: ${overlayValue.id}.`);
    overlayIds.add(overlayValue.id);
    if (overlayValue.hiddenOn !== undefined && (!Array.isArray(overlayValue.hiddenOn) || overlayValue.hiddenOn.some((id) => typeof id !== "string"))) {
      throw new DeckFormatError("overlay.hiddenOn must be a list of slide ids.");
    }
    if (overlayValue.type === "header" || overlayValue.type === "footer") {
      validateBandOverlay(overlayValue);
      continue;
    }
    if (overlayValue.type !== "slide-counter") {
      throw new DeckFormatError(`Unsupported presentation overlay type: ${String(overlayValue.type)}.`);
    }
    if (typeof overlayValue.enabled !== "boolean") throw new DeckFormatError("slide-counter.enabled must be a boolean.");
    if (!isRecord(overlayValue.bounds)) throw new DeckFormatError("slide-counter.bounds must be an object.");
    const bounds = overlayValue.bounds;
    const x = bounds.x, y = bounds.y, width = bounds.width, height = bounds.height;
    if (!isFiniteNumber(x) || !isFiniteNumber(y) || !isFiniteNumber(width) || !isFiniteNumber(height)) {
      throw new DeckFormatError("slide-counter.bounds values must be finite numbers.");
    }
    if (x < 0 || y < 0 || width <= 0 || height <= 0 || x + width > 1 || y + height > 1) {
      throw new DeckFormatError("slide-counter.bounds must stay inside the normalized slide area.");
    }
    if (!isFiniteNumber(overlayValue.safeMargin) || overlayValue.safeMargin < 0 || overlayValue.safeMargin > 256) {
      throw new DeckFormatError("slide-counter.safeMargin must be between 0 and 256 pixels.");
    }
    if (!isRecord(overlayValue.style)) throw new DeckFormatError("slide-counter.style must be an object.");
    const style = overlayValue.style;
    if (!["system", "serif", "monospace"].includes(String(style.fontFamily))) throw new DeckFormatError("slide-counter.style.fontFamily is not supported.");
    if (!isFiniteNumber(style.fontSize) || style.fontSize < 6 || style.fontSize > 128) throw new DeckFormatError("slide-counter.style.fontSize must be between 6 and 128.");
    if (![400, 500, 600, 700].includes(Number(style.fontWeight))) throw new DeckFormatError("slide-counter.style.fontWeight is not supported.");
    if (!["left", "center", "right"].includes(String(style.textAlign))) throw new DeckFormatError("slide-counter.style.textAlign is not supported.");
    for (const key of ["textColor", "backgroundColor", "borderColor"] as const) {
      if (typeof style[key] !== "string" || !/^#[0-9a-fA-F]{6}$/.test(style[key] as string)) {
        throw new DeckFormatError(`slide-counter.style.${key} must be a six-digit hex color.`);
      }
    }
    if (!isFiniteNumber(style.backgroundOpacity) || style.backgroundOpacity < 0 || style.backgroundOpacity > 1) throw new DeckFormatError("slide-counter.style.backgroundOpacity must be between 0 and 1.");
    if (!isFiniteNumber(style.borderWidth) || style.borderWidth < 0 || style.borderWidth > 8) throw new DeckFormatError("slide-counter.style.borderWidth must be between 0 and 8.");
    if (!isFiniteNumber(style.borderRadius) || style.borderRadius < 0 || style.borderRadius > 128) throw new DeckFormatError("slide-counter.style.borderRadius must be between 0 and 128.");
    if (!isFiniteNumber(style.padding) || style.padding < 0 || style.padding > 48) throw new DeckFormatError("slide-counter.style.padding must be between 0 and 48.");
    if (typeof style.shadow !== "boolean") throw new DeckFormatError("slide-counter.style.shadow must be a boolean.");
    if (overlayValue.format !== "current-total" && overlayValue.format !== "current") throw new DeckFormatError("slide-counter.format is not supported.");
  }
}

function validateBandOverlay(value: Record<string, unknown>): void {
  const name = String(value.type);
  if (typeof value.enabled !== "boolean") throw new DeckFormatError(`${name}.enabled must be a boolean.`);
  if (!isFiniteNumber(value.height) || value.height < 16 || value.height > 240) throw new DeckFormatError(`${name}.height must be between 16 and 240.`);
  if (!isFiniteNumber(value.safeMargin) || value.safeMargin < 0 || value.safeMargin > 128) throw new DeckFormatError(`${name}.safeMargin must be between 0 and 128.`);
  for (const key of ["left", "center", "right"]) {
    if (typeof value[key] !== "string" || (value[key] as string).length > 300) throw new DeckFormatError(`${name}.${key} must be a text of at most 300 characters.`);
  }
  if (value.logo !== undefined && (typeof value.logo !== "string" || !isSafeRelativePath(value.logo))) {
    throw new DeckFormatError(`${name}.logo must be a safe relative path.`);
  }
  if (value.logoSide !== "left" && value.logoSide !== "right") throw new DeckFormatError(`${name}.logoSide must be left or right.`);
  if (!isRecord(value.style)) throw new DeckFormatError(`${name}.style must be an object.`);
  const style = value.style;
  if (style.colors !== "theme" && style.colors !== "custom") throw new DeckFormatError(`${name}.style.colors must be theme or custom.`);
  for (const key of ["textColor", "backgroundColor"]) {
    if (typeof style[key] !== "string" || !/^#[0-9a-fA-F]{6}$/.test(style[key] as string)) throw new DeckFormatError(`${name}.style.${key} must be a six-digit hex color.`);
  }
  if (!isFiniteNumber(style.backgroundOpacity) || style.backgroundOpacity < 0 || style.backgroundOpacity > 1) throw new DeckFormatError(`${name}.style.backgroundOpacity must be between 0 and 1.`);
  if (!isFiniteNumber(style.fontSize) || style.fontSize < 8 || style.fontSize > 48) throw new DeckFormatError(`${name}.style.fontSize must be between 8 and 48.`);
  if (typeof style.divider !== "boolean") throw new DeckFormatError(`${name}.style.divider must be a boolean.`);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

export function isSafeRelativePath(path: string): boolean {
  if (
    path.length === 0 ||
    path.startsWith("/") ||
    path.includes("\\") ||
    /^[a-zA-Z]:/.test(path)
  ) {
    return false;
  }

  return path.split("/").every((segment) => {
    return segment.length > 0 && segment !== "." && segment !== "..";
  });
}

export function findSlide(
  manifest: DeckManifest,
  slideId: string
): SlideReference | undefined {
  for (const chapter of manifest.chapters) {
    const slide = chapter.slides.find((candidate) => candidate.id === slideId);
    if (slide) return slide;
  }

  return undefined;
}

export function findChapterForSlide(
  manifest: DeckManifest,
  slideId: string
): DeckChapter | undefined {
  return manifest.chapters.find((chapter) =>
    chapter.slides.some((slide) => slide.id === slideId)
  );
}

export function effectivePresenterId(
  chapter: DeckChapter,
  slide: SlideReference
): string | undefined {
  if (slide.presenterId === null) return undefined;
  return slide.presenterId ?? chapter.presenterId ?? undefined;
}

export function countSlides(manifest: DeckManifest): number {
  return manifest.chapters.reduce((total, chapter) => total + chapter.slides.length, 0);
}

function validatePresenterReference(
  value: unknown,
  knownIds: Set<string>,
  label: string
): void {
  if (value === undefined || value === null) return;

  if (typeof value !== "string" || !knownIds.has(value)) {
    throw new DeckFormatError(`Unknown presenter assignment in ${label}: ${String(value)}.`);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requireNonEmptyString(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new DeckFormatError(`${label} must be a non-empty string.`);
  }
}

function isPositiveFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}
