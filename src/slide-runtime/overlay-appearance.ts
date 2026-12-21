import type { PresentationOverlay } from "../core/model/deck-manifest";

/**
 * CSS declarations that draw a native overlay at its saved position, relative
 * to a layer the size of the slide. Shared by the editor preview and the
 * exported HTML player, so both look the same.
 */
export function getOverlayCssDeclarations(overlay: PresentationOverlay): Record<string, string> {
  const { bounds, style } = overlay;
  return {
    left: `${bounds.x * 100}%`,
    top: `${bounds.y * 100}%`,
    width: `${bounds.width * 100}%`,
    height: `${bounds.height * 100}%`,
    color: style.textColor,
    "background-color": hexToRgba(style.backgroundColor, style.backgroundOpacity),
    "font-family": style.fontFamily === "serif"
      ? "Georgia, serif"
      : style.fontFamily === "monospace"
        ? "ui-monospace, SFMono-Regular, Menlo, monospace"
        : "Inter, ui-sans-serif, system-ui, sans-serif",
    "font-size": `${style.fontSize}px`,
    "font-weight": String(style.fontWeight),
    "text-align": style.textAlign,
    "justify-content": style.textAlign === "left"
      ? "start"
      : style.textAlign === "right"
        ? "end"
        : "center",
    padding: `${style.padding}px`,
    border: `${style.borderWidth}px solid ${style.borderColor}`,
    "border-radius": `${style.borderRadius}px`,
    "box-shadow": style.shadow ? "0 4px 16px rgba(0,0,0,.2)" : "none"
  };
}

export function hexToRgba(hex: string, opacity: number): string {
  const value = hex.replace("#", "");
  const red = Number.parseInt(value.slice(0, 2), 16);
  const green = Number.parseInt(value.slice(2, 4), 16);
  const blue = Number.parseInt(value.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${Math.max(0, Math.min(1, opacity))})`;
}

/** Formats the counter text exactly like the editor preview. */
export function formatSlideCounter(
  format: PresentationOverlay["format"],
  current: number,
  total: number
): { current: string; total?: string } {
  const currentText = String(current).padStart(2, "0");
  return format === "current-total"
    ? { current: currentText, total: String(total).padStart(2, "0") }
    : { current: currentText };
}
