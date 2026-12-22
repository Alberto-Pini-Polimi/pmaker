import type { DeckPalette, DeckTheme, GraphicStyleId } from "../../core/model/deck-theme";

/**
 * The component catalog and the CSS of a theme. Injected first in every
 * slide (editor preview and exported HTML): slides built with these classes
 * and variables follow any graphic style and palette. Nothing here touches
 * html/body, so slides written without the catalog are not affected.
 */
export const COMPONENT_CATALOG = [
  { name: "pm-slide", use: "root of the slide: the whole canvas, background and inner margins" },
  { name: "pm-eyebrow", use: "small label above a title (chapter, section)" },
  { name: "pm-title", use: "main title (h1/h2); add pm-title-xl for a cover" },
  { name: "pm-subtitle", use: "subtitle or lead paragraph" },
  { name: "pm-text", use: "body text" },
  { name: "pm-card", use: "card: a block with its own surface; contains a pm-card-title and text" },
  { name: "pm-list", use: "bulleted list (ul/ol); pm-list-check for ticks" },
  { name: "pm-kpi", use: "key figure: pm-kpi-value (the number) + pm-kpi-label" },
  { name: "pm-quote", use: "quotation (blockquote) with an optional cite" },
  { name: "pm-image", use: "image or figure with rounded corners; img fills it (object-fit: cover)" },
  { name: "pm-table", use: "data table" },
  { name: "pm-diagram", use: "inline SVG diagram: use currentColor and var(--pm-accent) for strokes and fills" },
  { name: "pm-tag", use: "small pill (category, date, status)" },
  { name: "pm-divider", use: "thin horizontal rule" },
  { name: "pm-grid-2 / pm-grid-3 / pm-grid-4", use: "equal columns with the theme gap" },
  { name: "pm-row / pm-stack", use: "horizontal / vertical flow with the theme gap" },
  { name: "pm-accent / pm-accent-2", use: "text in the accent colours" }
] as const;

export const THEME_VARIABLES = [
  "--pm-bg", "--pm-surface", "--pm-text", "--pm-muted", "--pm-accent", "--pm-accent-2",
  "--pm-border", "--pm-radius", "--pm-shadow", "--pm-gap", "--pm-font-heading", "--pm-font-body"
] as const;

interface StyleTokens {
  radius: string;
  border: (palette: DeckPalette) => string;
  shadow: (palette: DeckPalette) => string;
  cardBackground: (palette: DeckPalette) => string;
  fontHeading: string;
  fontBody: string;
  headingWeight: number;
  headingTracking: string;
  extra: (palette: DeckPalette) => string;
}

const SANS = 'Inter, "Segoe UI", ui-sans-serif, system-ui, sans-serif';

const STYLES: Record<GraphicStyleId, StyleTokens> = {
  minimalist: {
    radius: "10px",
    border: (p) => `1px solid ${mix(p.text, p.background, 0.12)}`,
    shadow: () => "none",
    cardBackground: (p) => p.surface,
    fontHeading: SANS,
    fontBody: SANS,
    headingWeight: 700,
    headingTracking: "-0.03em",
    extra: () => ""
  },
  glassmorphism: {
    radius: "22px",
    border: (p) => `1px solid ${rgba(p.surface, 0.55)}`,
    shadow: (p) => `0 18px 50px ${rgba(p.text, 0.16)}`,
    cardBackground: (p) => rgba(p.surface, 0.42),
    fontHeading: SANS,
    fontBody: SANS,
    headingWeight: 650,
    headingTracking: "-0.02em",
    extra: (p) => `
.pm-slide { background:
  radial-gradient(circle at 12% 18%, ${rgba(p.accent, 0.38)}, transparent 42%),
  radial-gradient(circle at 88% 82%, ${rgba(p.accent2, 0.32)}, transparent 46%),
  var(--pm-bg); }
.pm-card, .pm-kpi, .pm-quote, .pm-table { backdrop-filter: blur(18px) saturate(1.4); -webkit-backdrop-filter: blur(18px) saturate(1.4); }`
  },
  swiss: {
    radius: "0px",
    border: (p) => `2px solid ${p.text}`,
    shadow: () => "none",
    cardBackground: (p) => p.background,
    fontHeading: '"Helvetica Neue", Helvetica, Arial, sans-serif',
    fontBody: '"Helvetica Neue", Helvetica, Arial, sans-serif',
    headingWeight: 800,
    headingTracking: "-0.045em",
    extra: (p) => `
.pm-card { border-width: 0; border-top: 6px solid var(--pm-text); padding-top: 22px; }
.pm-eyebrow { color: var(--pm-accent-2); letter-spacing: 0.02em; text-transform: none; font-weight: 800; }
.pm-kpi-value { color: ${p.accent2}; }
.pm-divider { height: 4px; background: var(--pm-text); }`
  },
  neumorphism: {
    radius: "26px",
    border: () => "0 solid transparent",
    shadow: (p) => `12px 12px 28px ${shade(p.background, -0.14)}, -12px -12px 28px ${shade(p.background, 0.6)}`,
    cardBackground: (p) => p.background,
    fontHeading: '"Nunito", "Segoe UI", ui-rounded, system-ui, sans-serif',
    fontBody: '"Nunito", "Segoe UI", ui-rounded, system-ui, sans-serif',
    headingWeight: 750,
    headingTracking: "-0.02em",
    extra: (p) => `
.pm-tag { box-shadow: inset 3px 3px 7px ${shade(p.background, -0.12)}, inset -3px -3px 7px ${shade(p.background, 0.6)}; background: var(--pm-bg); border: 0; }
.pm-image { box-shadow: var(--pm-shadow); }`
  },
  brutalism: {
    radius: "0px",
    border: (p) => `3px solid ${p.text}`,
    shadow: (p) => `8px 8px 0 ${p.text}`,
    cardBackground: (p) => p.surface,
    fontHeading: '"Arial Black", "Helvetica Neue", Arial, sans-serif',
    fontBody: 'ui-monospace, "Cascadia Mono", Menlo, Consolas, monospace',
    headingWeight: 900,
    headingTracking: "-0.02em",
    extra: (p) => `
.pm-title { text-transform: uppercase; }
.pm-kpi, .pm-tag { background: ${p.accent2}; color: ${readableOn(p.accent2, p)}; }
.pm-kpi .pm-kpi-label { color: inherit; }
.pm-kpi .pm-kpi-value { color: inherit; }
.pm-card-title { background: ${p.accent}; color: ${readableOn(p.accent, p)}; display: inline-block; padding: 2px 8px; }`
  }
};

