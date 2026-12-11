# OPEC deck — slide style contract

Every new slide is one self-contained HTML file. Copy this contract verbatim, then add only
slide-specific CSS after it. The rendered style must match the reference deck
`/Users/mattia/Documents/DeepLearningCourse/presentation/slides/02.SNN/02.Tia/`
(Inter, fixed 1280×720 canvas, small uppercase kicker, oversized headline, muted lead,
teal/coral accents, build reveals) and the already-finished slides
`03-literature/02-where-evidence-splits.html` and `06-conclusions/01-long-run-findings.html`.

## 1. Head skeleton (copy exactly)

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>SLIDE TITLE</title>
<link rel="stylesheet" href="slideui.css">
<script src="slideui.js" defer></script>
<style>:root{
  --bg:#ffffff; --fg:#11151b; --muted:#5b6472; --line:#e2e6ec;
  --accent:#16786e; --accent2:#b8563c; --card:#f5f8fb; --cardline:#dce2ea;
  --font:"Inter","Helvetica Neue",Helvetica,Arial,sans-serif;
}
*{box-sizing:border-box}
html,body{margin:0;height:100%;overflow:hidden;background:#f1f5f9}
.slide-layout{position:absolute;left:50%;top:50%;width:1280px;height:720px;
  transform:translate(-50%,-50%) scale(var(--slide-scale,1));transform-origin:center;
  overflow:hidden;background:var(--bg);color:var(--fg);font-family:var(--font);
  -webkit-font-smoothing:antialiased}
.slide{width:100%;height:100%;padding:34px 52px 54px;display:flex;flex-direction:column}
.kicker{font-size:14px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);
  font-weight:650;margin:0 0 10px;animation:ui-rise .55s cubic-bezier(.22,.61,.36,1) .04s both}
h1{font-size:49px;line-height:1.07;letter-spacing:-.02em;font-weight:760;margin:0 0 16px;
  animation:ui-rise .7s cubic-bezier(.22,.61,.36,1) .1s both}
.lead{font-size:24px;line-height:1.35;color:var(--muted);margin:0 0 24px;max-width:1020px;
  animation:ui-rise .7s cubic-bezier(.22,.61,.36,1) .18s both}
.body{flex:1;min-height:0;display:flex;flex-direction:column}
.icon{width:22px;height:22px;flex:none;stroke:currentColor;fill:none;stroke-width:1.8;
  stroke-linecap:round;stroke-linejoin:round}
.takeaway{border-left:0;background:var(--card);border-radius:0 12px 12px 0;
  padding:16px 24px 16px 29px;font-size:23px;line-height:1.35;margin:20px 0 0;
  max-width:none;text-align:left;color:var(--fg);font-weight:400;position:relative}
.takeaway:before{content:"";position:absolute;left:0;top:0;bottom:0;width:5px;
  background:var(--accent);border-radius:6px 0 0 6px;transform:scaleY(0);transform-origin:top;
  transition:transform .5s cubic-bezier(.22,.61,.36,1) .05s}
.takeaway.step-visible:before{transform:scaleY(1)}
html.show-all .takeaway:before{transform:scaleY(1)}
.takeaway b{color:var(--accent)}
.source{position:absolute;left:52px;right:52px;bottom:12px;font-size:12.5px;color:var(--muted);
  line-height:1.3;animation:ui-rise .55s ease .8s both}
.build [data-step]{opacity:0;transform:translateY(14px);
  transition:opacity .55s cubic-bezier(.22,.61,.36,1),transform .55s cubic-bezier(.22,.61,.36,1)}
