import { createDefaultTheme, PALETTE_PRESETS, writeDeckTheme } from "../core/model/deck-theme";
import type { DeckManifest } from "../core/model/deck-manifest";
import type { PmakerDocument } from "../core/model/pmaker-document";
import { SLIDE_NOTES_FILE } from "../core/model/slide-notes";
import { getLanguage, t } from "../i18n/i18n";
import { TUTORIAL_TEXT, type TutorialText } from "./tutorial-text";

/**
 * The guided tour: an ordinary presentation in the language of the interface,
 * built with the component catalog, so that the person can try on it what it
 * explains (write, move, animate, change the style, present).
 */
export function createTutorialDocument(): PmakerDocument {
  const language = getLanguage();
  const text = withButtonNames(TUTORIAL_TEXT[language]);
  const slides = tutorialSlides(text);
  const chapter = (index: number, from: number, to: number, presenterId?: string): DeckManifest["chapters"][number] => ({
    id: `tour-chapter-${index + 1}`,
    title: text.chapters[index]!,
    ...(presenterId ? { presenterId } : {}),
    slides: slides.slice(from, to).map(({ id, title }) => ({ id, file: `slides/${id}.html`, title }))
  });
  const encoder = new TextEncoder();
  const document: PmakerDocument = {
    manifest: {
      formatVersion: 1, id: "pmaker-guided-tour", title: text.deck, language, slideSize: { width: 1280, height: 720 },
      presenters: [{ id: "presenter-alex", name: "Alex", color: "#4774B4", icon: "A" }, { id: "presenter-sam", name: "Sam", color: "#C47A43", icon: "S" }],
      presentation: { overlays: [{ id: "slide-counter", type: "slide-counter", enabled: true, bounds: { x: .91, y: .92, width: .07, height: .05 }, safeMargin: 16, format: "current-total", style: { fontFamily: "system", fontSize: 16, fontWeight: 600, textAlign: "center", textColor: "#FFFFFF", backgroundColor: "#202020", backgroundOpacity: .82, borderColor: "#FFFFFF", borderWidth: 0, borderRadius: 12, padding: 8, shadow: false } }] },
      chapters: [chapter(0, 0, 3), chapter(1, 3, 7, "presenter-alex"), chapter(2, 7, 9, "presenter-sam")]
    },
    files: [
      ...slides.map(({ id, title, css, body }) => ({ path: `slides/${id}.html`, data: encoder.encode(slidePage(language, title, css, body)) })),
      { path: SLIDE_NOTES_FILE, data: encoder.encode(JSON.stringify({ "tour-present": text.present.speaker }, null, 2)) }
    ]
  };
  writeDeckTheme(document, { ...createDefaultTheme(), palette: { ...PALETTE_PRESETS.find((palette) => palette.id === "forest")! } });
  return document;
}

/** The tour names the buttons exactly as the interface does. */
function withButtonNames(text: TutorialText): TutorialText {
  const names: Record<string, string> = {
    create: t("Create in 3 steps"), connect: t("Connect Claude"), ai: t("AI"), block: t("Block"), annotate: t("Annotate"),
    harmonise: t("Harmonise the changes"), style: t("Style"), overlays: t("Overlays"), present: t("Present"),
    notes: t("Speaker notes"), save: t("Save"), html: t("Export as HTML"), new: t("New presentation")
  };
  const fill = (value: unknown): unknown => typeof value === "string"
    ? value.replace(/\{(\w+)\}/g, (whole, key: string) => names[key] ?? whole)
    : Array.isArray(value) ? value.map(fill)
      : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, fill(entry)])) : value;
  return fill(text) as TutorialText;
}

interface TutorialSlide {
  id: string;
  title: string;
  css: string;
  body: string;
}

