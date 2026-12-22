import { sanitizeCustomStyle, withPaletteVariables, type CustomGraphicStyle } from "./custom-style";
import { GRAPHIC_STYLE_IDS, normalizeHex, PALETTE_PRESETS, type DeckPalette, type GraphicStyleId } from "./deck-theme";

/**
 * A graphic style, a palette, or both, exchanged as one JSON file (.pmstyle).
 * The AI answers in the same format, so its answer can also be imported.
 */
export interface StyleBundle {
  name: string;
  graphicStyle?: GraphicStyleId;
  custom?: CustomGraphicStyle;
  palette?: DeckPalette;
}

export const STYLE_FILE_EXTENSION = ".pmstyle";

const COLOURS = ["background", "surface", "text", "muted", "accent", "accent2"] as const;

export function writeStyleFile(bundle: StyleBundle): string {
  const { name, graphicStyle, custom, palette } = bundle;
  return JSON.stringify({
    format: "pmaker-style",
    version: 1,
    name,
    ...(graphicStyle ? { graphicStyle } : {}),
    ...(graphicStyle === "custom" && custom ? { custom: { ...custom, css: custom.css.split("\n").filter(Boolean) } } : {}),
    ...(palette ? { palette: Object.fromEntries(COLOURS.map((key) => [key, palette[key]])) } : {})
  }, null, 2);
}

/** Undefined when the value holds neither a usable style nor a whole palette. */
export function readStyleBundle(value: unknown): StyleBundle | undefined {
  if (!value || typeof value !== "object") return undefined;
  const raw = value as Record<string, unknown>;
  const palette = readPalette(raw.palette);
  const custom = sanitizeCustomStyle(palette ? withPaletteVariables(raw.custom, palette) : raw.custom);
  const builtIn = GRAPHIC_STYLE_IDS.find((id) => id === raw.graphicStyle);
  if (!palette && !custom && !builtIn) return undefined;
  const name = typeof raw.name === "string" ? raw.name.replace(/\s+/g, " ").trim().slice(0, 40) : "";
  return {
    name: name || custom?.name || "",
    ...(custom ? { graphicStyle: "custom" as const, custom } : builtIn ? { graphicStyle: builtIn } : {}),
    ...(palette ? { palette } : {})
  };
}

function readPalette(value: unknown): DeckPalette | undefined {
  if (!value || typeof value !== "object") return undefined;
  const colors = COLOURS.map((key) => normalizeHex((value as Record<string, unknown>)[key]));
  if (colors.some((color) => !color)) return undefined;
  const preset = PALETTE_PRESETS.find((entry) => COLOURS.every((key, index) => entry[key] === colors[index]));
  return { id: preset?.id ?? "custom", ...Object.fromEntries(COLOURS.map((key, index) => [key, colors[index]])) } as DeckPalette;
}
