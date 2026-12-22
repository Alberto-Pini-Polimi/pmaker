import type { DeckPalette } from "./deck-theme";

/**
 * A graphic style created by the user or the AI, used like the built-in ones.
 * It only changes the look of the component catalog: its colours go through
 * the --pm-* variables, so that it works with every palette, and what could
 * move or hide the content of a slide is removed when it is read.
 */
export interface CustomGraphicStyle {
  name: string;
  description: string;
  radius: string;
  border: string;
  shadow: string;
  cardBackground: string;
  fontHeading: string;
  fontBody: string;
  headingWeight: number;
  headingTracking: string;
  css: string;
}

const MAX_CSS_RULES = 40;
const MAX_VALUE = 600;

/** Properties that would break the layout of the slides already written. */
const LAYOUT = /^(?:position|display|width|height|min-|max-|margin|overflow|inset|left|right|top|bottom|z-index|float|clear|grid|flex|order|align-|justify-|place-|gap|row-gap|column|animation|transition|transform|translate|scale|rotate|zoom|visibility|opacity|pointer-events|content|font-size|font$|all$|behavior|cursor|container|contain|offset|will-change|white-space|writing-mode|direction)/;
/** A decoration (::before, ::after) may be placed freely. */
const DECORATION = /^(?:animation|transition|visibility|pointer-events|z-index|all$|behavior|cursor|will-change)/;

export function sanitizeCustomStyle(value: unknown): CustomGraphicStyle | undefined {
  if (!value || typeof value !== "object") return undefined;
  const raw = value as Record<string, unknown>;
  const css = sanitizeStyleCss(Array.isArray(raw.css) ? raw.css.filter((rule) => typeof rule === "string").join("\n") : typeof raw.css === "string" ? raw.css : "");
  const given = ["radius", "border", "shadow", "cardBackground", "fontHeading", "fontBody"].filter((key) => cleanValue(raw[key]) !== undefined);
  if (!css && given.length < 2) return undefined;
  const weight = Number(raw.headingWeight);
  const radius = cleanValue(raw.radius) ?? "10px";
  return {
    name: text(raw.name, 40) || "Style",
    description: text(raw.description, 90),
    radius: /^\d+(?:\.\d+)?$/.test(radius) ? `${radius}px` : radius,
    border: cleanValue(raw.border) ?? "0 solid transparent",
    shadow: cleanValue(raw.shadow) ?? "none",
    cardBackground: cleanValue(raw.cardBackground) ?? "var(--pm-surface)",
    fontHeading: cleanValue(raw.fontHeading) ?? "system-ui, sans-serif",
    fontBody: cleanValue(raw.fontBody) ?? "system-ui, sans-serif",
    headingWeight: weight >= 100 && weight <= 1000 ? Math.round(weight) : 700,
    headingTracking: /^-?[\d.]+(?:em|px)$/.test(String(raw.headingTracking).trim()) ? String(raw.headingTracking).trim() : "0",
    css
  };
}

/** Keeps the rules on the pm-* components, without the properties that would break a slide or reach the network. */
export function sanitizeStyleCss(css: string): string {
  const rules: string[] = [];
  for (const [, selectorList, body] of withoutAtRules(css.replace(/\/\*[\s\S]*?\*\//g, "")).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selectors = selectorList!.split(",").map((selector) => selector.trim()).filter((selector) => /^\.pm-[\w-]+[\w\s.:>+~*()-]*$/.test(selector) && !/pm-(?:anim|step|delay)/.test(selector));
    if (!selectors.length) continue;
    for (const decoration of [true, false]) {
      const group = selectors.filter((selector) => /::?(?:before|after)$/.test(selector) === decoration);
      const declarations = body!.split(";").map((declaration) => {
        const colon = declaration.indexOf(":");
        const property = declaration.slice(0, colon).trim().toLowerCase();
        const value = cleanValue(declaration.slice(colon + 1).replace(/!\s*important/i, ""));
        if (colon < 1 || !/^-?[a-z-]+$/.test(property) || value === undefined) return "";
        return (decoration ? DECORATION : LAYOUT).test(property) ? "" : `${property}: ${value};`;
      }).filter(Boolean);
      if (group.length && declarations.length) rules.push(`${group.join(", ")} { ${declarations.join(" ")} }`);
    }
  }
  return rules.slice(0, MAX_CSS_RULES).join("\n");
}

function withoutAtRules(css: string): string {
  return css.replace(/@[\w-]+[^;{}]*(?:;|\{(?:[^{}]|\{[^{}]*\})*\})/g, "");
}

/** Writes the colours of the palette as variables, so that another palette restyles the style too. */
export function withPaletteVariables(value: unknown, palette: DeckPalette): unknown {
  const variables: Array<[string, string]> = [
    [palette.background, "--pm-bg"], [palette.surface, "--pm-surface"], [palette.text, "--pm-text"],
    [palette.muted, "--pm-muted"], [palette.accent, "--pm-accent"], [palette.accent2, "--pm-accent-2"]
  ];
  if (typeof value === "string") {
    return variables.reduce((result, [color, name]) => result.replace(new RegExp(`${color}(?![0-9a-f])`, "gi"), `var(${name})`), value);
  }
  if (Array.isArray(value)) return value.map((entry) => withPaletteVariables(entry, palette));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, withPaletteVariables(entry, palette)]));
  return value;
}

/** One CSS value: no way out of its declaration, no network. */
function cleanValue(value: unknown): string | undefined {
  if (typeof value !== "string" && typeof value !== "number") return undefined;
  const result = String(value).trim().replace(/;$/, "");
  if (!result || result.length > MAX_VALUE || /[;{}<>\\@]|url\s*\(|image-set|expression\s*\(|javascript:|\/\*/i.test(result)) return undefined;
  if (result.split("(").length !== result.split(")").length || result.split('"').length % 2 === 0 || result.split("'").length % 2 === 0) return undefined;
  return result;
}

function text(value: unknown, length: number): string {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, length) : "";
}
