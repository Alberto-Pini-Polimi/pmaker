import type { SlideContent } from "../../core/model/deck-content";

/** Marker of a slide that is still a draft of the 3-step creation (not designed yet). */
export const DRAFT_SLIDE_MARKER = "pmaker-draft";

export function isDraftSlideHtml(html: string): boolean {
  return html.includes(`name="${DRAFT_SLIDE_MARKER}"`);
}

/**
 * A plain, readable slide showing the structure or the content before the
 * design step, so the deck can be read and presented at every stage.
 */
export function renderDraftSlideHtml(content: SlideContent, language: string | undefined, size: { width: number; height: number }): string {
  const points = content.points.length ? content.points : (content.brief ? [content.brief] : []);
  const items = points.map((point) => `        <li>${escapeHtml(point)}</li>`).join("\n");
  const data = content.data.length
    ? `\n      <p class="pm-text pm-accent">${content.data.map(escapeHtml).join(" · ")}</p>`
    : "";
  return `<!doctype html>
<html lang="${escapeHtml(language || "en")}">
<head>
  <meta charset="utf-8">
  <meta name="${DRAFT_SLIDE_MARKER}" content="${content.stage}">
  <title>${escapeHtml(content.title)}</title>
  <style>
    html, body { width: ${size.width}px; height: ${size.height}px; margin: 0; overflow: hidden; }
    .draft-frame { height: 100%; padding: 44px 56px; border: 2px dashed var(--pm-muted, #c9ccd6); border-radius: var(--pm-radius, 14px); opacity: .96; }
    .pm-list { margin-top: 8px; }
  </style>
</head>
<body>
  <main class="pm-slide" data-pm-canvas="full">
    <div class="draft-frame" data-pm-block="draft">
      <h1 class="pm-title">${escapeHtml(content.title)}</h1>
      <ul class="pm-list">
${items}
      </ul>${data}
    </div>
  </main>
</body>
</html>
`;
}

function escapeHtml(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}
