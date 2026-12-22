import { describe, expect, it } from "vitest";
import { sanitizeCustomStyle, sanitizeStyleCss } from "../src/core/model/custom-style";
import { createDefaultTheme, PALETTE_PRESETS, sanitizeTheme } from "../src/core/model/deck-theme";
import { readStyleBundle, writeStyleFile } from "../src/core/model/style-file";
import { buildThemeCss, describeStyleSystem } from "../src/features/deck-style/theme-css";

const palette = PALETTE_PRESETS[2]!;
const answer = {
  name: "Night plan",
  custom: {
    name: "Blueprint", description: "Technical drawing on a fine grid", radius: "2px",
    border: "1.5px dashed var(--pm-accent)", shadow: "none", cardBackground: "color-mix(in srgb, var(--pm-surface) 70%, transparent)",
    fontHeading: "'Courier New', monospace", fontBody: "'Segoe UI', sans-serif", headingWeight: 600, headingTracking: "-0.01em",
    css: [`.pm-title { color: ${palette.accent}; }`, ".pm-card::before { content: ''; position: absolute; top: 0; z-index: 9; }"]
  },
  palette: { ...palette }
};

describe("created graphic styles", () => {
  it("removes what would break a slide or reach the network", () => {
    const css = sanitizeStyleCss(`@import url(x.css); @media print { .pm-card { color: red } }
      body { color: red } .pm-card, main { width: 10px; position: fixed; color: var(--pm-text); background: url(https://x.test/a.png) }
      .pm-tag { border-radius: 4px !important } .pm-anim-rise { color: red } .pm-title { color: red</style><script>`);
    expect(css).toBe(".pm-card { color: var(--pm-text); }\n.pm-tag { border-radius: 4px; }");
  });

  it("follows the palette, in the stylesheet and in the prompt", () => {
    const bundle = readStyleBundle(answer)!;
    const theme = sanitizeTheme({ graphicStyle: bundle.graphicStyle, custom: bundle.custom, palette: PALETTE_PRESETS[0] });
    const css = buildThemeCss(theme);
    expect(css).toContain(`--pm-border: 1.5px dashed ${PALETTE_PRESETS[0]!.accent}`);
    expect(css).toContain("color-mix(in srgb, #FFFFFF 70%, transparent)");
    expect(css).toContain(".pm-title { color: var(--pm-accent); }");
    expect(css).not.toContain("z-index: 9");
    expect(describeStyleSystem(theme)).toContain("Blueprint (Technical drawing on a fine grid)");
  });

  it("goes through a file unchanged: both, style only, palette only", () => {
    const bundle = readStyleBundle(answer)!;
    expect(bundle.palette?.id).toBe("night");
    expect(readStyleBundle(JSON.parse(writeStyleFile(bundle)))).toEqual(bundle);
    const { palette: _, ...style } = bundle;
    expect(readStyleBundle(JSON.parse(writeStyleFile(style)))).toEqual(style);
    expect(readStyleBundle(JSON.parse(writeStyleFile({ name: "P", palette })))).toEqual({ name: "P", palette });
    expect(readStyleBundle({ hello: 1 })).toBeUndefined();
    expect(readStyleBundle({ palette: { text: "#000" } })).toBeUndefined();
  });

  it("is kept in theme.json, and falls back when it is unreadable", () => {
    const custom = sanitizeCustomStyle(answer.custom)!;
    const theme = { ...createDefaultTheme(), graphicStyle: "custom" as const, custom, savedStyles: [{ name: "A", graphicStyle: "custom" as const, custom, palette: { ...palette, id: "custom" } }] };
    expect(sanitizeTheme(JSON.parse(JSON.stringify(theme)))).toEqual(theme);
    expect(sanitizeTheme({ graphicStyle: "custom", custom: "x" }).graphicStyle).toBe("minimalist");
  });
});
