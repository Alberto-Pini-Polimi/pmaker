import type { PmakerDocument } from "../../core/model/pmaker-document";
import { effectivePresenterId, getPresentationSettings } from "../../core/model/deck-manifest";
import { getPresentationLayoutConstraints } from "../../core/use-cases/presentation-overlays";
import { selectSlidesForExport, type ExportScope } from "../../core/use-cases/export-selection";
import { createStandaloneSlideDocument } from "../preview/slide-preview-document";
import { getOverlayCssDeclarations } from "../../slide-runtime/overlay-appearance";
import { getBandCssDeclarations, getBandHtml } from "../../slide-runtime/band-overlay";
import { hasDeckTheme, readDeckTheme } from "../../core/model/deck-theme";
import { themeBodyFont } from "../../features/deck-style/theme-css";
import { fileDataUrl } from "../preview/slide-preview-document";
import playerScript from "../../slide-runtime/player.js?raw";
import presenterScript from "../../slide-runtime/presenter.js?raw";
import { presenterStyles } from "../../slide-runtime/presenter-styles";
import { readAllSlideNotes } from "../../core/model/slide-notes";
import { playerStyles } from "../../slide-runtime/player-styles";
import slideBridgeScript from "../../slide-runtime/slide-bridge.js?raw";

export interface HtmlExportLabels {
  previous: string;
  next: string;
  fullscreen: string;
  controls: string;
  /** Presenter view, overview grid and jump labels (English when missing). */
  presenter?: Partial<PresenterLabels>;
}

export interface PresenterLabels {
  presenterView: string;
  overview: string;
  goTo: string;
  current: string;
  nextSlide: string;
  end: string;
  notes: string;
  noNotes: string;
  timer: string;
  start: string;
  pause: string;
  reset: string;
  laser: string;
  laserHint: string;
  step: string;
  popupBlocked: string;
}

const DEFAULT_PRESENTER_LABELS: PresenterLabels = {
  presenterView: "Presenter view (P)",
  overview: "Overview (G)",
  goTo: "Go to slide",
  current: "Current slide",
  nextSlide: "Next",
  end: "End of the presentation",
  notes: "Notes",
  noNotes: "No notes for this slide.",
  timer: "Timer",
  start: "Start",
  pause: "Pause",
  reset: "Reset",
  laser: "Laser (L)",
  laserHint: "Move the mouse over the slide to point.",
  step: "Step",
  popupBlocked: "The presenter view was blocked: allow pop-ups for this page."
};

export interface HtmlExportOptions {
  scope: ExportScope;
  labels: HtmlExportLabels;
  /** Speaker notes are private: they are written in the file only when asked. */
  withNotes?: boolean;
  /** BCP 47 language of the presentation, written on <html lang>. */
  language?: string;
  /**
   * True when the player runs inside PMaker (Present button): Escape asks
   * the editor to close it instead of only leaving full screen.
   */
  embedded?: boolean;
}

export interface HtmlExportResult {
  html: string;
  slideCount: number;
  /** Hosts the slides load from the internet: they will not work offline. */
  externalHosts: string[];
  missingSlides: string[];
}

/**
 * Builds one self-contained HTML file that presents the selected slides:
 * every stylesheet, script, image and native overlay is embedded, together
 * with the player (steps, keyboard / click / touch, full screen).
 */
