import { GRAPHIC_STYLE_IDS, PALETTE_PRESETS, type DeckPalette, type DeckTheme, type GraphicStyleId } from "../../core/model/deck-theme";
import { t, type MessageKey } from "../../i18n/i18n";

export const STYLE_TEXT: Record<GraphicStyleId, { name: MessageKey; description: MessageKey }> = {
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
    button.addEventListener("click", () => onChange({ ...theme, graphicStyle: button.dataset.style as GraphicStyleId }));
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
      if (entry) onChange({ ...theme, graphicStyle: entry.graphicStyle, palette: { ...entry.palette } });
    });
  });
}

function esc(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}
