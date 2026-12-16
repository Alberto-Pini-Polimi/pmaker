# Specifica Tecnica: Miglioramento dei System Prompt di Pmaker

**Target:** `presentation/pmaker.html` (`buildSlidePrompt`, `archetypeDirective`, `buildCustomDeckPrompt`, `DECK_OUTLINE_SYSTEM`, `deckFrameworkInfo`, `deckContractSection`, `buildAnnotationPrompt`, `applyAnnotationsWithClaude`)  
**Fonti analizzate:**
- Baseline SlideUI v2: `presentation/sample-deck/00-opening/01-welcome.html` (1 slide)
- Riferimento Corporate / Product / EdTech: `presentation/samples/sample-presentation-2/` (16 slide + `deck-theme.json`, `slideui.css`, `slideui.js`)
- Riferimento Scientifico / Statistico / Narrativo: `presentation/samples/sample-presentation-3/` (`christian/` 10 slide + `fabio/` 9 slide + `slideui.css`, `slideui.js` con libreria `#mm-sprite` e sistema multi-speaker)
- Motore attuale: `presentation/pmaker.html` (`slideRuntime`, `DEFAULT_CSS`, `GLOBAL_STYLE_PRESETS`, `lintSlideAgainstCss` e funzioni AI di generazione/annotazione)

---

## 1. Diagnosi Comparativa: perché c'è un divario tra `sample-deck` e `samples/`

Il confronto tra la slide starter in `sample-deck` (e le regole attuali di `buildSlidePrompt` in `pmaker.html` righe 9233–9403) e le 35 slide di `sample-presentation-2` e `sample-presentation-3` mostra che la differenza qualitativa **non dipende solo dal CSS di base**, ma dall'**architettura cognitiva chiesta all'AI nel system prompt**.

| Dimensione | Stato attuale (`pmaker.html` + `sample-deck`) | Pattern osservati in `sample-presentation-2` | Pattern osservati in `sample-presentation-3` |
|---|---|---|---|
| **Layout & Densità** | Generico (`55–72%` SVG singolo + lista testuale; divieto implicito di multi-card) | Alta varietà: cover asimmetriche, matrici CSS Grid, 3-card pipeline con zoom, dashboard SaaS, hub radiale, timeline curva | Budget esplicito (`<!-- BUDGET: ... -->`) calibrato al pixel su `1280×656` (sopra i `64px` di safe zone) |
| **Copertine e Chiusure** | Preset `title` presente nel menu UI (`L1905–1908`), ma assente da `archetypeDirective` (`L8674–8696`) | Cover asimmetrica (`04-introduction/01`) rispecchiata simmetricamente nella chiusura (`08-vision-and-next-steps/04`) | Cover notturna full-bleed (`christian/01-titolo`) con eco visivo in chiusura (`fabio/09-conclusioni`) + cover data-heavy (`fabio/04`) |
| **Coreografia & Interattività** | Solo `data-steps`/`data-only`/`data-camera`; attributo `[data-interactive]` presente nel runtime (`L3783`) ma **mai comunicato all'AI** | Transizioni `data-step` su box di zoom (`REAL ROW`), flussi SVG e UI simulate | State-machine CSS pure con `:has(.mkN.step-visible)` (`christian/04`, `05`), `<canvas>` 3D interattivo + pillole (`fabio/06`), explorer master-detail con sync bidirezionale `slideui:step` (`fabio/07`) |
| **Animazioni & Export PDF** | `rich` forza `SlideUI.animate(...)` su quasi ogni slide; rischio stato iniziale nascosto in snapshot statici | `@keyframes` CSS (`floatSlow`, `orbit`, `dashFlow`, `waveBars`), `offset-path`, `pathLength="1"`, `<animateMotion>` | `html.on` per animazioni d'ingresso con stato finale a riposo visibile + `html.instant` per anteprime/PDF + CSS `@property` e `[data-count]` |
| **Matematica & Diagrammi** | Formule confinate in `.formula-box` separato dal grafico | Curve quantitative (Ebbinghaus) accoppiate a UI Anki e feature didattiche | Ponte cromatico diretto (`christian/06-amce`): stessi hex tra tabella profilo, scene SVG, `\color{#hex}` + `\underbrace` e card laterali |
| **Onestà dei Dati** | Regola minimale solo in `DECK_OUTLINE_SYSTEM` ("never invent numbers") | Badge `SAMPLE DATA` esplicito su dashboard simulata (`07-three-options/06`) e box `LIMITS` trasparenti | Dimensione campione (`n`), `ρ`/`p`, `"Scale Reality Check"` (`fabio/01`) contro distorsioni visive, e citazioni `.src` standardizzate |
| **Coerenza Inter-Slide** | Ogni slide è generata isolatamente senza "bibbia visiva" di deck | Sistema semantico a 4 colori (teal=nuovo/soluzione, coral=limiti/rimosso, gold=transizione, blue=dati) | Sprite `<symbol>` condiviso (`#mm-sprite` in `slideui.js`) riusato con `<use href="#mm-*">`, road counter e handoff speaker |

---

## 2. Gap Critici Rilevati nei Prompt e nel Codice Attuale

### Gap 1 — Assenza di un Budget Spaziale Esplicito (`<!-- BUDGET -->`)
In `buildSlidePrompt` (`L9233–9403`), l'AI riceve vincoli qualitativi (`~500px` nel body, `44–56px` padding laterale, evitare `--slide-fit`), ma non è istruita a calcolare la somma delle altezze prima di scrivere il DOM.  
Al contrario, `christian/02-perche-il-paper.html` adotta un commento iniziale **`<!-- BUDGET: ... -->`** che dichiara esplicitamente l'allocazione verticale e orizzontale dentro `1280×656` (escludendo i `64px` riservati a counter/footer safe-zone). Senza questo ragionamento esplicito *chain-of-layout*, l'AI genera blocchi che attivano il ridimensionamento automatico `--slide-fit` o sbordano nella zona del counter.