export function exportPresentationHtml(
  document: PmakerDocument,
  options: HtmlExportOptions
): HtmlExportResult {
  const { manifest } = document;
  const selected = selectSlidesForExport(manifest, options.scope);
  const externalHosts = new Set<string>();
  const missingSlides: string[] = [];
  const slides: Array<{ id: string; title: string; chapter: string; html: string; notes: string; presenter?: { name: string; color: string } }> = [];
  const notes = options.withNotes ? readAllSlideNotes(document) : {};
  const presenters = new Map((manifest.presenters ?? []).map((presenter) => [presenter.id, presenter]));

  function presenterFor(chapterId: string, slideId: string): { name: string; color: string } | undefined {
    const chapter = manifest.chapters.find((candidate) => candidate.id === chapterId);
    const slide = chapter?.slides.find((candidate) => candidate.id === slideId);
    const id = chapter && slide ? effectivePresenterId(chapter, slide) : undefined;
    const presenter = id ? presenters.get(id) : undefined;
    return presenter ? { name: presenter.name, color: presenter.color } : undefined;
  }

  for (const entry of selected) {
    const file = document.files.find((candidate) => candidate.path === entry.slide.file);
    if (!file) {
      missingSlides.push(entry.slide.title ?? entry.slide.file);
      continue;
    }

    const parsed = createStandaloneSlideDocument(
      document,
      entry.slide.file,
      new TextDecoder().decode(file.data)
    );
    collectExternalHosts(parsed, externalHosts);

    const bridge = parsed.createElement("script");
    bridge.setAttribute("data-pmaker-player-bridge", "");
    bridge.textContent = slideBridgeScript;
    parsed.head.prepend(bridge);

    slides.push({
      id: entry.slide.id,
      title: entry.slide.title ?? "",
      chapter: entry.chapterTitle,
      html: "<!doctype html>\n" + parsed.documentElement.outerHTML,
      notes: notes[entry.slide.id] ?? "",
      presenter: presenterFor(entry.chapterId, entry.slide.id)
    });
  }

  const theme = readDeckTheme(document);
  const palette = theme.palette;
  const bandFont = hasDeckTheme(document) ? themeBodyFont(theme) : undefined;
  const overlays = getPresentationSettings(manifest).overlays
    .filter((overlay) => overlay.enabled)
    .map((overlay) => overlay.type === "slide-counter"
      ? {
          id: overlay.id,
          type: overlay.type,
          format: overlay.format,
          css: getOverlayCssDeclarations(overlay),
          hiddenOn: overlay.hiddenOn ?? []
        }
      : {
          id: overlay.id,
          type: overlay.type,
          css: getBandCssDeclarations(overlay, manifest.slideSize.height, palette, bandFont),
          html: getBandHtml(overlay, overlay.logo ? fileDataUrl(document, overlay.logo) : undefined),
          hiddenOn: overlay.hiddenOn ?? []
        });

  const deckData = {
    title: manifest.title,
    labels: { ...DEFAULT_PRESENTER_LABELS, ...options.labels.presenter },
    presenterSource: presenterScript,
    presenterCss: presenterStyles,
    language: options.language ?? manifest.language ?? "en",
    embedded: options.embedded === true,
    slideSize: manifest.slideSize,
    slides,
    overlays,
    constraints: getPresentationLayoutConstraints(manifest)
  };

  const labels = options.labels;
  const presenterLabels: PresenterLabels = { ...DEFAULT_PRESENTER_LABELS, ...options.labels.presenter };
  const title = manifest.title.trim() || "PMaker";
  const html = `<!doctype html>
<html lang="${escapeAttribute(options.language ?? "en")}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="PMaker">
<title>${escapeText(title)}</title>
<style>
${playerStyles}
</style>
</head>
<body>
<div id="pm-stage">
<iframe id="pm-frame" title="${escapeAttribute(title)}" sandbox="allow-scripts allow-popups" referrerpolicy="no-referrer" allow="fullscreen"></iframe>
<div id="pm-overlays" aria-hidden="true"></div>
</div>
<nav id="pm-controls" aria-label="${escapeAttribute(labels.controls)}">
<button id="pm-previous" type="button" title="${escapeAttribute(labels.previous)}" aria-label="${escapeAttribute(labels.previous)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 5-7 7 7 7"/></svg></button>
<span id="pm-position" aria-live="polite"></span>
<button id="pm-next" type="button" title="${escapeAttribute(labels.next)}" aria-label="${escapeAttribute(labels.next)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 5 7 7-7 7"/></svg></button>
<button id="pm-grid-toggle" type="button" title="${escapeAttribute(presenterLabels.overview)}" aria-label="${escapeAttribute(presenterLabels.overview)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/></svg></button>
<button id="pm-presenter" type="button" title="${escapeAttribute(presenterLabels.presenterView)}" aria-label="${escapeAttribute(presenterLabels.presenterView)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h12v9H3zM17 8h4v9h-8M7 18h4"/></svg></button>
<button id="pm-fullscreen" type="button" title="${escapeAttribute(labels.fullscreen)}" aria-label="${escapeAttribute(labels.fullscreen)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button>
</nav>
<div id="pm-grid" hidden></div>
<div id="pm-goto" hidden></div>
<script type="application/json" id="pm-deck">${serializeJsonForScript(deckData)}</script>
<script>
${playerScript}
</script>
</body>
</html>
`;

  return {
    html,
    slideCount: slides.length,
    externalHosts: Array.from(externalHosts).sort(),
    missingSlides
  };
}

const EXTERNAL_URL = /^(?:https?:)?\/\//i;

function collectExternalHosts(parsed: Document, hosts: Set<string>): void {
  const add = (value: string | null): void => {
    if (!value || !EXTERNAL_URL.test(value.trim())) return;
    try {
      hosts.add(new URL(value.trim(), "https://localhost/").hostname);
    } catch {
      // Ignore malformed URLs.
    }
  };

  parsed.querySelectorAll("script[src], img[src], video[src], audio[src], source[src], iframe[src], embed[src]")
    .forEach((element) => add(element.getAttribute("src")));
  parsed.querySelectorAll('link[href]').forEach((element) => {
    const rel = (element.getAttribute("rel") ?? "").toLowerCase();
    if (/stylesheet|preload|icon|modulepreload/.test(rel)) add(element.getAttribute("href"));
  });
  const cssUrl = /(?:url\(\s*["']?|@import\s+["'])((?:https?:)?\/\/[^"')\s]+)/gi;
  const scan = (css: string | null): void => {
    if (!css) return;
    for (const match of css.matchAll(cssUrl)) add(match[1] ?? null);
  };
  parsed.querySelectorAll("style").forEach((style) => scan(style.textContent));
  parsed.querySelectorAll("[style]").forEach((element) => scan(element.getAttribute("style")));
  parsed.querySelectorAll("script:not([src])").forEach((script) => {
    // Scripts that inject a CDN (MathJax, fonts…) are reported too.
    for (const match of (script.textContent ?? "").matchAll(/["'](https:\/\/[^"'\s]+)["']/g)) add(match[1] ?? null);
  });
}

/** JSON inside <script>: "<" is escaped so no "</script>" or "<!--" can close it. */
function serializeJsonForScript(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function escapeText(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function escapeAttribute(value: string): string {
  return escapeText(value).replace(/"/g, "&quot;");
}
