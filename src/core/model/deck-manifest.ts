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
