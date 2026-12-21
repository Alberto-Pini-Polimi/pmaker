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
  const items = points.map((point) => `      <li>${escapeHtml(point)}</li>`).join("\n");
  const data = content.data.length
    ? `\n    <p class="data">${content.data.map(escapeHtml).join(" · ")}</p>`
    : "";
  return `<!doctype html>
<html lang="${escapeHtml(language || "en")}">
<head>
  <meta charset="utf-8">
  <meta name="${DRAFT_SLIDE_MARKER}" content="${content.stage}">
  <title>${escapeHtml(content.title)}</title>
  <style>
    * { box-sizing: border-box; }
    html, body { width: ${size.width}px; height: ${size.height}px; margin: 0; overflow: hidden; }
    body { background: #f7f7fb; color: #242435; font-family: Inter, ui-sans-serif, system-ui, sans-serif; }
    main { position: absolute; inset: 72px 112px 96px; border: 2px dashed #d5d8e2; border-radius: 14px; padding: 48px 56px; }
    h1 { margin: 0 0 28px; font-size: 48px; line-height: 1.1; letter-spacing: -1.5px; }
    ul { margin: 0; padding-left: 28px; display: grid; gap: 14px; font-size: 26px; line-height: 1.35; color: #4a4f62; }
    .data { margin: 28px 0 0; font-size: 20px; font-weight: 600; color: #263d85; }
  </style>
</head>
<body>
  <main>
    <h1>${escapeHtml(content.title)}</h1>
    <ul>
${items}
    </ul>${data}
  </main>
</body>
</html>
`;
}

function escapeHtml(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}
