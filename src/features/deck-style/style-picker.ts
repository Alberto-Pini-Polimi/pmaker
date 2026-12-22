import type { CustomGraphicStyle } from "../../core/model/custom-style";
import { GRAPHIC_STYLE_IDS, PALETTE_PRESETS, type BuiltInStyleId, type DeckPalette, type DeckTheme, type SavedStyle } from "../../core/model/deck-theme";
import { t, type MessageKey } from "../../i18n/i18n";

export const STYLE_TEXT: Record<BuiltInStyleId, { name: MessageKey; description: MessageKey }> = {
  minimalist: { name: "Minimalist", description: "Calm, airy, fine borders" },
  glassmorphism: { name: "Glassmorphism", description: "Frosted glass cards over soft colour" },
  swiss: { name: "Swiss", description: "Strong grid, bold type, no ornament" },
  neumorphism: { name: "Neumorphism", description: "Soft raised surfaces, rounded" },
  brutalism: { name: "Neo-Brutalism", description: "Thick borders, hard shadows, loud" }
};

export function paletteSwatches(palette: DeckPalette): string {
  return [palette.background, palette.surface, palette.text, palette.accent, palette.accent2]
    .map((color) => `<span style="background:${color}"></span>`).join("");
}

/** Name shown for the graphic style of a theme, built in or created. */
export function graphicStyleName(style: Pick<SavedStyle, "graphicStyle" | "custom">): string {
  return style.graphicStyle === "custom" ? style.custom?.name ?? "Style" : t(STYLE_TEXT[style.graphicStyle].name);
}

/** The graphic styles created by the user or the AI, each one once. */
export function customStyles(theme: DeckTheme, saved: SavedStyle[] = theme.savedStyles ?? []): CustomGraphicStyle[] {
  const styles: CustomGraphicStyle[] = [];
  for (const style of [...saved.map((entry) => entry.custom), theme.custom]) {
    if (style && !styles.some((known) => sameCustomStyle(known, style))) styles.push(style);
  }
  return styles;
}

export function sameCustomStyle(a: CustomGraphicStyle | undefined, b: CustomGraphicStyle | undefined): boolean {
  return a === b || JSON.stringify(a) === JSON.stringify(b);
}

/** Card of a created style: its art shows its real borders, shadow and background. */
export function customStyleCard(style: CustomGraphicStyle, index: number, theme: DeckTheme, withDescription: boolean): string {
  const selected = theme.graphicStyle === "custom" && sameCustomStyle(theme.custom, style);
  const p = theme.palette;
  const variables = `--pm-bg:${p.background};--pm-surface:${p.surface};--pm-text:${p.text};--pm-muted:${p.muted};--pm-accent:${p.accent};--pm-accent-2:${p.accent2}`;
  const look = `background:${style.cardBackground};border:${style.border};border-radius:min(9px, ${style.radius});box-shadow:${style.shadow}`;
  return `
    <button type="button" class="style-card${selected ? " is-selected" : ""}" data-custom="${index}" aria-pressed="${selected}" title="${esc(style.description)}">
      <span class="style-card-art" aria-hidden="true" style="${esc(`${variables};background:${p.background}`)}"><i style="${esc(look)}"></i><i style="${esc(look)}"></i></span>
      <strong>${esc(style.name)}</strong>
      ${withDescription ? `<span>${esc(style.description)}</span>` : ""}
    </button>`;
}

/** Compact choice of graphic style and palette, used by "Create in 3 steps". */
export function stylePickerHtml(theme: DeckTheme): string {
  const saved = theme.savedStyles ?? [];
  return `
    <div class="style-cards style-cards-compact" role="group" aria-label="${esc(t("Graphic style"))}">
      ${GRAPHIC_STYLE_IDS.map((id) => `
        <button type="button" class="style-card${theme.graphicStyle === id ? " is-selected" : ""}" data-style="${id}" aria-pressed="${theme.graphicStyle === id}" title="${esc(t(STYLE_TEXT[id].description))}">
          <span class="style-card-art style-art-${id}" aria-hidden="true"><i></i><i></i></span>
          <strong>${esc(t(STYLE_TEXT[id].name))}</strong>
        </button>`).join("")}
      ${customStyles(theme).map((style, index) => customStyleCard(style, index, theme, false)).join("")}
    </div>
    <div class="style-palettes" role="group" aria-label="${esc(t("Colour palette"))}">
      ${PALETTE_PRESETS.map((palette) => `
        <button type="button" class="style-palette${theme.palette.id === palette.id ? " is-selected" : ""}" data-palette="${palette.id}" title="${esc(palette.id)}" aria-label="${esc(palette.id)}" aria-pressed="${theme.palette.id === palette.id}">${paletteSwatches(palette)}</button>`).join("")}
      ${saved.map((entry, index) => `
        <button type="button" class="style-palette" data-saved="${index}" title="${esc(entry.name)}" aria-label="${esc(entry.name)}">${paletteSwatches(entry.palette)}</button>`).join("")}
    </div>`;
}

export function bindStylePicker(root: ParentNode, theme: DeckTheme, onChange: (theme: DeckTheme) => void): void {
  root.querySelectorAll<HTMLButtonElement>("[data-style]").forEach((button) => {
    button.addEventListener("click", () => onChange({ ...theme, graphicStyle: button.dataset.style as BuiltInStyleId, custom: undefined }));
  });
  const customs = customStyles(theme);
  root.querySelectorAll<HTMLButtonElement>("[data-custom]").forEach((button) => {
    button.addEventListener("click", () => onChange({ ...theme, graphicStyle: "custom", custom: customs[Number(button.dataset.custom)] }));
  });
  root.querySelectorAll<HTMLButtonElement>("[data-palette]").forEach((button) => {
    button.addEventListener("click", () => {
      const palette = PALETTE_PRESETS.find((entry) => entry.id === button.dataset.palette);
      if (palette) onChange({ ...theme, palette: { ...palette } });
    });
  });
  root.querySelectorAll<HTMLButtonElement>("[data-saved]").forEach((button) => {
    button.addEventListener("click", () => {
      const entry = theme.savedStyles?.[Number(button.dataset.saved)];
      if (entry) onChange({ ...theme, graphicStyle: entry.graphicStyle, custom: entry.custom, palette: { ...entry.palette } });
    });
  });
}

function esc(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}