export function buildThemeCss(theme: DeckTheme): string {
  const p = theme.palette;
  const s = STYLES[theme.graphicStyle];
  return `:root {
  --pm-bg: ${p.background}; --pm-surface: ${s.cardBackground(p)}; --pm-text: ${p.text}; --pm-muted: ${p.muted};
  --pm-accent: ${p.accent}; --pm-accent-2: ${p.accent2};
  --pm-border: ${s.border(p)}; --pm-radius: ${s.radius}; --pm-shadow: ${s.shadow(p)}; --pm-gap: 28px;
  --pm-font-heading: ${s.fontHeading}; --pm-font-body: ${s.fontBody};
}
.pm-slide { position: relative; box-sizing: border-box; width: 100%; height: 100%; min-height: 100vh; padding: 72px 96px;
  background: var(--pm-bg); color: var(--pm-text); font-family: var(--pm-font-body); font-size: 24px; line-height: 1.45; overflow: hidden; }
.pm-slide *, .pm-slide *::before, .pm-slide *::after { box-sizing: border-box; }
.pm-eyebrow { margin: 0 0 14px; color: var(--pm-muted); font-size: 15px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; }
.pm-title { margin: 0 0 20px; font-family: var(--pm-font-heading); font-size: 54px; font-weight: ${s.headingWeight}; line-height: 1.06; letter-spacing: ${s.headingTracking}; color: var(--pm-text); }
.pm-title-xl { font-size: 84px; }
.pm-subtitle { margin: 0 0 24px; color: var(--pm-muted); font-size: 26px; line-height: 1.4; }
.pm-text { margin: 0 0 16px; font-size: 22px; color: var(--pm-text); }
.pm-card { padding: 26px 28px; border: var(--pm-border); border-radius: var(--pm-radius); background: var(--pm-surface); box-shadow: var(--pm-shadow); }
.pm-card-title { margin: 0 0 10px; font-family: var(--pm-font-heading); font-size: 26px; font-weight: ${s.headingWeight}; letter-spacing: ${s.headingTracking}; }
.pm-card p { margin: 0; color: var(--pm-muted); font-size: 18px; }
.pm-list { margin: 0; padding: 0; list-style: none; display: grid; gap: 14px; }
.pm-list > li { position: relative; padding-left: 30px; font-size: 24px; }
.pm-list > li::before { content: ""; position: absolute; left: 4px; top: 0.6em; width: 10px; height: 10px; border-radius: ${theme.graphicStyle === "swiss" || theme.graphicStyle === "brutalism" ? "0" : "50%"}; background: var(--pm-accent); }
.pm-list-check > li::before { content: "✓"; top: 0; width: auto; height: auto; background: none; color: var(--pm-accent); font-weight: 800; }
.pm-kpi { display: flex; flex-direction: column; gap: 6px; padding: 24px 28px; border: var(--pm-border); border-radius: var(--pm-radius); background: var(--pm-surface); box-shadow: var(--pm-shadow); }
.pm-kpi-value { font-family: var(--pm-font-heading); font-size: 64px; font-weight: ${s.headingWeight}; line-height: 1; letter-spacing: ${s.headingTracking}; color: var(--pm-accent); }
.pm-kpi-label { color: var(--pm-muted); font-size: 18px; }
.pm-quote { margin: 0; padding: 28px 34px; border-left: 6px solid var(--pm-accent); border-radius: var(--pm-radius); background: var(--pm-surface); box-shadow: var(--pm-shadow); font-family: var(--pm-font-heading); font-size: 34px; line-height: 1.3; }
.pm-quote cite { display: block; margin-top: 14px; color: var(--pm-muted); font-family: var(--pm-font-body); font-size: 18px; font-style: normal; }
.pm-image { margin: 0; overflow: hidden; border-radius: var(--pm-radius); border: var(--pm-border); }
.pm-image img { display: block; width: 100%; height: 100%; object-fit: cover; }
.pm-table { width: 100%; border-collapse: separate; border-spacing: 0; overflow: hidden; border: var(--pm-border); border-radius: var(--pm-radius); background: var(--pm-surface); box-shadow: var(--pm-shadow); font-size: 19px; }
.pm-table th, .pm-table td { padding: 12px 16px; text-align: left; border-bottom: 1px solid ${mix(p.text, p.background, 0.12)}; }
.pm-table th { color: var(--pm-muted); font-size: 15px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; }
.pm-table tr:last-child td { border-bottom: 0; }
.pm-diagram { color: var(--pm-text); }
.pm-diagram svg { display: block; width: 100%; height: 100%; overflow: visible; }
.pm-tag { display: inline-block; padding: 5px 12px; border: var(--pm-border); border-radius: 999px; background: var(--pm-surface); color: var(--pm-muted); font-size: 14px; font-weight: 700; }
.pm-divider { height: 1px; margin: 24px 0; border: 0; background: ${mix(p.text, p.background, 0.16)}; }
.pm-grid-2, .pm-grid-3, .pm-grid-4 { display: grid; gap: var(--pm-gap); }
.pm-grid-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.pm-grid-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.pm-grid-4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
.pm-row { display: flex; gap: var(--pm-gap); align-items: center; }
.pm-stack { display: flex; flex-direction: column; gap: calc(var(--pm-gap) * 0.6); }
.pm-accent { color: var(--pm-accent); }
.pm-accent-2 { color: var(--pm-accent-2); }
${s.extra(p)}`;
}