### Gap 2 — Monopolio SVG & Tassonomia Archetipi Incompleta
`buildSlidePrompt` impone di fatto:
- *"ONE custom SVG diagram / apparatus / plot occupying 55–72%"*;
- esclusione implicita di mockup applicativi, griglie multi-card con micro-SVG e diagrammi statistici composti;
- esempi fortemente orientati alla fisica (`Young-Laplace`, `piston`, `capillarity`).

Inoltre `archetypeDirective(kind)` (`L8674–8696`) gestisce solo 5 chiavi (`camera`, `rail`, `simulation`, `evolution`, `editorial`) più `auto`, mentre il menu rapido dell'editor (`L1888–1908`) espone già il preset `title` ("Cover / section") e nei campioni emergono almeno altri 5 archetipi ad altissimo valore:
1. **Cover / Closing coordinati** (asimmetrico o dark full-bleed);
2. **Product / Software UI Mockup** (Anki, Kajabi, SaaS Analytics Dashboard);
3. **Structured Comparison Matrix / Multi-Tile Card Grid** con colonna evidenziata o micro-vignette SVG;
4. **Statistical / Analytical Small Multiples & High-Density Charts** (alluvionali, lollipop, isotype, dendrogrammi, radar, dot-plot di robustezza);
5. **Formula-to-Diagram Color Bridge** e **Master-Detail Interactive Explorer**.

### Gap 3 — Funzionalità del Runtime Invisible all'AI (`[data-interactive]`) & Pattern `:has()`
- **Click hijacking**: in `pmaker.html` (`L3783`), il click handler del runtime ignora l'avanzamento slide **solo** sui selettori `[data-interactive], .interactive-svg`. Poiché `buildSlidePrompt` non documenta questi attributi, qualunque pulsante/filtro/globo/card cliccabile generato dall'AI provoca l'avanzamento involontario alla slide successiva al primo click dell'utente.
- **Dual-Sync obbligatorio**: in `fabio/06-radar.html` e `fabio/07-predittori.html`, gli elementi interattivi rispondono **sia** al click diretto dell'utente sia al cambio step della presentazione (lì tramite evento `slideui:step` di `sample-presentation-3`), così funzionano tanto in una demo live cliccabile quanto in una presentazione lineare da tastiera/telecomando. In SlideUI v2 (`pmaker.html` `L3414–3438`), il meccanismo nativo equivalente è `onBuild(build, prevBuild)` dentro `SlideUI.animate(...)` insieme a `SlideUI.getBuild()`, oltre ai selettori CSS `:has([data-only="k"].active)` / `:has([data-step="k"].on)`. Tuttavia né `[data-interactive]` né `onBuild` vengono spiegati adeguatamente in `buildSlidePrompt` per costruire explorer bidirezionali.
- **State machine CSS con `:has()`**: `christian/04-come-dilemma.html` e `christian/05-perche-amce.html` realizzano coreografie complesse (9 stati, barre che collassano, spostamento pillole, cambio testo) senza script complessi usando `:has(.mkN.step-visible)`. In SlideUI v2 questo pattern va tradotto usando le classi reali del runtime (`[data-step="k"].on` dentro `.build` / `[data-steps]`, oppure `[data-only="k"].active`, oltre a `.step-visible` in modalità legacy `[data-step="N"]`) verificando sempre la resa quando `showAll` attiva tutti i build insieme (`opts.showAll`).

### Gap 4 — Frizione tra `<style>` Locale, Token CSS e `lintSlideAgainstCss`
In `buildSlidePrompt`, all'AI viene consigliato di limitare `<style>` quasi esclusivamente agli stati `[data-build]`/`[data-only]` e di attenersi alle classi di `DEFAULT_CSS`. Nei fatti, **tutte le 35 slide di `samples/`** definiscono classi di layout locali in `<style>` dentro `<head>`.
- `lintSlideAgainstCss` (`L8703–8785`) accetta già le classi dichiarate in `<style>` tramite `slideOwnCss`, ma l'AI non sa chiaramente **quando** creare classi locali e **come** farlo senza rompere `GLOBAL_STYLE_PRESETS` / `GLOBAL_LOOKS` (`L5509–5540`): deve appoggiarsi a `--bg`, `--fg`, `--card`, `--accent`, `--accent2`, `--accent3`, `--muted`, `--line` evitando colori hex arbitrari sui contenitori standard.

### Gap 5 — Eccesso di `SlideUI.animate()`, Fragilità di SMIL in Pausa e Export PDF
- In modalità `rich`, `buildSlidePrompt` forza `SlideUI.animate(...)` su quasi ogni slide (*"Only pure conclusion/summary slides should omit..."*). Nei campioni, oltre l'80% delle slide ottiene fluidità elegante tramite **CSS `@keyframes` leggeri** (`dashFlow`, `floatSlow`, `waveBars`, `pathLength="1"`), usando JS solo dove serve fisica continua, interpolazione di path complessi, canvas 3D o contatori dinamici (`[data-count]`, `animateRho`).
- **Bug latente SMIL vs Pausa/Reduced Motion**: diverse slide in `sample-presentation-2` usano SVG `<animateMotion>`. A differenza delle animazioni CSS (bloccate da `html[data-slideui-paused] { animation-play-state: paused }`) e di `SlideUI.animate()`, `<animateMotion>` SMIL **non si ferma** automaticamente in pausa né sotto `prefers-reduced-motion` a meno di gestione dedicata; pertanto in SlideUI v2 vanno preferiti CSS animations o `SlideUI.along` / `SlideUI.placeDot` dentro `SlideUI.animate`.
- **Stato a riposo per Snapshot/PDF**: le animazioni d'ingresso devono animare *da* (`from`) uno stato iniziale sfalsato *verso* lo stato finale visibile (equivalente a `html.instant` in `sample-presentation-3`), mai lasciare elementi a `opacity: 0` se la slide viene aperta in modalità stampa/`showAll` o snapshot headless.

