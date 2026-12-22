/**
 * Slides designed since December 2026 use the canvas up to its edges: their
 * root carries data-pm-canvas="full", which removes the theme's inner margin.
 * Older slides keep that margin, because their texts were placed with it.
 */
const ROOT_TAG = /<[a-z][\w-]*\b[^>]*\bclass\s*=\s*(["'])(?:[^"']*\s)?pm-slide(?:\s[^"']*)?\1[^>]*>/i;
const MARKER = /\sdata-pm-canvas\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi;

export function usesFullCanvas(html: string): boolean {
  return /\sdata-pm-canvas\s*=\s*["']?full\b/i.test(ROOT_TAG.exec(html)?.[0] ?? "");
}

export function setFullCanvas(html: string, full: boolean): string {
  return html.replace(ROOT_TAG, (tag) => {
    const bare = tag.replace(MARKER, "");
    return full ? bare.replace(/\s*(\/?>)$/, ' data-pm-canvas="full"$1') : bare;
  });
}
