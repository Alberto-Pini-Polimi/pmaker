export type HeaderFooterPresetTarget = "header" | "footer";

export interface HeaderFooterHtmlPreset {
  id: string;
  name: string;
  html: string;
}

export interface HeaderFooterPresetPalette {
  foreground: string;
  surface: string;
  accent: string;
  accent2: string;
}

export function createHeaderFooterHtmlPresets(
  target: HeaderFooterPresetTarget,
  palette: HeaderFooterPresetPalette
): HeaderFooterHtmlPreset[] {
  const ink = palette.foreground;
  const surface = palette.surface;
  const accent = palette.accent;
  const accent2 = palette.accent2;

  if (target === "header") {
    return [
      {
        id: "editorial-title",
        name: "Editorial",
        html: '<div style="display:flex;align-items:center;gap:14px;width:100%;height:100%;padding:0 24px;color:' + ink + ';font-family:Inter,system-ui,sans-serif">' +
          '<span style="width:4px;height:38px;flex:none;border-radius:4px;background:' + accent + '"></span>' +
          '<div style="display:flex;min-width:0;flex-direction:column;gap:3px">' +
          '<span style="font-size:9px;font-weight:750;letter-spacing:.16em;text-transform:uppercase;color:' + accent + '">PRESENTATION</span>' +
          '<strong style="overflow:hidden;font-size:20px;font-weight:720;line-height:1.15;text-overflow:ellipsis;white-space:nowrap">{{pmaker.deck.title}}</strong>' +
          '</div></div>'
      },
      {
        id: "quiet-brand",
        name: "Quiet brand",
        html: '<div style="display:flex;align-items:center;gap:12px;width:100%;height:100%;padding:0 22px;color:' + ink + ';font-family:Inter,system-ui,sans-serif">' +
          '<span style="display:grid;width:30px;height:30px;flex:none;place-items:center;border-radius:9px;background:' + ink + ';color:' + surface + ';font-size:15px;font-weight:800">✳</span>' +
          '<strong style="min-width:0;overflow:hidden;font-size:17px;font-weight:680;text-overflow:ellipsis;white-space:nowrap">{{pmaker.deck.title}}</strong>' +
          '<span style="margin-left:auto;flex:none;color:' + accent2 + ';font-size:9px;font-weight:750;letter-spacing:.12em">OVERVIEW</span>' +
          '</div>'
      },
      {
        id: "chapter-heading",
        name: "Chapter",
        html: '<div style="display:flex;align-items:flex-end;justify-content:space-between;gap:20px;width:100%;height:100%;padding:0 24px 10px;color:' + ink + ';font-family:Inter,system-ui,sans-serif;border-bottom:1px solid ' + accent + '33">' +
          '<div style="display:flex;min-width:0;flex-direction:column;gap:4px">' +
          '<span style="color:' + accent + ';font-size:9px;font-weight:750;letter-spacing:.15em">CHAPTER {{pmaker.chapter.current}} / {{pmaker.chapter.total}}</span>' +
          '<strong style="overflow:hidden;font-size:19px;font-weight:720;text-overflow:ellipsis;white-space:nowrap">{{pmaker.chapter.title}}</strong>' +
          '</div><span style="flex:none;font-size:10px;font-weight:650;opacity:.55"> {{pmaker.slide.current}} / {{pmaker.slide.total}} </span></div>'
      }
    ];
  }

  return [
    {
      id: "progress-line",
      name: "Progress line",
      html: '<div style="display:flex;flex-direction:column;justify-content:center;gap:8px;width:100%;height:100%;padding:0 22px;color:' + ink + ';font-family:Inter,system-ui,sans-serif">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:16px">' +
        '<span style="overflow:hidden;font-size:10px;font-weight:620;letter-spacing:.04em;text-overflow:ellipsis;white-space:nowrap">{{pmaker.chapter.title}}</span>' +
        '<span style="flex:none;font-size:11px;font-variant-numeric:tabular-nums"><strong style="font-size:14px">{{pmaker.slide.current}}</strong><span style="opacity:.5"> / {{pmaker.slide.total}}</span></span>' +
        '</div><div style="width:100%;height:3px;overflow:hidden;border-radius:4px;background:' + ink + '20">' +
        '<div style="width:{{pmaker.slide.progress}}%;height:100%;border-radius:4px;background:' + accent + ';transition:width .4s ease"></div>' +
        '</div></div>'
    },
    {
      id: "brand-signature",
      name: "Brand signature",
      html: '<div style="display:flex;align-items:center;gap:11px;width:100%;height:100%;padding:0 20px;color:' + ink + ';font-family:Inter,system-ui,sans-serif">' +
        '<span style="width:8px;height:8px;flex:none;border-radius:50%;background:' + accent2 + ';box-shadow:0 0 0 4px ' + accent2 + '20"></span>' +
        '<div style="display:flex;min-width:0;flex-direction:column;gap:2px">' +
        '<strong style="font-size:9px;font-weight:800;letter-spacing:.14em">YOUR BRAND</strong>' +
        '<span style="font-size:9px;opacity:.58">Ideas, made clear.</span></div>' +
        '<span style="width:1px;height:23px;margin-left:auto;background:' + ink + '25"></span>' +
        '<span style="flex:none;font-size:11px;font-variant-numeric:tabular-nums"><strong style="font-size:15px">{{pmaker.slide.current}}</strong><span style="opacity:.48"> / {{pmaker.slide.total}}</span></span></div>'
    },
    {
      id: "chapter-strip",
      name: "Chapter strip",
      html: '<div style="display:flex;align-items:center;justify-content:space-between;gap:18px;width:100%;height:100%;padding:0 22px;color:' + ink + ';font-family:Inter,system-ui,sans-serif;border-top:1px solid ' + ink + '20">' +
        '<div style="display:flex;min-width:0;align-items:center;gap:9px">' +
        '<span style="flex:none;color:' + accent + ';font-size:9px;font-weight:800;letter-spacing:.1em">0{{pmaker.chapter.current}}</span>' +
        '<span style="overflow:hidden;font-size:10px;font-weight:620;text-overflow:ellipsis;white-space:nowrap">{{pmaker.chapter.title}}</span></div>' +
        '<div style="display:flex;flex:none;align-items:center;gap:12px">' +
        '<span style="width:54px;height:3px;overflow:hidden;border-radius:4px;background:' + ink + '20"><i style="display:block;width:{{pmaker.slide.progress}}%;height:100%;background:' + accent2 + '"></i></span>' +
        '<span style="font-size:10px;font-variant-numeric:tabular-nums"><strong>{{pmaker.slide.current}}</strong><span style="opacity:.5"> / {{pmaker.slide.total}}</span></span>' +
        '</div></div>'
    },
    {
      id: "minimal-page",
      name: "Minimal page",
      html: '<div style="display:flex;align-items:center;justify-content:flex-end;gap:9px;width:100%;height:100%;padding:0 22px;color:' + ink + ';font-family:Inter,system-ui,sans-serif">' +
        '<span style="width:26px;height:1px;background:' + accent + '"></span>' +
        '<span style="font-size:9px;font-weight:650;letter-spacing:.1em;opacity:.58">PAGE</span>' +
        '<strong style="font-size:16px;font-variant-numeric:tabular-nums">{{pmaker.slide.current}}</strong>' +
        '<span style="font-size:10px;opacity:.45">/ {{pmaker.slide.total}}</span></div>'
    }
  ];
}
