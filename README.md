# PMaker

This branch contains two implementations during the rebuild:

- **New rebuild (experimental):** a client-side TypeScript + Vite application using
  plain HTML/CSS/TypeScript, without React or a backend. Start at
  [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) and see
  [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
- **Legacy studio:** the existing single-file application at
  [presentation/pmaker.html](presentation/pmaker.html). It remains unchanged and
  available as a behavioral reference while the new editor is developed.

## Run the rebuild

Requirements: Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

Vite prints the local development URL. To create and preview a static production
build, run `npm run build` and `npm run preview`. The output is written to
`dist/` and can be hosted on GitHub Pages or a static web server such as Caddy
or Nginx. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

To try the first directory-loading flow, open the folder
`examples/minimal-deck/` from the application.

The initial foundation can open a version-1 deck directory, import a version-1
`.pmaker` ZIP archive, display its chapters/slides, and read a selected slide's
HTML source. Editing, live preview, and presentation playback are not yet
implemented.

---

## Legacy studio reference

The following documentation describes the existing application in
`presentation/pmaker.html`, not the unfinished rebuild.

---

# pmaker — SlideUI v2 Studio

**pmaker** è uno studio HTML single-file per creare, modificare, presentare ed esportare presentazioni 16:9 (`1280×720`) progettate per lavorare in sinergia con l'AI (LLM) e restare sempre facilmente modificabili a mano.

Tutte le slide sono normali file `.html` salvati direttamente sul tuo disco (tramite la **File System Access API** del browser). Usano il runtime SlideUI per build progressivi, diagrammi SVG animati con camera zoom/pan e formule LaTeX/MathJax; CSS e JavaScript del framework possono essere condivisi dalla root o definiti per capitolo. Il programma include vista relatore ed esportazione in **HTML autonomo** o **PDF 16:9**. Per il reverse engineering completo, consulta la [specifica funzionale e tecnica](PROGRAM_SPECIFICATION.md).

---

## Struttura del progetto

```text
pmaker/
├── README.md
├── PROGRAM_SPECIFICATION.md
├── SPEC_SYSTEM_PROMPT.md
├── NoteDiMiglioramento&Features.md
└── presentation/
    ├── pmaker.html
    └── vendor/
        ├── html-to-image-1.11.13.js
        ├── html-to-image.LICENSE
        ├── pdf-lib-1.17.1.min.js
        ├── pdf-lib.LICENSE.md
        └── README.md
```

La directory `vendor/` contiene esclusivamente le due dipendenze JavaScript usate per l'export PDF diretto: `html-to-image` cattura la slide renderizzata come immagine e `pdf-lib` compone il documento PDF. Mantieni `presentation/vendor/` accanto a `presentation/pmaker.html`. **Non** è una cartella di output e non contiene i deck. L'export HTML autonomo non usa queste librerie.

Le altre risorse esterne (per esempio Google Fonts, Ace Editor e MathJax) possono essere caricate da CDN; la generazione AI diretta richiede connettività verso Anthropic. Quindi la presenza di `vendor/` non rende l'intera applicazione completamente offline.

## Requisiti e avvio rapido

### Requisiti
- Un browser Chromium aggiornato (**Google Chrome**, **Microsoft Edge** o **Brave**), necessario per l'accesso in lettura/scrittura alle directory locali tramite File System Access API.
- Apri la pagina in un contesto sicuro: direttamente da `file://` oppure da `http://localhost` / `http://127.0.0.1`. Gli indirizzi HTTP su rete locale possono disabilitare l'API di accesso alle cartelle.

### Metodo 1 — Apertura diretta
1. Apri `presentation/pmaker.html` in Chrome, Edge o Brave.
2. Clicca **Scegli cartella deck** e seleziona una cartella vuota oppure una cartella che contiene già il tuo deck.
3. Se la cartella non contiene ancora `slideui.css` e `slideui.js`, pmaker crea il framework predefinito e una prima slide.

### Metodo 2 — Server HTTP locale (opzionale)
Dalla root della repository:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Poi apri `http://localhost:8000/presentation/pmaker.html`. Questo metodo è utile per contenuti incorporati che richiedono HTTP e per evitare le limitazioni di alcune modalità di apertura.

### Modalità AI
- La modalità **API key** comunica direttamente dal browser con Anthropic/Claude. La chiave può essere mantenuta soltanto nella scheda oppure salvata in localStorage.
- La modalità **Claude Code subscription** dipende da un servizio locale che espone gli endpoint `/api/claude-code/status` e `/api/claude-code/generate`. Il backend che li implementa non è incluso in questa repository: senza quel servizio, questa modalità non è disponibile.

## Come funziona un deck

Un deck è una normale cartella sul disco organizzata per capitoli:

```text
mio-deck/
├── slideui.css              # Design system SlideUI v2 (creato automaticamente)
├── slideui.js               # Runtime animazioni, build, camera SVG e MathJax
├── deck-theme.json          # Creato se personalizzi lo "Stile Globale"
├── 00-opening/
│   └── 01-titolo.html
├── 01-introduzione/
│   ├── 01-contesto.html
│   ├── 02-problema.html
│   └── grafico.png          # Immagini locali (risolte automaticamente)
└── 02-risultati/
    └── 01-confronto.html
```

- **Ordinamento automatico:** cartelle e file vengono ordinati in ordine naturale (`00-opening`, `01-introduzione`, `02-risultati` e `01-...`, `02-...`). Ogni capitolo riparte da `01`, mentre il contatore del player è globale su tutto il deck.
- **Immagini locali:** referenzia file `.png`, `.jpg`, `.jpeg`, `.gif`, `.webp`, `.svg` o `.avif` con percorsi relativi (`<img src="grafico.png">`); `pmaker` li incorpora automaticamente in anteprima, presentazione ed export.
- **Framework per capitolo:** `slideui.css` e `slideui.js` possono essere presenti nella root o in una directory di capitolo. Se mancano nel capitolo, pmaker cerca nelle directory genitrici fino alla root.
- **Metadati:** `deck-theme.json` salva lo stile globale; `deck-presenters.json` contiene il roster dei presentatori. Le assegnazioni alle slide sono memorizzate con `data-presenter`.
- **Salvataggio diretto:** le modifiche nell'editor vengono salvate automaticamente su disco dopo 0,5 s (oppure subito con `Ctrl+S` / `Cmd+S`).

---

## Flusso di lavoro con l'AI

### 1. Generare nuove slide (`Prompt AI`)
1. Clicca **Prompt AI** nella barra in alto (oppure il pulsante rapido di copia accanto per riutilizzare le ultime impostazioni).
2. Scegli:
   - **Tema visivo** (*Editorial Light* o *High-Contrast Dark*),
   - **Archetipo di scena** (*Auto*, *Camera SVG zoom/pan*, *Split + Lista progressiva*, *Simulazione viva*, *Evoluzione/Grafo*, *Confronto editoriale*),
   - **Livello animazioni** e **Lingua**,
   - **Brief / appunti** opzionali.
3. Clicca **Copia system prompt** e incollalo nel tuo assistente AI.
4. Crea una nuova slide in `pmaker` cliccando **+ Nuova** nella sidebar e incolla l'HTML generato nell'editor.

### 2. Modificare una slide disegnandoci sopra (`✏ Annota`)
1. Attiva **✏ Annota** nella barra dell'anteprima.
2. Usa **Pennarello** (sottile, medio o evidenziatore) e **Testo** direttamente sul canvas `1280×720` per indicare correzioni, frecce o spostamenti.
3. Clicca **Invia all'AI**:
   - Puoi usare **Copia Prompt (senza API Key)** per incollare le annotazioni (coordinate, tratti SVG e HTML corrente) nel tuo LLM preferito;
   - Oppure configurare la connessione **Anthropic/Claude** per applicare la modifica direttamente alla slide.

---

## Funzionalità principali dello Studio

- **Gestione slide e capitoli:** crea capitoli (`+ Cap.`), aggiungi slide vuote (`+ Nuova`) o scegli uno dei **5 preset SlideUI v2** dal menu a tendina (`▾`), riordina via drag & drop, sposta slide tra capitoli, sincronizza il nome file dal `<title>`/`<h1>` (`↻ Nome da titolo`) e cerca in tutto il deck (`Ctrl+F`).
- **Anteprima live & controllo qualità:**
  - **Scrubber dei build** (`⏮ ◀ ▶ ⏭`) per verificare ogni transizione senza avviare la presentazione.
  - **Badge `1280×720`** per controllare l'auto-fit e prevenire tagli o overflow.
  - **Safe area**: evidenzia la fascia inferiore di `64 px` riservata a `.source`, contatore globale e badge del presentatore (tutto ciò che finisce in quella fascia viene mascherato automaticamente).
  - **Pausa animazioni** e vista **Tutti gli step** contemporaneamente.
- **Stile Globale:** imposta palette, font, arrotondamenti, dimensioni tipografiche e CSS personalizzato per l'intero deck (salvato in `deck-theme.json` e incluso automaticamente nei prompt AI).
- **Note del relatore (`Note`):** lette e salvate nel commento `<!-- SPEAKER NOTES: ... -->` subito dopo `<body>`, con stima automatica del tempo di esposizione.
- **Presentatori (`Presentatori`):** definisci i relatori (nome, colore, icona o foto) e assegnali a singole slide o a un intero capitolo tramite l'attributo `data-presenter` sulla `<section>`.
- **Presentazione & Vista Relatore:**
  - **Presenta**: avvia il player a schermo intero con supporto tastiera e swipe touch.
  - **Relatore**: apre una finestra dedicata sincronizzata con la presentazione, mostrando slide corrente, prossima slide, note del relatore, timer (con pausa/reset) e controlli avanti/indietro.
- **Esportazione (`Esporta`):**
  - **HTML interattivo**: un unico file `.html` portatile e autosufficiente (include CSS, JS, immagini e player).
  - **PDF orizzontale 16:9**: export diretto in browser a scelta tra **720p**, **1080p** (consigliato) e **1440p**, con possibilità di esportare tutto il deck, solo il capitolo corrente o un intervallo personalizzato (es. `1-5, 8, 11-13`) e di includere una pagina per ogni build oppure solo lo stato finale.
- **Guida integrata (`Guida v2`):** promemoria rapido delle classi SlideUI v2 e pulsante per aggiornare `slideui.css` e `slideui.js` di capitoli più vecchi alla v2.

---

## Scorciatoie da tastiera

### Nell'editor
| Scorciatoia | Azione |
| --- | --- |
| `Ctrl+S` / `Cmd+S` | Salva subito tutte le modifiche su disco |
| `Ctrl+F` / `Cmd+F` | Apri la ricerca rapida in tutto il deck (o nella slide corrente) |
| `F` | Attiva/disattiva fullscreen (fuori dai campi di testo) |
| Doppio clic sul divisore | Riporta editor e anteprima in proporzione bilanciata |

### Nel player (Presentazione)
| Scorciatoia | Azione |
| --- | --- |
| `→` / `Spazio` / `PagGiù` / `Invio` / clic | Avanza al build o alla slide successiva |
| `←` / `PagSu` | Torna al build o alla slide precedente |
| `G` o `O` | Apri/chiudi la griglia panoramica delle slide |
| `0–9` + `Invio` | Salta direttamente al numero di slide digitato |
| `F` | Attiva/disattiva schermo intero |
| `Esc` | Chiude la griglia/ricerca o esce dalla presentazione |

---

## Struttura minima di una slide (SlideUI v2)

```html
<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="UTF-8">
  <title>Titolo slide</title>
  <link rel="stylesheet" href="slideui.css">
  <script src="slideui.js" defer></script>
</head>
<body>
<!-- SPEAKER NOTES:
Build 1: concetto di apertura.
Build 2: punto chiave da sottolineare.
-->
  <div class="slide-layout">
    <section class="slide build" data-steps="2">
      <p class="kicker">01 / Sezione</p>
      <h1>Messaggio principale della slide</h1>
      <p class="lead">Breve frase di orientamento.</p>
      <div class="body">
        <!-- Contenuto, layout .split / .cols / SVG con data-camera-1..K -->
      </div>
      <div class="takeaway" data-step="2">
        <b>Takeaway</b> — Sintesi finale in una riga.
      </div>
    </section>
    <p class="source">Fonte o riferimento opzionale.</p>
  </div>
</body>
</html>
```

Per le formule matematiche usa i delimitatori LaTeX `\( ... \)` (inline) o `\[ ... \]` (display): `slideui.js` carica automaticamente MathJax solo sulle slide che li contengono.