### Gap 6 — Mancanza di Regia di Deck (`DECK_OUTLINE_SYSTEM` + `deckAiGenerate`)
`DECK_OUTLINE_SYSTEM` (`L8876–8884`) produce solo una lista lineare `{ title, brief }`:
- non definisce un **`visualPlan` condiviso** (ruolo semantico dei 3 accenti `--accent`, `--accent2`, `--accent3`, set di `<symbol>`/icone ricorrenti, legame visivo tra Cover e Closing);
- non assegna esplicitamente `archetype`, `themeVariant` (`light`/`dark`), `interactive`, `densityTarget` per singola slide;
- non prevede un handoff di coerenza quando il deck è diviso in moduli/speaker (come `DECK.exits` / `DECK.speakers` in `sample-presentation-3`).

### Gap 7 — Nessuna Regola di Onestà Visiva dei Dati nel Prompt di Generazione Slide
`buildSlidePrompt` non richiede di:
- aggiungere uno **Scale Reality Check** quando grafici a bolle, aree o zoom rischiano di falsare la percezione degli ordini di grandezza (`fabio/01-individui.html`: confronto `+0.58` vs `+0.091`);
- marcare esplicitamente i dati illustrativi/simulati con **`SAMPLE DATA`** o **`Illustrative`** (`07-three-options/06`, `christian/05-perche-amce`);
- riportare `n`, metriche statistiche (`ρ`, `p`, IC) e una riga fonte standardizzata `.src`.

### Gap 8 — Fragilità di `deckFrameworkInfo`, `buildCustomDeckPrompt` e Ingestione Base64
- `deckFrameworkInfo` (`L8788–8811`) tronca gli esempi di riferimento con `s.html.slice(0, 9000)`. In deck con asset inline pesanti (come i PNG base64 in `fabio/04-distribuzione-globale.html` L238 e `fabio/06-radar.html` L136) o lunghi SVG dati (`fabio/01`, `fabio/05`), lo slice a 9000 caratteri taglia a metà il `<svg>` o il `<body>`, fornendo all'AI codice HTML malformato invece di esempi puliti.
- Inoltre `deckFrameworkInfo` ignora `deck-theme.json` (presente in `sample-presentation-2`) e gli helper condivisi in `slideui.js` (es. `#mm-sprite` o `DECK` in `sample-presentation-3`).

### Gap 9 — `buildAnnotationPrompt` (`L7006–7035`) e `applyAnnotationsWithClaude` (`L7095–7098`)
I prompt di modifica basata su annotazioni canvas descrivono le forme disegnate e chiedono di restituire l'HTML aggiornato, ma:
- non avvertono l'AI di ricalcolare/rispettare `<!-- BUDGET: ... -->`;
- non ricordano di preservare `data-steps`, `data-only`, `data-camera`, `data-interactive` e la sicurezza export/showAll;
- non richiedono di aggiornare `<!-- SPEAKER NOTES: ... -->` quando il contenuto annotato modifica cifre, claim o ordine degli step.

---

## 3. Specifica dei Requisiti di Miglioramento (R1 – R8)