.build [data-step].step-visible{opacity:1;transform:none}
html.show-all .build [data-step]{opacity:1!important;transform:none!important;transition:none!important}
html.show-all .step-hidden{visibility:visible!important;opacity:1!important}
@keyframes ui-rise{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
@keyframes ui-pop{from{opacity:0;transform:scale(.55)}to{opacity:1;transform:scale(1)}}
@keyframes ui-draw{to{stroke-dashoffset:0}}
@media(prefers-reduced-motion:reduce){
  .kicker,h1,.lead,.source,[class*=row],[class*=card],[class*=cell],[class*=metric]{animation:none!important}
  .build [data-step]{transition:none!important}
}
/* ---- SLIDE-SPECIFIC CSS GOES HERE ---- */
</style>
<script>
  if (window.__SLIDEUI && window.__SLIDEUI.showAll) document.documentElement.classList.add("show-all");
</script>
</head>
<body>
<!-- SPEAKER NOTES:
Build 1: one line with the concept/question to open with.
Build 2: one line with the key number/claim to say aloud.
Close: take-away and hand-off to the next slide.
-->
<div class="slide-layout"><section class="slide build" data-steps="N">
  <p class="kicker">04 / Methodology</p>
  <h1>HEADLINE CLAIM, SHORT.</h1>
  <p class="lead">One sentence of orientation.</p>

  <div class="body">
    ...
  </div>

  <div class="takeaway" data-step="K"><b>Bold lead-in</b> — the sentence the audience should keep.</div>
  <p class="source">Paper §3 and Table 1.</p>
</section></div>
<script>
(function(){
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll("[data-count]").forEach(function(el){
    var raw = el.getAttribute("data-count"), target = parseFloat(raw);
    var dec = (raw.split(".")[1] || "").length, plus = el.hasAttribute("data-plus");
    var minus = target < 0 ? "\u2212" : (plus ? "+" : "");
    function fmt(v){ return minus + Math.abs(v).toFixed(dec); }
    if (reduce) { el.textContent = fmt(target); return; }
    var start = null, dur = 900;
    function tick(now){
      if (!start) start = now;
      var p = Math.min(1, (now - start) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(target * e);
      if (p < 1) requestAnimationFrame(tick); else el.textContent = fmt(target);
    }
    requestAnimationFrame(tick);
  });
})();
</script>
</body>
</html>
```

## 2. Canvas budget (1280 × 720, never scroll)

- `.slide` padding `34px 52px 54px`; usable content box **1176 × 632 px**.
- Header: kicker (~27 px) + h1 49 px (~68 px incl. margin) + lead 24 px (~56 px) ≈ **150 px**.
- With a `.takeaway` (~70 px + 20 px margin) the `.body` has ≈ **385 px**; without it ≈ **475 px**.
- The bottom **64 px** are a hard **safe zone** (nothing inside `section.slide` may render below
  **y = 656** on the 1280×720 canvas). Only `.source` (absolutely positioned, bottom 12 px), the
  slide counter and the presenter badge may live there. pmaker masks this band at render time:
  any other content that reaches it is simply invisible in preview, Present and Export.
  Never use `position:fixed`, `vw`, `vh`.
- Default sizes: section title inside body 31 px, body copy 21-23 px, table 20-21 px,
  small labels 13-15 px, metric numbers 72-108 px, footnote 12.5 px. Never below 12.5 px,
  never body copy below 18 px.
- Prefer 3-5 content rows / 5-6 table rows / 2-3 panels. If it does not fit, cut content, do not shrink type.

## 3. Components (styles are suggestions; keep the metrics)

- **Kicker**: `03 / Literature review` — chapter number + chapter name, uppercase.
- **Headline**: a claim, not a topic ("Energy and growth agree. FDI and trade do not.").
- **Lead**: one neutral orientation sentence, muted.
- **Stat row**: big number (`78px`, `-.05em`, `font-weight:780`) over an uppercase 13 px label;
  use `data-count` + `data-plus` on numbers worth animating, separators 1 px `--line`.
- **Table**: `border-collapse:collapse`, uppercase 13 px head with 2 px bottom border, 20-21 px cells,
  13-14 px padding, one 1 px `--line` border under each row; highlight the key row/cell with
  `color:var(--accent)` or a `background:var(--card)` row. Never zebra-stripe.
- **Coefficient rows**: label + estimate (`tabular-nums`) + significance marker (`***`, `**`, `*`,
  `n.s.`) + tiny p-value/SE line; positive estimates in `--accent`, negative in `--accent2`,
  insignificant ones in `--muted` with a dashed left rule.
- **Equation strip**: `background:var(--card);border:1px solid var(--cardline);border-radius:14px`.
  Write real LaTeX inside a `.math` wrapper: display formulas as `\[ ... \]` (with `\tag{1}` for
  the number), inline symbols as `\( ... \)`. The shared `slideui.js` loads MathJax (tex-svg, from
  jsdelivr) only on slides that contain these delimiters and keeps math hidden until it is
  typeset (`html.math-pending .math{opacity:0}`); if the CDN is unreachable the raw TeX stays
  readable. Size display math with `.strip .math mjx-container{font-size:158%!important}`
  (160%+ starts to overflow a 1176 px strip). Term explanations as a small legend underneath,
  never as a paragraph.
- **Two columns / 2×2 matrix**: `display:grid;gap:32-48px`; panels `border-top:2px solid` accent.
- **Flow / sequence**: 4-5 numbered nodes on one row with 1 px connectors, or a vertical rail.
- **Icons**: inline `<svg class="icon" viewBox="0 0 24 24">` line icons, 18-26 px, stroke width 1.8.
  No emoji, no icon fonts, no external files.
- **Takeaway**: one sentence, bold lead-in, teal left bar. It is the only sentence allowed to
  repeat the headline idea.
- **Source**: `Paper §3 and Table 1.` / `Paper §2.1.` — always cite the section/table used.

## 4. Builds and motion

- Add `data-step="1"`, `data-step="2"`, … to elements that appear in order; identical numbers
  appear together; `data-steps` on the section = highest step used.
- Only reveal content that benefits from sequence (equation terms, coefficient groups, flow nodes,
  the takeaway). Static titles/leads stay visible. Do not animate every bullet.
- Entrance animations: `ui-rise` staggered 40-80 ms, `ui-pop` for dots/signs, `ui-draw` for arrows
  (`stroke-dasharray:1;stroke-dashoffset:1` + `pathLength="1"`).
- Always add the `prefers-reduced-motion` guard that disables animations and transitions.
- No loops that never settle, no canvas/WebGL, no external JS. The only JS allowed is the
  `show-all` class in `<head>`, the optional count-up snippet, and 3-8 lines that sync a CSS
  state to a reveal (see `06-conclusions/01-long-run-findings.html`).

## 5. Content fidelity (read PRESENTATION_PLAN.md §4)

- English only. One idea per slide; the headline states it, the body proves it.
- Every number must be traceable to the paper text (`paper-text.txt`, Tables 2-7) — never round,
  never invent significance, p-values, countries, rankings or time-series shapes.
- Distinctions that must survive on the slide:
  - FDI long-run coefficient −0.4191 is **negative but not significant**. Never call it significant.
  - Correlations (Table 3) are pairwise descriptions, **not** causal effects and not ARDL estimates.
  - Short run: the differenced FDI/EC/lnGDPG/TRADE terms are **insignificant at the 10% level**;
    D(GHG)(−1) = −0.095 (5%) and the ECT = −0.0307 are significant. Do not say "all short-run terms are insignificant".
  - Trade: one regressor, `TRADE (% of GDP)`; the long-run estimate −0.3667 is significant at 1%.
  - `lnGDPG` is logged GDP per capita, not a growth-rate series.
  - EKC is the **authors' interpretation** in §5, not an estimated inverted-U result.
  - Causality caveat belongs in the limitations slides; use "association"/"estimated effect" elsewhere.
- Attribute the paper's own interpretation ("the authors read this as…") where the plan flags it.
- Add a `<!-- SPEAKER NOTES: … -->` comment before the slide with the oral script:
  **3-5 short lines, max ~60 words, one line per build**. It is a memory aid for the presenter,
  not a verbatim script: each line names the concept, the number(s) to say aloud and any caveat,
  and the last line gives the take-away / hand-off.

## 6. Per-file checklist

- [ ] copied head skeleton, no missing `</html>`
- [ ] `lang="en"`, title = slide title, `data-steps` = max `data-step`
- [ ] `html.show-all` script present; `prefers-reduced-motion` block present
- [ ] all visible text fits the budget above; no content below y = 656 (64 px safe band is masked)
- [ ] numbers checked against the paper text; FDI marked n.s.; correlations labelled pairwise
- [ ] `.source` cites section/table; speaker script present (3-5 lines, ≤60 words, one per build)
