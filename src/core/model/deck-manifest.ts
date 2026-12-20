export const DECK_MANIFEST_FILENAME = "deck.json";
export const DECK_FORMAT_VERSION = 1;
export const MAX_OVERLAY_HTML_LENGTH = 100_000;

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
}

export interface HtmlOverlayBase {
  id: string;
  enabled: boolean;
  bounds: OverlayBounds;
  /** Extra exclusion margin around the visible overlay, in slide pixels. */
  safeMargin: number;
  /** HTML fragment rendered inside an isolated, sandboxed iframe. */
  contentHtml?: string;
  style: SlideCounterOverlayStyle;
}

export interface HeaderFooterOverlay extends HtmlOverlayBase {
  type: "header" | "footer";
  /** Legacy fields retained so existing format-version-1 documents remain readable. */
  text?: string;
  logo?: string;
  logoSize?: number;
  justify?: number;
  logoOnRight?: boolean;
  layout?: "logo-left" | "logo-right" | "logo-top";
}

export interface CustomOverlay extends HtmlOverlayBase {
  type: "custom";
  contentHtml: string;
}

export type PresentationOverlay = SlideCounterOverlay | HeaderFooterOverlay | CustomOverlay;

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
      {
        id: "presentation-header",
        type: "header",
        enabled: false,
        bounds: { x: 0.035, y: 0.025, width: 0.93, height: 0.09 },
        safeMargin: 12,
        contentHtml: [
          '<div style="display:flex;align-items:center;width:100%;height:100%;padding:0 24px;font:700 22px system-ui,sans-serif;color:var(--pmaker-text)">',
          '  <span>Presentation title</span>',
          '</div>'
        ].join("\n"),
        style: {
          fontFamily: "system",
          fontSize: 22,
          fontWeight: 700,
          textAlign: "left",
          textColor: "#202936",
          backgroundColor: "#FFFFFF",
          backgroundOpacity: 0.94,
          borderColor: "#DCE1E8",
          borderWidth: 0,
          borderRadius: 8,
          padding: 14,
          shadow: false
        }
      },
      {
        id: "presentation-footer",
        type: "footer",
        enabled: false,
        bounds: { x: 0.035, y: 0.885, width: 0.93, height: 0.09 },
        safeMargin: 12,
        contentHtml: [
          '<div style="display:flex;align-items:center;justify-content:space-between;width:100%;height:100%;padding:0 20px;font:500 14px system-ui,sans-serif;color:var(--pmaker-text)">',
          '  <span>Speaker / course</span>',
          '  <span>Course · Date</span>',
          '</div>'
        ].join("\n"),
        style: {
          fontFamily: "system",
          fontSize: 14,
          fontWeight: 500,
          textAlign: "left",
          textColor: "#5B6573",
          backgroundColor: "#FFFFFF",
          backgroundOpacity: 0,
          borderColor: "#DCE1E8",
          borderWidth: 0,
          borderRadius: 0,
          padding: 0,
          shadow: false
        }
      },
      {
        id: "presentation-custom-overlay",
        type: "custom",
        enabled: false,
        bounds: { x: 0.34, y: 0.84, width: 0.32, height: 0.10 },
        safeMargin: 12,
        contentHtml: "",
        style: {
          fontFamily: "system",
          fontSize: 16,
          fontWeight: 600,
          textAlign: "center",
          textColor: "#16202E",
          backgroundColor: "#FFFFFF",
          backgroundOpacity: 0,
          borderColor: "#DCE1E8",
          borderWidth: 0,
          borderRadius: 0,
          padding: 0,
          shadow: false
        }
      }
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
  requireNonEmptyString(value.title, "deck title");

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

  const overlayIds = new Set<string>();
  for (const overlayValue of value.overlays) {
    if (!isRecord(overlayValue)) {
      throw new DeckFormatError("Each presentation overlay must be an object.");
    }
    requireNonEmptyString(overlayValue.id, "overlay id");
    if (overlayIds.has(overlayValue.id)) {
      throw new DeckFormatError(`Duplicate presentation overlay id: ${overlayValue.id}.`);
    }
    overlayIds.add(overlayValue.id);

    if (!["slide-counter", "header", "footer", "custom"].includes(String(overlayValue.type))) {
      throw new DeckFormatError(`Unsupported presentation overlay type: ${String(overlayValue.type)}.`);
    }
    const label = String(overlayValue.type);
    if (typeof overlayValue.enabled !== "boolean") {
      throw new DeckFormatError(`${label}.enabled must be a boolean.`);
    }

    if (!isRecord(overlayValue.bounds)) {
      throw new DeckFormatError(`${label}.bounds must be an object.`);
    }
    const bounds = overlayValue.bounds;
    const x = bounds.x;
    const y = bounds.y;
    const width = bounds.width;
    const height = bounds.height;
    if (
      !isFiniteNumber(x) || !isFiniteNumber(y) ||
      !isFiniteNumber(width) || !isFiniteNumber(height)
    ) {
      throw new DeckFormatError(`${label}.bounds values must be finite numbers.`);
    }
    if (
      x < 0 || y < 0 ||
      width <= 0 || height <= 0 ||
      x + width > 1 || y + height > 1
    ) {
      throw new DeckFormatError(`${label}.bounds must stay inside the normalized slide area.`);
    }

    if (!isFiniteNumber(overlayValue.safeMargin) || overlayValue.safeMargin < 0 || overlayValue.safeMargin > 256) {
      throw new DeckFormatError(`${label}.safeMargin must be between 0 and 256 pixels.`);
    }

    if (!isRecord(overlayValue.style)) {
      throw new DeckFormatError(`${label}.style must be an object.`);
    }
    const style = overlayValue.style;
    if (!["system", "serif", "monospace"].includes(String(style.fontFamily))) {
      throw new DeckFormatError(`${label}.style.fontFamily is not supported.`);
    }
    if (!isFiniteNumber(style.fontSize) || style.fontSize < 6 || style.fontSize > 128) {
      throw new DeckFormatError(`${label}.style.fontSize must be between 6 and 128.`);
    }
    if (![400, 500, 600, 700].includes(Number(style.fontWeight))) {
      throw new DeckFormatError(`${label}.style.fontWeight is not supported.`);
    }
    if (!["left", "center", "right"].includes(String(style.textAlign))) {
      throw new DeckFormatError(`${label}.style.textAlign is not supported.`);
    }
    for (const key of ["textColor", "backgroundColor", "borderColor"] as const) {
      if (typeof style[key] !== "string" || !/^#[0-9a-fA-F]{6}$/.test(style[key] as string)) {
        throw new DeckFormatError(`${label}.style.${key} must be a six-digit hex color.`);
      }
    }
    if (!isFiniteNumber(style.backgroundOpacity) || style.backgroundOpacity < 0 || style.backgroundOpacity > 1) {
      throw new DeckFormatError(`${label}.style.backgroundOpacity must be between 0 and 1.`);
    }
    if (!isFiniteNumber(style.borderWidth) || style.borderWidth < 0 || style.borderWidth > 8) {
      throw new DeckFormatError(`${label}.style.borderWidth must be between 0 and 8.`);
    }
    if (!isFiniteNumber(style.borderRadius) || style.borderRadius < 0 || style.borderRadius > 128) {
      throw new DeckFormatError(`${label}.style.borderRadius must be between 0 and 128.`);
    }
    if (!isFiniteNumber(style.padding) || style.padding < 0 || style.padding > 48) {
      throw new DeckFormatError(`${label}.style.padding must be between 0 and 48.`);
    }
    if (typeof style.shadow !== "boolean") {
      throw new DeckFormatError(`${label}.style.shadow must be a boolean.`);
    }

    if (overlayValue.type === "slide-counter") {
      if (overlayValue.format !== "current-total" && overlayValue.format !== "current") {
        throw new DeckFormatError("slide-counter.format is not supported.");
      }
    } else if (overlayValue.contentHtml !== undefined) {
      if (typeof overlayValue.contentHtml !== "string" || overlayValue.contentHtml.length > MAX_OVERLAY_HTML_LENGTH) {
        throw new DeckFormatError(label + ".contentHtml must be a string of at most " + MAX_OVERLAY_HTML_LENGTH + " characters.");
      }
    } else if (overlayValue.type === "custom") {
      throw new DeckFormatError("custom.contentHtml must be a string.");
    } else {
      if (typeof overlayValue.text !== "string" || overlayValue.text.length > 1000) {
        throw new DeckFormatError(label + ".text must be a string of at most 1000 characters.");
      }
      if (overlayValue.logo !== undefined &&
        (typeof overlayValue.logo !== "string" || !isSafeRelativePath(overlayValue.logo))) {
        throw new DeckFormatError(label + ".logo must be a safe relative asset path.");
      }
      if (overlayValue.logoSize !== undefined &&
        (!isFiniteNumber(overlayValue.logoSize) || overlayValue.logoSize < 12 || overlayValue.logoSize > 256)) {
        throw new DeckFormatError(label + ".logoSize must be between 12 and 256 pixels.");
      }
      if (overlayValue.logoOnRight !== undefined && typeof overlayValue.logoOnRight !== "boolean") {
        throw new DeckFormatError(label + ".logoOnRight must be a boolean.");
      }
      if (overlayValue.justify !== undefined &&
        (!isFiniteNumber(overlayValue.justify) || overlayValue.justify < 0 || overlayValue.justify > 100)) {
        throw new DeckFormatError(label + ".justify must be between 0 and 100.");
      }
      if (overlayValue.logoOnRight === undefined &&
        !["logo-left", "logo-right", "logo-top"].includes(String(overlayValue.layout))) {
        throw new DeckFormatError(label + ".logoOnRight or a supported legacy layout is required.");
      }
    }
  }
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