/** Description of the style system for the AI prompts. */
export function describeStyleSystem(theme: DeckTheme): string {
  return [
    `Graphic style: ${theme.graphicStyle}. Palette: background ${theme.palette.background}, surface ${theme.palette.surface}, text ${theme.palette.text}, muted ${theme.palette.muted}, accent ${theme.palette.accent}, second accent ${theme.palette.accent2}.`,
    "PMaker injects the theme stylesheet into every slide. Build the slide ONLY with these catalog components and variables, so that changing the graphic style or the palette restyles it automatically:",
    ...COMPONENT_CATALOG.map((component) => `- .${component.name}: ${component.use}`),
    `- CSS variables: ${THEME_VARIABLES.join(", ")}.`,
    "Rules: the outermost element is <main class=\"pm-slide\">. Use var(--pm-…) for every colour, font, radius, border and shadow: never hard-code colours or font families. Your own CSS may only position and size things (grid areas, widths, gaps, absolute placement, font sizes). Do not redefine the catalog classes.",
    "Give every top-level block of the slide (title group, each card, list, figure, chart…) a unique data-pm-block=\"short-id\" attribute: PMaker uses it to let people edit one block at a time."
  ].join("\n");
}

function hexToRgb(hex: string): [number, number, number] {
  const value = hex.replace("#", "");
  return [0, 2, 4].map((index) => Number.parseInt(value.slice(index, index + 2), 16)) as [number, number, number];
}

function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function mix(foreground: string, background: string, amount: number): string {
  const f = hexToRgb(foreground);
  const b = hexToRgb(background);
  const channel = (index: number) => Math.round(b[index]! + (f[index]! - b[index]!) * amount);
  return `rgb(${channel(0)}, ${channel(1)}, ${channel(2)})`;
}

/** Lighter (amount > 0, towards white) or darker (amount < 0, towards black). */
function shade(hex: string, amount: number): string {
  const target = amount > 0 ? 255 : 0;
  const ratio = Math.abs(amount);
  const [r, g, b] = hexToRgb(hex).map((channel) => Math.round(channel + (target - channel) * ratio));
  return `rgb(${r}, ${g}, ${b})`;
}

function readableOn(background: string, palette: DeckPalette): string {
  const [r, g, b] = hexToRgb(background);
  return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? palette.text : "#FFFFFF";
}

/** Body font of the deck's graphic style, used by header and footer bands. */
export function themeBodyFont(theme: DeckTheme): string {
  return STYLES[theme.graphicStyle].fontBody;
}