### R1. Pianificazione Preventiva del Budget Spaziale (`<!-- BUDGET: ... -->`)
Inserire in `buildSlidePrompt` e `buildCustomDeckPrompt` l'obbligo di aprire il codice generato (subito dopo `<head>` o prima di `.slide-layout`) con un commento di budget spaziale:
- **Canvas nominale**: `1280 × 720 px`.
- **Altezza utile standard**: `656 px` (`720 - 64` di fascia inferiore safe-zone/counter, salvo slide `cover`/`closing` full-bleed dove l'angolo basso-destro di ~`180×56 px` resta sgombro da testo essenziale).
- **Larghezza utile con padding standard (`48px` per lato)**: `1184 px`.
- **Regola di somma**: l'AI deve dichiarare esplicitamente `head + gap + bodyHeight + bottomBar <= 656` (o ripartizione colonne `colLeft + gap + colRight <= 1184`) e dimensionare righe SVG, font e numero card dentro quei limiti.
- **Densità testuale differenziata per archetipo** (superando il rigido "40–70 parole ovunque"):
  - `cover` / `closing`: ≤ 25 parole + scena full-bleed o asimmetrica.
  - `camera` / `simulation` / `formula-bridge`: 35–70 parole + visuale principale `55–70%`.
  - `ui-mockup` / `editorial` / `stat-viz`: fino a 90–120 parole *solo se* strutturate in micro-etichette, badge, tabelle o card a scansione rapida (`title` max 7 parole per card, max 3–4 card o 3 colonne, con fonte `.src` di 1 riga).

### R2. Tassonomia Estesa a 10 Archetipi di Scena
Espandere sia `<select id="pr-archetype">` (`L2476–2483`) sia `archetypeDirective(kind)` (`L8674–8696`) da 5+1 a **10 archetipi + `auto`**:

1. **`cover` (Copertina / Sezione — allineato anche al preset `title` del menu "+ New")**:
   - Due varianti selettive: *Light Asymmetric* (colonna sinistra con kicker + display title + subtitle + pillola/autore; metà destra dedicata a scena SVG animata/orbitale o illustrazione tematica, stile `sample-presentation-2/04-01`) oppure *Dark Full-Bleed Atmospheric* (sfondo radiale scuro, scena SVG `1280×720` a tutto schermo con soggetto posizionato fuori dalla zona testo, stile `christian/01-titolo` o hero dati tipo `fabio/04`).
   - Imposta il motivo grafico/cromatico che verrà richiamato nella slide `closing`.
2. **`closing` (Chiusura / Q&A / Takeaway finale)**:
   - Richiama visivamente il motivo della copertina (`coverClosingEcho`), affiancandolo a 2–3 next steps o domanda aperta collocata in una zona ad alto contrasto (es. upper-sky zone o card di chiusura), evitando la classica slide vuota con solo "Grazie".
3. **`camera` (Scena SVG persistente + zoom/pan `data-camera`)**:
   - Invariato nel principio, ma con vincolo di leggibilità: ogni zoom `data-camera` deve inquadrare un dettaglio reale ad alta densità dentro l'SVG (non puro testo ingrandito) abbinato a stato `.item`/testo sincronizzato.
4. **`rail` (Split figure + Active Rail step-by-step)**:
   - Visuale a sinistra (58–62%) con elementi collegati ai singoli step + `.steps[data-steps]` o rail a destra (38–42%). Obbligo di evidenziazione bidirezionale: quando avanza lo step a destra, il corrispondente nodo/strato nell'SVG a sinistra si accende o entra in focus.
5. **`simulation` (Apparato / Curva quantitativa + controllo o loop animato)**:
   - Per modelli dinamici, curve di decadimento/crescita, flussi fisici o simulazioni di processo (es. `06-the-method/01` curva di Ebbinghaus + scheda flashcard). Preferenza per geometria guidata da funzioni matematiche reali e movimento fluido controllabile/pausabile.
6. **`evolution` (Timeline curva / Pipeline multi-stadio / Trasformazione cronologica)**:
   - Tracciato continuo orizzontale o curvo SVG sincronizzato verticalmente sopra/sotto con nodi card (`08-vision/03` con puntatori `::before`) oppure pipeline a 3–6 stadi (`07-three-options/04`, `05-03`) o **Hub radiale** con 4 punti cardinali attorno a un nodo centrale (`08-vision/02`).
7. **`editorial` (Confronto strutturato / Matrice CSS Grid / Before-After)**:
   - Sceglie fra tre pattern editoriali ad alto impatto invece della sola doppia colonna con linea verticale:
     - *2-Column Editorial Split + Takeaway*;
     - *Comparison Matrix in CSS Grid* con colonna consigliata evidenziata da backdrop continuo spanning (`07-three-options/01`);
     - *Wide Before vs After Visual Contrast* (`08-vision/01`) dove il "prima" e il "dopo" mostrano metriche parallele visivamente confrontabili.
8. **`ui-mockup` (Product / App / Dashboard Mockup)**:
   - Per mostrare software, flussi LMS/Anki, app o dashboard analitiche (`07-three-options/02`, `03`, `06`).
   - Costruzione in HTML/CSS + micro-SVG nativi (finestre, toolbar, status pill, sparklines, progress bar, micro-tabelle).
   - Badge `SAMPLE DATA` obbligatorio se i numeri dell'interfaccia sono esemplificativi.
9. **`stat-viz` (Visualizzazione Statistica & Analitica)**:
   - Sceglie il grafico statisticamente più onesto in base al tipo di dato:
     - *Flussi/Composizione che cambia*: Diagramma Sankey/Alluvionale (`05-02`).
     - *Ranking / Effetti con segno*: Diverging Bar o Lollipop con icone/bande normative (`christian/09`, `10`).
     - *Matrici molti-a-molti / Eterogeneità*: Bubble Matrix Heatmap + barra obbligatoria **"Scale Reality Check"** (`fabio/01`) o Spread Beams con moltiplicatori (`fabio/03`).
     - *Proporzioni / Pesi campionari*: Isotype / Waffle 100-icone (`fabio/02`).
     - *Validazione / Robustezza*: Small Multiples dot-plot (`christian/08`).
     - *Clustering / Multi-dimensionale*: Dendrogramma o Radar comparativo (`fabio/05`, `06`).
10. **`formula-bridge` (Ponte Cromatico Formula ↔ Concetto ↔ Esempio)**:
    - Specifico per equazioni, stimatori, leggi e derivazioni (`christian/06-amce`, `07-amce-dati`).
    - Associa **exact hex color tokens** a ogni termine dell'equazione (`\color{#hex}{...}` con `\underbrace{...}_{1,2,...}`): lo stesso esadecimale viene applicato ai blocchi corrispondenti nel diagramma/tabella dei dati e alle card numerate di spiegazione visiva accanto.
11. **`interactive-explorer` (Master-Detail & Esploratore Interattivo)**:
    - Usa `[data-interactive="true"]` su controlli cliccabili (rail di selezione `07-predittori`, pillole filtro `06-radar`, bottoni scenario `04-come-dilemma`) collegati a un pannello di dettaglio/visualizzazione sincronizzato.
    - Implementa **dual-sync**: cambia stato sia al click sui controlli (senza avanzare slide) sia al normale avanzamento step/build da tastiera (in SlideUI v2 tramite `SlideUI.animate({ onBuild(build, prevBuild), onFrame(...) })` + `SlideUI.getBuild()`, o nei deck custom tramite l'eventuale evento di step locale come `slideui:step`).

### R3. Politica su CSS Locale (`<style>`), Classi Built-in e Compatibilità Global Style
Aggiornare la sezione CSS/HTML contract in `buildSlidePrompt`:
- **Classi SlideUI v2 vs Classi Locali Semantiche**: consentire sempre l'uso di `<style>` in `<head>` per componenti ad hoc della singola slide (griglie comparative, card con micro-vignette, badge, timeline, pillole, tabelle profilo, dashboard), a patto di:
  1. usare selettori con prefisso/scope pulito (es. `.mx-grid`, `.kpi-row`) e mai sovrascrivere `.slide-layout`, `html`, `body`;
  2. usare esclusivamente CSS custom properties del tema (`var(--bg)`, `var(--fg)`, `var(--card)`, `var(--accent)`, `var(--accent2)`, `var(--accent3)`, `var(--muted)`, `var(--line)`, `var(--radius)`) per sfondi, testi, bordi e accenti principali, così i preset in `GLOBAL_STYLE_PRESETS` e `GLOBAL_LOOKS` (`L5509–5540`) continuano a funzionare;
  3. mantenere tutte le classi compatibili con `lintSlideAgainstCss` (`L8703–8785`: ogni classe usata nel DOM deve esistere in `slideui.css`, in `RUNTIME_CLASSES` o nello `<style>` della slide).
- **Eccezioni cromatiche motivate**: colori esadecimali espliciti sono consentiti solo per (a) codifica semantica fissa di un `formula-bridge` multi-termine, (b) palette dedicate di visualizzazioni statistiche multi-categoria (>3 categorie), o (c) scene immersive `.theme-dark` / `cover`.

### R4. Politica di Movimento, Interattività, Pausa & Sicurezza Export PDF
Sostituire l'attuale regola binaria (`rich` = forza `SlideUI.animate` ovunque / `clicks` = niente JS) con una gerarchia a 3 livelli basata sulla funzione cognitiva del moto:

1. **Livello 1 — Micro-motion ambientale & SVG puro CSS (leggero, default in `rich`)**:
   - `@keyframes` CSS per flussi continui (`dashFlow`, `floatSlow`, `waveBars`), tracciati con `pathLength="1"` (`stroke-dashoffset` → `0`), proprietà interpolate con `@property` e transizioni `.build-path` / `:has()`.
   - **Regola di sicurezza export (`showAll` / PDF / `instant`)**: ogni elemento principale **deve essere leggibile e opaco (`opacity: 1`) nel suo stato di riposo finale** (`animation-fill-mode: both` partendo da `from { opacity: 0; ... }` solo dentro animazioni di entrata, e rispettando `@media (prefers-reduced-motion: reduce)` oltre al salto istantaneo `jumpToBuild(..., true)` attivato da `opts.showAll` o dalla stampa/PDF).
   - **Divieto di SMIL `<animateMotion>` in SlideUI v2** quando è richiesta la pausa precisa: `html[data-slideui-paused]` ferma solo CSS animations e `SlideUI.animate()`. Usare invece animazioni CSS su `offset-path` oppure `SlideUI.along` / `SlideUI.placeDot` dentro `SlideUI.animate()`.
2. **Livello 2 — Coreografia a stati tramite CSS `:has()` + `SlideUI` (`clicks` & `rich`)**:
   - Quando una slide confronta stati mutualmente esclusivi o trasformazioni sullo stesso canvas (es. barra confusa → barra AMCE, cambio modello, cambio pannello), preferire la state-machine via selettori reali SlideUI v2 (`:has([data-only="k"].active)` per stati esclusivi, o `:has([data-step="k"].on)` per stati cumulativi, o `.step-visible` per legacy `[data-step]`) al posto di duplicare intere slide.
   - Prevedere esplicitamente cosa mostrare quando `opts.showAll` porta la slide all'ultimo build (`jumpToBuild` all'ultimo step): usare `[data-only]` per viste mutualmente esclusive (dove in `showAll` resta attivo solo l'ultimo build) invece di accumulare elementi sovrapposti nello stesso box.
3. **Livello 3 — `SlideUI.animate()` / `<canvas>` JS (mirato, non forzato)**:
   - Usarlo quando serve un valore aggiunto reale non ottenibile in CSS: curve fisiche/matematiche dipendenti dal tempo, simulazioni particellari, morphing/aggiornamento contatori numerici (`data-count`), grafici `<canvas>` 3D o explorer con logica incrociata.
   - Qualsiasi controllo cliccabile interno **deve** avere `data-interactive="true"` sull'elemento (o `.interactive-svg` sull'SVG) così il click handler di `pmaker.html` (`L3783`) non cambia slide.

### R5. Regole di Onestà Visiva, Provenienza Dati e Coerenza Numerica
Aggiungere una sezione dedicata obbligatoria in `buildSlidePrompt` e `buildCustomDeckPrompt`:
1. **Zero dati inventati**: ogni cifra, anno, campione (`n`), p-value, correlazione (`ρ`) o citazione deve provenire dal prompt dell'utente / testo fonte.
2. **Etichetta esplicita per dati simulati**: quando il prompt richiede una dashboard, una tabella di esempio o un diagramma illustrativo senza serie reali fornite, etichettare chiaramente il blocco con badge `SAMPLE DATA` o nota `Illustrative example` (mai spacciare esempi didattici per risultati empirici).
3. **Scale Reality Check**: ogni volta che un grafico usa dimensioni a bolla/area, zoom locali su una parte di distribuzione o scale che possono comprimere/esagerare visivamente un divario (`fabio/01-individui.html`), affiancare un mini-indicatore proporzionale comparativo o annotazione di scala reale.
4. **Riga fonte standardizzata (`.src` / footer citazione)**: nelle slide empiriche o basate su paper, includere una riga compatta a basso contrasto in fondo al body (sopra la safe zone) con Autori, Anno, Rivista/Figura o Dataset.
5. **Coerenza cross-elemento**: l'AI deve verificare prima di chiudere la risposta che i numeri nel titolo/claim, nei KPI, nelle etichette SVG e nelle `<!-- SPEAKER NOTES -->` coincidano esattamente.

### R6. Orchestrazione del Deck Completo (`DECK_OUTLINE_SYSTEM` + `deckAiGenerate`)
Potenziare `DECK_OUTLINE_SYSTEM` (`L8876–8884`) affinché pianifichi un deck coeso e non una sequenza scollegata di slide:
- **Estensione dello schema JSON di outline**: oltre a `deckTitle` e `chapters`, includere un oggetto **`visualPlan`**:
  ```json
  {
    "deckTitle": "...",
    "visualPlan": {
      "tone": "editorial | scientific | product | executive",
      "semanticPalette": {
        "accent": "ruolo (es. soluzione / gruppo A / effetto positivo)",
        "accent2": "ruolo (es. limite / rimosso / effetto negativo)",
        "accent3": "ruolo (es. transizione / nota metodologica)"
      },
      "sharedMotifs": ["motivo visivo ricorrente 1", "motivo 2"],
      "coverClosingEcho": "come la slide finale richiama visivamente la copertina"
    },
    "chapters": [
      {
        "title": "...",
        "slides": [
          {
            "title": "Claim sintetico (max ~8-10 parole)",
            "archetype": "cover | camera | rail | simulation | evolution | editorial | ui-mockup | stat-viz | formula-bridge | interactive-explorer | closing",
            "theme": "light | dark",
            "interactive": false,
            "budgetProfile": "hero | diagram-split | multi-card | high-density-viz",
            "brief": "Fatti esatti, numeri, N, confronto visivo e cosa evidenzia ogni eventuale click step"
          }
        ]
      }
    ]
  }
  ```
- **Regole di regia dell'outline**:
  - Prima slide `archetype: "cover"`, ultima slide `archetype: "closing"` con richiamo esplicito a `coverClosingEcho`.
  - Divieto di assegnare lo stesso `archetype` a due slide adiacenti (e divieto dello stesso pattern visivo in 3 slide consecutive).
  - Passaggio automatico di `visualPlan` + ruolo della slide (`archetype`, `budgetProfile`, `previousSlideSummary`) a `deckAiOneSlide` / `buildSlidePrompt`.

### R7. Ottimizzazione Contesto di Capitolo (`deckFrameworkInfo` & `buildCustomDeckPrompt`)
Correggere i limiti tecnici del contesto estratto in `pmaker.html` (`L8788–8865`):
1. **Sanitizzazione prima del taglio (`slice`)**: in `deckFrameworkInfo()`, rimuovere eventuali payload inline pesanti (`data:image/[^;]+;base64,[A-Za-z0-9+/=]+` → segnaposto `[INLINE_IMAGE_OMITTED]`) e commenti eccessivi *prima* di estrarre gli esempi, e selezionare separatamente `<style>` + struttura `<body>` compatta invece di un `slice(0, 9000)` cieco che può troncare a metà `<svg>` o `<script>`.
2. **Estrazione di `deck-theme.json` e sprite condivisi**: se nella cartella/root esiste `deck-theme.json` (stile `sample-presentation-2`) o un registro `<symbol>` condiviso in `slideui.js` (stile `#mm-sprite` in `sample-presentation-3`), estrarne i token cromatici, il font e gli ID `<symbol>` disponibili in modo che l'AI usi `<use href="#...">` anziché ridisegnare icone da zero.
3. **Arricchimento di `buildCustomDeckPrompt`**: iniettare anche per i deck v1/custom la regola del `<!-- BUDGET -->`, la tassonomia di visualizzazione (evitando fallback testuali piatti) e l'uso delle classi ricorrenti reali del capitolo estratte dal CSS del capitolo.

### R8. Miglioramento di `buildAnnotationPrompt` e Editing Iterativo
Aggiornare `buildAnnotationPrompt` (`L7006–7035`) e il system prompt di `applyAnnotationsWithClaude` (`L7095–7098`):
- Dichiarare che la modifica deve mantenere valido il `<!-- BUDGET: ... -->` entro `1280×656` (ricalcolando il commento se il layout cambia).
- Vietare la rimozione involontaria di attributi strutturali (`data-steps`, `data-only`, `data-camera`, `data-interactive`, `.editable`) non toccati dalle annotazioni.
- Richiedere l'aggiornamento coerente di `<!-- SPEAKER NOTES: ... -->` quando testi, dati o ordine dei build vengono modificati tramite annotazioni (inclusi attributi `data-camera-1..K`, `data-steps`, `data-only`, `data-interactive`, `.editable`).

---

## 4. Blueprint dei Nuovi Blocchi di Prompt (Pronti per l'Integrazione)

Questa sezione definisce i testi strutturati da sostituire o innestare nelle funzioni di `presentation/pmaker.html`.

### 4.1 Nuovo `DECK_OUTLINE_SYSTEM` (estende `L8876–8884`)
```text
You are a presentation architect and visual director. From the user's source text, design the outline AND visual system of a clear, persuasive slide deck.
Return ONLY one JSON object in a ```json block, no prose:
{
  "deckTitle": "...",
  "visualPlan": {
    "tone": "editorial | scientific | product | executive",
    "semanticPalette": {
      "accent": "semantic meaning of primary accent color",
      "accent2": "semantic meaning of secondary/contrast accent color",
      "accent3": "semantic meaning of tertiary accent color"
    },
    "sharedMotifs": ["recurring visual metaphor or graphic motif across slides"],
    "coverClosingEcho": "specific visual element connecting slide 1 cover and final closing slide"
  },
  "chapters": [
    {
      "title": "chapter title",
      "slides": [
        {
          "title": "slide headline (the claim, max ~8 words)",
          "archetype": "cover | camera | rail | simulation | evolution | editorial | ui-mockup | stat-viz | formula-bridge | interactive-explorer | closing",
          "theme": "light | dark",
          "interactive": false,
          "budgetProfile": "hero | diagram-split | multi-card | high-density-viz",
          "brief": "1-3 sentences: exact facts/numbers/N/citations from source, visual composition idea, and step choreography."
        }
      ]
    }
  ]
}
Rules:
- First slide must use archetype "cover"; final slide must use archetype "closing" echoing visualPlan.coverClosingEcho.
- One clear claim per slide. Group slides into 2-6 logical chapters.
- Never place the same archetype on two consecutive slides; rotate visual structures intentionally.
- Use ONLY facts, names, sample sizes, and numbers present in the source text; if an illustrative UI mockup or pedagogical example needs placeholder figures, state explicitly in the brief that it must be marked "SAMPLE DATA" or "Illustrative".
- Write titles, semantic labels, and briefs in the requested language (default: language of source text).
```

### 4.2 Nuova `archetypeDirective(kind)` ampliata (estende `L8674–8696`)
Mappa di direttive strutturali per ciascun archetipo (mantenendo retrocompatibilità per `camera`, `rail`, `simulation`, `evolution`, `editorial`, `auto`):

- **`cover`**: Opening or section cover. Choose *Asymmetric Cover* (left editorial column: kicker + impactful headline + concise lead + author/context pill; right 50–55% dedicated animated SVG visual motif or scene) OR *Full-Bleed Atmospheric Dark Cover* (`1280×720` background SVG scene with clear negative-space typography zone and bottom KPI/meta strip). Max ~25 words. Leave bottom-right `180×56 px` clear of critical text.
- **`closing`**: Final synthesis/discussion/Q&A slide. Must echo the opening cover's visual motif in a new resolved state (e.g., transformed artifact, completed arc, receding road) paired with 2–3 next steps or an open guiding question inside a high-contrast zone.
- **`camera`**: Persistent detailed SVG diagram/apparatus with 2–4 `<g>` zones zoomed via `data-camera-1="x y w h"`, `data-camera-2="x y w h"`, ... synced to `[data-only]` captions/callouts. Keep zoomed elements graphic-rich, not plain text boxes.
- **`rail`**: Asymmetric split (`58–62%` SVG figure left, `38–42%` progressive `.steps[data-steps]` or `.rail` right). Highlight corresponding SVG sub-elements via step classes/CSS as each right-side item activates.
- **`simulation`**: Mathematical/physical curve or dynamic process model paired with smooth animated trace (`SlideUI.animate` with `SlideUI.along`/`placeDot` or CSS transitions) plus concrete real-world inset/mini-card grounding the model.
- **`evolution`**: Choose between (a) *Curved 3–4 Node Milestone Timeline* (SVG path + nodes horizontally aligned with cards + top pointers), (b) *Horizontal Multi-Stage Pipeline* (inputs → transforms → outputs), or (c) *Radial Open-Table Hub* (4 corner cards with inward pointers around an animated central SVG hub).
- **`editorial`**: Choose the strongest comparative layout: (a) *2-Column Editorial Split* with divider and `.takeaway`; (b) *CSS Grid Comparison Matrix* with a continuous highlighted column backdrop spanning all rows + shared bottom pill; or (c) *Wide Before vs After Visual Contrast* (`1160×340` split SVG comparing metrics side-by-side).
- **`ui-mockup`**: Realistic HTML/CSS + micro-SVG simulation of an application window, lesson workflow, or analytics dashboard (toolbar, status pills, mini-bars, sparklines, feature rows, `LIMITS` callout). If metrics are synthetic, visibly display a `SAMPLE DATA` badge.
- **`stat-viz`**: High-integrity data visualization tailored to the data type: Sankey/Alluvial flow, diverging lollipop/bar with normative bands, Isotype/Waffle proportion grid, small-multiples robustness dot-plots, or bubble heatmap. When visual scales (area/radius/zoom) could mislead, include a compact `"Scale Reality Check"` true-scale bar. Include sample size `n`, test metrics (`ρ`, `p`), and compact `.src` citation line.
- **`formula-bridge`**: Color-coded visual-mathematical explanation. Assign exact `--accent` / hex colors to each conceptual component and propagate the **exact same color** to: (1) the source diagram/profile table blocks, (2) `\color{#hex}{...}` and indexed `\underbrace{...}_{1,2,...}` terms in LaTeX `\[...\]`, and (3) matching numbered right-hand explanation cards with mini SVGs.
- **`interactive-explorer`**: Master-detail or filterable view using `data-interactive="true"` on clickable pills/tabs/buttons/canvas controls. Implement **dual-sync**: controls must work both via direct click (without advancing the slide) AND stay synchronized with presentation step progress (via `SlideUI.animate({ onBuild(build, prevBuild), onFrame(...) })` / `SlideUI.getBuild()`, or CSS `:has(...)` on `[data-only].active` / `[data-step].on`).
- **`auto`**: Rotate cleanly across the archetypes above based on each slide's narrative role; never repeat the same archetype twice in a row.

### 4.3 Nuovi Moduli di Prompt da Integrare in `buildSlidePrompt(cfg)` (`L9233–9403`)

#### A) Blocco `LAYOUT & PIXEL BUDGET (PRE-FLIGHT CHECK)`
```text
Before writing HTML markup, output a one-line planning comment:
<!-- BUDGET: stage 1280x720 | usable 1184x656 (64px bottom safe-zone) | head ~XXpx + body ~XXXpx + footer/src ~XXpx = XXXpx <= 656px -->
- Design vertically so total content stays comfortably inside 656px height (so --slide-fit scale stays 1.00 and never clips against the bottom counter/safe-zone).
- For full-bleed cover/closing slides, canvas may span 1280x720 provided bottom-right 180x56px has no essential text or KPI values.
- Prefer structured visual density over empty space, and visual variety over repetitive text bullets: cards must have concise titles (<=7 words), crisp spacing, and zero overlapping SVG labels.
```

#### B) Blocco `LOCAL <style> & DESIGN TOKENS CONTRACT`
```text
- You MAY define clean, slide-specific layout classes inside a <style> tag in <head> (comparison matrices, dashboard panels, timeline cards, badge pills, formula bridges, micro-vignettes).
- Scope custom class names to slide components (e.g. .mx-grid, .kpi-strip, .hub-card); never override html, body, or .slide-layout box model.
- Use CSS theme variables var(--bg), var(--fg), var(--card), var(--accent), var(--accent2), var(--accent3), var(--muted), var(--line), var(--radius) for structural surfaces and primary accents so global theme switching stays intact.
- Use literal hex colors ONLY when fixed semantic color-coding is required (e.g. multi-term formula-to-diagram color mapping or >=4 distinct categorical data series).
- Every CSS class used in the slide HTML must be defined either in slideui.css (built-in SlideUI v2 classes) or in this slide's <style> so CSS linting passes cleanly.
```

#### C) Blocco `INTERACTIVITY, CSS STATE-MACHINES & EXPORT SAFETY`
```text
- Any clickable control inside a slide (filter pill, tab, selector button, accordion header, interactive <canvas>, clickable SVG control) MUST carry data-interactive="true" (or class="interactive-svg" on an interactive <svg>) so clicking it does NOT trigger slide navigation.
- When building multi-state interactive explorers or progressive visual swaps, sync both manual clicks AND step/build progression (using SlideUI.animate({ onBuild(build, prevBuild), onFrame(...) }) + SlideUI.getBuild(), or CSS :has([data-only="N"].active) / :has([data-step="N"].on) selectors; on custom non-v2 decks, use the chapter runtime's step event such as slideui:step).
- For step-by-step choreography where states replace each other inside the same box (e.g. before -> after transformation, stage 1 -> stage 2 panel), prefer [data-only="N"] (which activates via .active only on matching steps) or cleanly synced CSS states rather than stacking overlapping elements.
- EXPORT & PAUSE SAFETY: Never leave key content invisible (opacity: 0) at rest. Reveal animations must animate FROM hidden/offset TO visible resting state (with animation-fill-mode: both) and settle immediately under @media (prefers-reduced-motion: reduce) and when paused (html[data-slideui-paused]) or jumped to end during PDF export / show-all.
- MOTION IMPLEMENTATION: Prefer lightweight CSS @keyframes (using stroke-dashoffset with pathLength="1", CSS transitions, offset-path) for ambient motion; use SlideUI.animate() specifically for continuous math/physics simulations, path-tracking dots (SlideUI.along/placeDot), live counters, or interactive <canvas>. Avoid SVG SMIL <animateMotion> when pause parity is required.
```

#### D) Blocco `DATA HONESTY, PROVENANCE & VISUAL ACCURACY`
```text
- Never invent statistics, sample sizes, dates, or quotes. Use only facts provided in the prompt/source text.
- If a UI mockup or pedagogical illustration requires example figures not present in the source, visibly mark it with a "SAMPLE DATA" badge or "Illustrative" label.
- On statistical charts where bubble size, area encoding, or axis cropping could distort magnitude comparisons, add a compact proportional "Scale Reality Check" bar or explicit baseline cue.
- On data-driven/scientific slides, include sample size (n) / statistical metrics when available and a subtle one-line source footer (.src) above the bottom safe zone.
- Verify numerical consistency across headline claim, KPI boxes, chart labels, and <!-- SPEAKER NOTES: ... -->.
```

#### E) Aggiornamento a `buildAnnotationPrompt` (`L7006–7035`) e `applyAnnotationsWithClaude` (`L7095–7098`)
```text
Additional constraints when applying canvas annotations:
- Preserve existing <!-- BUDGET: ... --> discipline within 1280x656 usable space; recalculate the budget comment if layout geometry changes.
- Preserve SlideUI runtime attributes (`data-steps`, `data-only`, `data-camera-1..K`, `data-interactive`, `.editable`) unless explicitly altered by the annotation.
- Update `<!-- SPEAKER NOTES: ... -->` at the bottom if the annotated changes alter numbers, claims, or step sequence.
```

---

## 5. Piano di Modifiche Consigliate su `pmaker.html` e Verifica

Per tradurre questa specifica in codice dentro `c:\skill utili\pmaker\presentation\pmaker.html` in una fase implementativa successiva:

1. **Prompt Studio UI (`L2476–2503`)**:
   - Estendere `#pr-archetype` aggiungendo le nuove opzioni (`cover`, `closing`, `ui-mockup`, `stat-viz`, `formula-bridge`, `interactive-explorer`) oltre a `auto`, `camera`, `rail`, `simulation`, `evolution`, `editorial`.
   - Rimuovere la riga `<option value="en">English</option>` duplicata in `#pr-lang` (presente alle righe `2499` e `2501`).
   - Aggiungere un'opzione di livello animazione o chiarire le etichette di `#pr-motion` (`rich` = micro-CSS + `SlideUI.animate()` dove appropriato, non forzato ovunque).
2. **`defaultSlideHTML` (`L4140–4193`)**:
   - Correggere il tag `<svg>` duplicato alle righe `4161–4162`.
3. **`deckFrameworkInfo` (`L8788–8811`) & `deckContractSection` (`L8813–8828`)**:
   - Strippare eventuali stringhe `data:image/...;base64,...` prima di generare gli estratti di esempio, estrarre `<style>` + `<body>` integro evitando il taglio cieco a 9000 caratteri, e rilevare la presenza di `deck-theme.json` o simboli `#...-sprite` in `slideui.js`.
4. **Prompt Builders (`L8674–9403` e `L7006–7098`)**:
   - Integrare i moduli della Sezione 4 in `DECK_OUTLINE_SYSTEM`, `archetypeDirective`, `buildSlidePrompt`, `buildCustomDeckPrompt`, `deckAiOneSlide` (passaggio di `visualPlan` + metadati slide dall'outline) e `buildAnnotationPrompt`.

### Checklist di Verifica Post-Implementazione
- **Test multi-archetipo**: generare almeno una slide per ciascuno dei 10 archetipi e verificare che `lintSlideAgainstCss` non segnali classi orfane e che `--slide-fit` rimanga `1.00` a viewport `1280×720`.
- **Test interattività**: verificare su un `interactive-explorer` che il click su `[data-interactive="true"]` aggiorni lo stato senza scorrere alla slide successiva e che `ArrowRight` / step mantengano la sincronizzazione.
- **Test export PDF / `showAll` / Pausa**: attivare pausa e export PDF/snapshot per confermare che nessun elemento resti a `opacity: 0` e che le animazioni CSS si fermino/scattino allo stato finale leggibile.
- **Test contesto pesante**: aprire un deck con immagini base64 inline (stile `sample-presentation-3/fabio`) e verificare che `deckFrameworkInfo` non produca esempi troncati con tag non chiusi.
