# pmaker — SlideUI v2 Studio

**pmaker** è uno studio HTML single-file per creare, modificare, presentare ed esportare presentazioni 16:9 (`1280×720`) progettate per lavorare in sinergia con l'AI (LLM) e restare sempre facilmente modificabili a mano.

Tutte le slide sono normali file `.html` salvati direttamente sul tuo disco (tramite la **File System Access API** del browser), condividono un design system unificato (`slideui.css` e `slideui.js`) e supportano build progressivi, diagrammi SVG animati con camera zoom/pan, formule LaTeX/MathJax, vista relatore ed esportazione diretta in **HTML autonomo** o **PDF 16:9**.

---

## Struttura del progetto

```text
pmaker/
├── README.md
└── presentation/
    ├── pmaker.html          # Applicazione principale (SlideUI v2 Studio)
    ├── start.sh             # Server locale opzionale su 127.0.0.1:8000
    ├── vendor/              # Dipendenze locali per l'export PDF diretto (pdf-lib, html-to-image)
    └── sample-deck/         # Deck di esempio pronto da aprire
        └── 00-opening/
            └── 01-welcome.html
```

> **Nota:** mantieni sempre la cartella `vendor/` accanto a `presentation/pmaker.html`: serve per generare i PDF direttamente dal browser senza finestra di stampa e anche offline.

---

## Requisiti e avvio rapido

### Requisiti
- Un browser Chromium aggiornato (**Google Chrome**, **Microsoft Edge** o **Brave**), necessario per l'accesso in lettura/scrittura alle cartelle locali (`showDirectoryPicker`).

### Metodo 1 — Avvio diretto (consigliato)
1. Apri `presentation/pmaker.html` direttamente in Chrome, Edge o Brave.
2. Clicca **Scegli cartella deck** e seleziona la cartella della tua presentazione (ad esempio `presentation/sample-deck/`, oppure una cartella vuota per iniziare da zero).
3. Se la cartella non contiene ancora `slideui.css` e `slideui.js`, `pmaker` li crea automaticamente insieme a una prima slide.

### Metodo 2 — Server locale (opzionale)
Utile se nelle slide includi embed esterni (es. player YouTube) o preferisci lavorare su `http://localhost`:

- **Dalla root del repository:**
  ```bash
  python3 -m http.server 8000 --bind 127.0.0.1
  ```
  Poi apri nel browser: `http://localhost:8000/presentation/pmaker.html`

- **Oppure dalla cartella `presentation/`:**
  ```bash
  ./start.sh
  ```
  Poi apri nel browser: `http://localhost:8000/pmaker.html`

> **Contesto sicuro:** usa sempre `localhost` o `127.0.0.1` nella barra degli indirizzi (non l'IP LAN né `0.0.0.0`), altrimenti il browser disattiva la File System Access API.

---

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
   - Oppure inserire la tua **Google Gemini API Key** (salvata solo nel browser) per applicare la modifica direttamente alla slide.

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