function tutorialSlides(x: TutorialText): TutorialSlide[] {
  const head = (chapter: number, title: string, text: string): string => `
  <header class="head" data-pm-block="title">
    <p class="pm-eyebrow">${x.chapters[chapter]}</p>
    <h1 class="pm-title">${title}</h1>
    <p class="pm-subtitle">${text}</p>
  </header>`;
  const card = (id: string, [title, text]: [string, string], attributes = "", before = ""): string => `
    <div class="pm-card" data-pm-block="${id}"${attributes}>${before}<h3 class="pm-card-title">${title}</h3><p>${text}</p></div>`;
  const steps = (id: string, [title, lines]: [string, string[]]): string => `
    <div class="pm-card" data-pm-block="${id}"><h3 class="pm-card-title">${title}</h3><ol>${lines.map((line, index) => `<li><b>${index + 1}</b><span>${line}</span></li>`).join("")}</ol></div>`;

  return [
    {
      id: "tour-welcome", title: x.welcome.title,
      css: `.left{position:absolute;left:96px;top:170px;width:620px}.hint{display:flex;gap:14px;align-items:center;margin-top:34px;font-size:20px;color:var(--pm-muted)}
.key{display:inline-grid;min-width:46px;height:46px;place-items:center;border:var(--pm-border);border-radius:10px;background:var(--pm-surface);color:var(--pm-text);font-size:24px;font-weight:700}
.scene{position:absolute;left:770px;top:130px;width:430px;height:430px}.scene .pm-card{position:absolute;padding:20px;border:var(--pm-border)}
.a{left:20px;top:20px;width:270px}.b{left:150px;top:180px;width:270px}.c{left:10px;top:330px;width:250px}
.bar{height:12px;border-radius:6px;background:var(--pm-accent);margin-bottom:10px}.bar.s{width:60%;background:var(--pm-muted);opacity:.4}
.bars{display:flex;align-items:flex-end;gap:10px;height:80px}.bars i{flex:1;border-radius:5px 5px 0 0;background:var(--pm-accent)}.bars i:nth-child(3){background:var(--pm-accent-2)}`,
      body: `
  <div class="left" data-pm-block="title"><p class="pm-eyebrow">PMaker</p><h1 class="pm-title pm-title-xl" style="font-size:72px">${x.welcome.title}</h1><p class="pm-subtitle">${x.welcome.text}</p>
    <div class="hint"><span class="key">→</span><span>${x.welcome.next}</span><span class="pm-tag">${x.welcome.steps}</span></div><p class="hint" style="margin-top:14px">${x.welcome.try}</p></div>
  <div class="scene" data-pm-block="anim-scene" aria-hidden="true">
    <div class="pm-card pm-soft-shadow a pm-anim-float"><div class="bar" style="width:80%"></div><div class="bar s"></div><div class="bar s" style="width:75%"></div></div>
    <div class="pm-card pm-soft-shadow b pm-anim-drift"><div class="bars pm-anim-wave"><i style="height:40%"></i><i style="height:65%"></i><i style="height:95%"></i><i style="height:55%"></i></div></div>
    <div class="pm-card pm-soft-shadow c pm-anim-float pm-delay-4"><div class="bar" style="width:45%;background:var(--pm-accent-2)"></div><div class="bar s" style="width:90%"></div></div>
  </div>`
    },
    {
      id: "tour-create", title: x.create.title,
      css: `.number{display:grid;width:44px;height:44px;margin-bottom:18px;place-items:center;border-radius:50%;background:var(--pm-accent);color:var(--pm-bg);font-size:20px;font-weight:800}.row .pm-card{min-height:230px}.tip{margin-top:30px}`,
      body: `${head(0, x.create.title, x.create.text)}
  <div class="pm-grid-3 row">${x.create.steps.map((step, index) => card(`step-${index + 1}`, step, ` data-step="${index + 1}"`, `<span class="number">${index + 1}</span>`)).join("")}
  </div>
  <p class="pm-text tip" data-pm-block="tip" data-step="4">${x.create.tip}</p>`
    },
    {
      id: "tour-ai", title: x.ai.title,
      css: `.pm-card{min-height:300px}ol{display:grid;gap:18px;margin:22px 0 0;padding:0;list-style:none}li{display:flex;gap:14px;align-items:center;font-size:21px}li b{display:grid;flex:0 0 34px;height:34px;place-items:center;border-radius:50%;background:color-mix(in srgb,var(--pm-accent) 16%,transparent);color:var(--pm-accent);font-size:16px}`,
      body: `${head(0, x.ai.title, x.ai.text)}
  <div class="pm-grid-2">${steps("copy", x.ai.copy)}${steps("connected", x.ai.connected)}
  </div>`
    },
    {
      id: "tour-edit", title: x.edit.title,
      css: `.two{display:grid;grid-template-columns:1.1fr 1fr;gap:56px}.moves{display:grid;gap:18px;margin:0;padding:0;list-style:none}.moves li{padding-left:18px;border-left:4px solid var(--pm-accent);font-size:19px;color:var(--pm-muted);line-height:1.4}.moves b{display:block;color:var(--pm-text);font-size:22px}
.practice{border-color:var(--pm-accent)}.photo{display:grid;height:130px;margin-top:18px;place-items:center;color:var(--pm-muted);font-size:17px;background:color-mix(in srgb,var(--pm-accent) 10%,transparent)}`,
      body: `${head(1, x.edit.title, x.edit.text)}
  <div class="two">
    <ul class="moves" data-pm-block="gestures">${x.edit.gestures.map(([gesture, effect]) => `<li><b>${gesture}</b>${effect}</li>`).join("")}</ul>
    <div class="pm-card practice" data-pm-block="practice"><p class="pm-eyebrow">${x.edit.practice}</p><h3 class="pm-card-title">${x.edit.practiceTitle}</h3><p>${x.edit.practiceText}</p><div class="pm-image photo" data-pm-image="${x.edit.image}">${x.edit.image}</div></div>
  </div>`
    },
    {
      id: "tour-change", title: x.change.title,
      css: `.pm-card{min-height:150px}.pm-card-title{color:var(--pm-accent)}`,
      body: `${head(1, x.change.title, x.change.text)}
  <div class="pm-grid-2">${x.change.cards.map((entry, index) => card(`way-${index + 1}`, entry)).join("")}
  </div>`
    },
    {
      id: "tour-style", title: x.style.title,
      css: `.top{display:grid;grid-template-columns:1.6fr 1fr;gap:40px;align-items:start}.row .pm-card{min-height:170px}.tip{margin-top:28px}`,
      body: `
  <div class="top">${head(1, x.style.title, x.style.text)}
    <div class="pm-kpi" data-pm-block="figure"><span class="pm-kpi-value">9</span><span class="pm-kpi-label">${x.style.value}</span></div></div>
  <div class="pm-grid-3 row">${x.style.cards.map((entry, index) => card(`style-${index + 1}`, entry)).join("")}
  </div>
  <p class="pm-text tip" data-pm-block="tip">${x.style.tip}</p>`
    },
    {
      id: "tour-organise", title: x.organise.title,
      css: `.row .pm-card{min-height:220px}.pm-card::after{content:"";display:block;width:56px;height:5px;margin-top:22px;border-radius:3px;background:var(--pm-accent)}`,
      body: `${head(1, x.organise.title, x.organise.text)}
  <div class="pm-grid-3 row">${x.organise.cards.map((entry, index) => card(`part-${index + 1}`, entry)).join("")}
  </div>`
    },
    {
      id: "tour-present", title: x.present.title,
      css: `.keys td:first-child{width:150px;font-weight:800;color:var(--pm-accent)}.keys td{padding:14px 20px;font-size:20px}.tip{margin-top:26px}`,
      body: `${head(2, x.present.title, x.present.text)}
  <table class="pm-table keys" data-pm-block="keys" data-step="1"><tbody>${x.present.keys.map(([key, use]) => `<tr><td>${key}</td><td>${use}</td></tr>`).join("")}</tbody></table>
  <p class="pm-text tip" data-pm-block="tip" data-step="2">${x.present.notes}</p>`
    },
    {
      id: "tour-save", title: x.save.title,
      css: `.pm-card{min-height:190px}.end{margin-top:40px;font-size:26px;font-weight:700}`,
      body: `${head(2, x.save.title, x.save.text)}
  <div class="pm-grid-2">${x.save.cards.map((entry, index) => card(`file-${index + 1}`, entry)).join("")}
  </div>
  <p class="pm-text pm-accent end" data-pm-block="end">${x.save.end}</p>`
    }
  ];
}

function slidePage(language: string, title: string, css: string, body: string): string {
  return `<!doctype html>
<html lang="${language}"><head><meta charset="utf-8"><title>${title}</title>
<style>
html,body{width:1280px;height:720px;margin:0;overflow:hidden}
.head{margin-bottom:34px}.head .pm-subtitle{margin-bottom:0}
${css}
</style></head>
<body>
<main class="pm-slide">${body}
</main>
</body></html>`;
}
