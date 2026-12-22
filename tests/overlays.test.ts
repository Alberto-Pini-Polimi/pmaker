// @vitest-environment jsdom
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { FflateArchiveCodec } from "../src/adapters/archive/fflate-archive-codec";
import { exportPresentationHtml } from "../src/adapters/export/html-presentation-export";
import {
  createDefaultBandOverlay,
  createDefaultPresentationSettings,
  validateDeckManifest,
  type SlideCounterOverlay
} from "../src/core/model/deck-manifest";
import { PALETTE_PRESETS, restyleCounterColors } from "../src/core/model/deck-theme";
import { getPresentationLayoutConstraints } from "../src/core/use-cases/presentation-overlays";
import { fillBandTokens, getBandHtml } from "../src/slide-runtime/band-overlay";

function loadLuca() {
  const bytes = new Uint8Array(readFileSync(resolve(__dirname, "../examples/luca-agency-meeting.pmaker")));
  return new FflateArchiveCodec().decode(bytes);
}

describe("general overlays", () => {
  it("keeps header and footer bands and their hidden slides through save and open", () => {
    const document = loadLuca();
    const settings = createDefaultPresentationSettings();
    const header = { ...createDefaultBandOverlay("header"), enabled: true, left: "{chapter}", right: "ACME" };
    const footer = { ...createDefaultBandOverlay("footer"), enabled: true };
    const firstSlide = document.manifest.chapters[0].slides[0].id;
    header.hiddenOn = [firstSlide];
    settings.overlays.push(header, footer);
    document.manifest.presentation = settings;

    const codec = new FflateArchiveCodec();
    const reopened = codec.decode(codec.encode(document));
    const overlays = reopened.manifest.presentation!.overlays;
    expect(overlays.map((overlay) => overlay.type)).toEqual(["slide-counter", "header", "footer"]);
    expect(overlays[1].hiddenOn).toEqual([firstSlide]);
  });

  it("reserves the band zones for the AI, except on slides where the band is hidden", () => {
    const document = loadLuca();
    const settings = createDefaultPresentationSettings();
    settings.overlays[0].enabled = false;
    const header = { ...createDefaultBandOverlay("header"), enabled: true, height: 60, safeMargin: 10, hiddenOn: ["s-hidden"] };
    settings.overlays.push(header);
    document.manifest.presentation = settings;

    const shown = getPresentationLayoutConstraints(document.manifest, "s-other");
    expect(shown.reservedAreas).toHaveLength(1);
    expect(shown.reservedAreas[0].safeArea).toMatchObject({ x: 0, y: 0, width: document.manifest.slideSize.width, height: 70 });
    expect(getPresentationLayoutConstraints(document.manifest, "s-hidden").reservedAreas).toHaveLength(0);
  });

  it("rejects a malformed band", () => {
    const document = loadLuca();
    const settings = createDefaultPresentationSettings();
    settings.overlays.push({ ...createDefaultBandOverlay("footer"), height: 2 });
    document.manifest.presentation = settings;
    expect(() => validateDeckManifest(document.manifest)).toThrow(/height/);
  });

  it("fills tokens and escapes texts", () => {
    const band = { ...createDefaultBandOverlay("footer"), left: "{title} <b>", center: "{slide}/{total}", right: "{date}" };
    const html = fillBandTokens(getBandHtml(band, undefined), { title: "Deck", chapter: "Intro", slide: 3, total: 12, date: "22/12/2026" });
    expect(html).toContain("Deck &lt;b&gt;");
    expect(html).toContain("03/12");
    expect(html).toContain("22/12/2026");
  });

  it("exports bands to the player with their hidden slides", () => {
    const document = loadLuca();
    const settings = createDefaultPresentationSettings();
    settings.overlays.push({ ...createDefaultBandOverlay("header"), enabled: true, hiddenOn: ["x"], right: "ACME" });
    settings.overlays.push({ ...createDefaultBandOverlay("footer"), enabled: true });
    document.manifest.presentation = settings;
    const result = exportPresentationHtml(document, { scope: { kind: "all" }, labels: { previous: "P", next: "N", fullscreen: "F", controls: "C" } });
    if (process.env.PMAKER_EXPORT_OUT) writeFileSync(`${process.env.PMAKER_EXPORT_OUT}/bands.html`, result.html);
    const start = result.html.indexOf('id="pm-deck">') + 'id="pm-deck">'.length;
    const deck = JSON.parse(result.html.slice(start, result.html.indexOf("</script>", start)));
    const header = deck.overlays.find((overlay: { type: string }) => overlay.type === "header");
    expect(header.hiddenOn).toEqual(["x"]);
    expect(header.html).toContain("{chapter}");
    expect(deck.slides[0].chapter).toBeTruthy();
  });

  it("makes the counter follow a palette change", () => {
    const counter = createDefaultPresentationSettings().overlays[0] as SlideCounterOverlay;
    const [paper, night] = [PALETTE_PRESETS.find((p) => p.id === "paper")!, PALETTE_PRESETS.find((p) => p.id === "night")!];
    restyleCounterColors(counter.style, paper, paper);
    expect(counter.style.textColor).toBe(paper.text);
    restyleCounterColors(counter.style, paper, night);
    expect(counter.style.textColor).toBe(night.text);
    expect(counter.style.backgroundColor).toBe(night.surface);
  });
});

import { checkBlockOnlyChange, listSlideBlocks } from "../src/features/slide-blocks/block-edit";
import { applyBandProposal, sanitizeBandProposal } from "../src/features/presentation-overlays/band-proposal";

describe("local overlays (blocks)", () => {
  const slide = `<!doctype html><html><head><style>.a{}</style></head><body><main class="pm-slide">
    <h1 class="pm-title" data-pm-block="title">Hello</h1>
    <div class="pm-grid-2" data-pm-block="cards"><div class="pm-card">A</div><div class="pm-card">B</div></div>
  </main></body></html>`;

  it("lists the blocks of a slide", () => {
    expect(listSlideBlocks(slide).map((block) => block.id)).toEqual(["title", "cards"]);
  });

  it("accepts a change limited to the block, CSS included", () => {
    const after = slide.replace('<div class="pm-card">B</div>', '<div class="pm-card">B</div><div class="pm-card">C</div>')
      .replace(".a{}", ".a{} [data-pm-block=\"cards\"]{gap:10px}");
    expect(checkBlockOnlyChange(slide, after, "cards")).toEqual({ ok: true });
  });

  it("refuses an answer that touches another block or drops the block", () => {
    const touched = slide.replace("Hello", "Bonjour").replace(">A<", ">AA<");
    expect(checkBlockOnlyChange(slide, touched, "cards")).toEqual({ ok: false, reason: "outside-changed" });
    const dropped = slide.replace(' data-pm-block="cards"', "");
    expect(checkBlockOnlyChange(slide, dropped, "cards")).toEqual({ ok: false, reason: "missing-block" });
  });
});

describe("AI overlay proposal", () => {
  it("keeps valid fields and makes the bands follow the theme", () => {
    const proposal = sanitizeBandProposal({ header: { enabled: true, left: "{chapter}", height: 999, junk: 1 }, footer: "x" });
    expect(proposal).toEqual({ header: { enabled: true, left: "{chapter}", height: 120 } });
    const settings = applyBandProposal(undefined, proposal!);
    const header = settings.overlays.find((overlay) => overlay.type === "header")!;
    expect(header).toMatchObject({ enabled: true, left: "{chapter}", height: 120, style: { colors: "theme" } });
  });
});
