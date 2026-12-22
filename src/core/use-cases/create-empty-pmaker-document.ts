import type { PmakerDocument } from "../model/pmaker-document";
import {
  DECK_FORMAT_VERSION,
  createDefaultPresentationSettings,
  type DeckManifest
} from "../model/deck-manifest";

/**
 * Texts placed in a new document. They are passed in by the caller so the
 * core stays independent of the interface language.
 */
export interface EmptyDocumentLabels {
  language: string;
  chapterTitle: string;
  slideTitle: string;
  eyebrow: string;
  heading: string;
  body: string;
}

const DEFAULT_LABELS: EmptyDocumentLabels = {
  language: "en",
  chapterTitle: "Chapter 1",
  slideTitle: "Welcome",
  eyebrow: "01 / Introduction",
  heading: "Your presentation starts here.",
  body: "Replace this content with your first slide."
};

export function createEmptyPmakerDocument(
  title = "",
  labels: EmptyDocumentLabels = DEFAULT_LABELS
): PmakerDocument {
  const slideId = createId("slide");
  const chapterId = createId("chapter");
  const slidePath = "slides/slide-1.html";

  const manifest: DeckManifest = {
    formatVersion: DECK_FORMAT_VERSION,
    id: createId("deck"),
    title,
    slideSize: {
      width: 1280,
      height: 720
    },
    presenters: [],
    language: labels.language,
    presentation: createDefaultPresentationSettings(),
    chapters: [
      {
        id: chapterId,
        title: labels.chapterTitle,
        slides: [
          {
            id: slideId,
            file: slidePath,
            title: labels.slideTitle
          }
        ]
      }
    ]
  };

  const slideHtml = createInitialSlideHtml(title, labels);

  return {
    manifest,
    files: [
      {
        path: slidePath,
        data: new TextEncoder().encode(slideHtml)
      }
    ]
  };
}

function createId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`;
}

function createInitialSlideHtml(title: string, labels: EmptyDocumentLabels): string {
  return `<!doctype html>
<html lang="${escapeHtml(labels.language)}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(title)}</title>
    <style>
      * { box-sizing: border-box; }
      html, body { width: 1280px; height: 720px; margin: 0; }
      body {
        display: grid;
        place-items: center;
        background: var(--pm-bg, #f7f7fb);
        color: var(--pm-text, #242435);
        font-family: var(--pm-font-body, Inter, ui-sans-serif, system-ui, sans-serif);
      }
      main { width: 900px; }
      .eyebrow {
        color: var(--pm-muted, #777e8d);
        font-size: 15px;
        font-weight: 700;
        letter-spacing: 2px;
        text-transform: uppercase;
      }
      h1 {
        margin: 22px 0 16px;
        font-family: var(--pm-font-heading, inherit);
        font-size: 76px;
        letter-spacing: -4px;
        line-height: 1;
      }
      p { color: var(--pm-muted, #777e8d); font-size: 24px; }
    </style>
  </head>
  <body>
    <main>
      <div class="eyebrow" data-pm-block="eyebrow">${escapeHtml(labels.eyebrow)}</div>
      <h1 data-pm-block="title">${escapeHtml(title || labels.heading)}</h1>
      <p data-pm-block="subtitle">${escapeHtml(labels.body)}</p>
    </main>
  </body>
</html>
`;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
