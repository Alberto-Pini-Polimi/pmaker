import type { BandOverlay, OverlayBounds } from "../core/model/deck-manifest";
import type { DeckPalette } from "../core/model/deck-theme";
import { hexToRgba } from "./overlay-appearance";

/**
 * Header and footer bands, shared by the editor preview and the exported
 * player so both look the same. The HTML keeps {title}, {chapter}, {slide},
 * {total} and {date} placeholders, filled for each slide.
 */
export function getBandBounds(overlay: BandOverlay, slideHeight: number): OverlayBounds {
  const height = Math.min(1, overlay.height / slideHeight);
  return { x: 0, y: overlay.type === "header" ? 0 : 1 - height, width: 1, height };
}

export function getBandCssDeclarations(overlay: BandOverlay, slideHeight: number, palette: DeckPalette, fontFamily?: string): Record<string, string> {
  const bounds = getBandBounds(overlay, slideHeight);
  const theme = overlay.style.colors === "theme";
  const text = theme ? palette.muted : overlay.style.textColor;
  const background = theme
    ? hexToRgba(palette.surface, overlay.style.backgroundOpacity)
    : hexToRgba(overlay.style.backgroundColor, overlay.style.backgroundOpacity);
  const line = theme ? hexToRgba(palette.text, 0.14) : hexToRgba(overlay.style.textColor, 0.25);
  return {
    left: "0",
    top: `${bounds.y * 100}%`,
    width: "100%",
    height: `${bounds.height * 100}%`,
    display: "grid",
    "grid-template-columns": "1fr auto 1fr",
    "align-items": "center",
    gap: "24px",
    padding: "0 48px",
    "box-sizing": "border-box",
    color: text,
    "background-color": background,
    "font-family": fontFamily ?? 'Inter, "Segoe UI", ui-sans-serif, system-ui, sans-serif',
    "font-size": `${overlay.style.fontSize}px`,
    "font-weight": "600",
    "letter-spacing": "0.01em",
    "white-space": "nowrap",
    [overlay.type === "header" ? "border-bottom" : "border-top"]: overlay.style.divider ? `1px solid ${line}` : "0"
  };
}

/** Inner HTML of a band. `logoSrc` is a data URL (or undefined). */
export function getBandHtml(overlay: BandOverlay, logoSrc: string | undefined): string {
  const logo = logoSrc
    ? `<img class="pm-band-logo" src="${escapeAttribute(logoSrc)}" alt="" style="height:${Math.round(overlay.height * 0.58)}px;width:auto;max-width:220px;object-fit:contain;vertical-align:middle">`
    : "";
  const cell = (text: string, align: string, withLogo: boolean, logoFirst: boolean) => {
    const content = escapeHtml(text);
    const inner = withLogo ? (logoFirst ? logo + (content ? `<span>${content}</span>` : "") : (content ? `<span>${content}</span>` : "") + logo) : content;
    return `<div style="display:flex;align-items:center;gap:14px;justify-content:${align};overflow:hidden;text-overflow:ellipsis">${inner}</div>`;
  };
  return cell(overlay.left, "flex-start", Boolean(logo) && overlay.logoSide === "left", true) +
    cell(overlay.center, "center", false, false) +
    cell(overlay.right, "flex-end", Boolean(logo) && overlay.logoSide === "right", false);
}

export interface BandTokens {
  title: string;
  chapter: string;
  slide: number;
  total: number;
  date: string;
}

export function fillBandTokens(html: string, tokens: BandTokens): string {
  return html.replace(/\{(title|chapter|slide|total|date)\}/g, (_, name: keyof BandTokens) => {
    const value = tokens[name];
    return escapeHtml(typeof value === "number" ? String(value).padStart(2, "0") : value);
  });
}

function escapeHtml(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function escapeAttribute(value: string): string {
  return escapeHtml(value).replaceAll('"', "&quot;");
}
