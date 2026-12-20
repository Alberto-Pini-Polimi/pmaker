import type { PmakerDocument } from "../model/pmaker-document";
import {
  DECK_FORMAT_VERSION,
  createDefaultPresentationSettings,
  type DeckManifest
} from "../model/deck-manifest";

export function createEmptyPmakerDocument(
  title = "Double click here to change title"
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
    presentation: createDefaultPresentationSettings(),
    chapters: [
      {
        id: chapterId,
        title: "Chapter 1",
        slides: [
          {
            id: slideId,
            file: slidePath,
            title: "Welcome"
          }
        ]
      }
    ]
  };

  const slideHtml = createInitialSlideHtml(title);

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

function createInitialSlideHtml(title: string): string {
  return `<!doctype html>
<html lang="en">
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
        background: #f7f7fb;
        color: #242435;
        font-family: Inter, ui-sans-serif, system-ui, sans-serif;
      }
      main { width: 900px; }
      .eyebrow {
        color: #777e8d;
        font-size: 15px;
        font-weight: 700;
        letter-spacing: 2px;
        text-transform: uppercase;
      }
      h1 {
        margin: 22px 0 16px;
        font-size: 76px;
        letter-spacing: -4px;
        line-height: 1;
      }
      p { color: #777e8d; font-size: 24px; }
    </style>
  </head>
  <body>
    <main>
      <div class="eyebrow">01 / Introduction</div>
      <h1>Your presentation starts here.</h1>
      <p>Replace this content with your first slide.</p>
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
