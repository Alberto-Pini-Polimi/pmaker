# Specifica funzionale e tecnica di pmaker

**Scopo:** reverse engineering del programma esistente, come base per una riscrittura modulare e più affidabile.  
**Baseline analizzata:** branch main, commit 9332273d00cb43c467abd3496d78024e52e0ad8b (18 dicembre 2026).  
**Metodo:** lettura statica del codice e dei documenti presenti nella repository. I problemi marcati come rischi sono dedotti dal codice e non dichiarati come bug riprodotti in esecuzione.

---

## 1. Che cos'è pmaker

pmaker è uno **studio locale per creare, modificare, presentare ed esportare slide HTML**, con un design system e un runtime condivisi chiamati SlideUI.

Non è un editor PowerPoint tradizionale e non usa un formato proprietario per ogni singola slide: una slide è un normale documento HTML modificabile, mentre il deck è una cartella di file organizzata in capitoli. L'AI è un assistente che genera o modifica questi documenti, non il formato in cui vengono salvati.

Il modello fondamentale è:

1. Il contenuto e il layout di ciascuna slide vivono in un file HTML autonomo.
2. Il design system e il runtime SlideUI forniscono stile, animazioni, build progressivi e comportamento di presentazione.
3. pmaker legge e scrive direttamente una cartella locale scelta dall'utente.
4. L'anteprima, la presentazione e gli export caricano gli stessi documenti, con adattamenti specifici per ciascun contesto.
5. Le funzionalità AI producono HTML compatibile con il framework del deck.

Il canvas di riferimento è **1280 × 720, rapporto 16:9**. Una fascia inferiore di 64 px è riservata a sorgenti, contatore e badge del presentatore; l'area ordinaria del contenuto è quindi alta al massimo 656 px.

## 2. Modello dei dati e formato corrente dei deck

### 2.1 Struttura su disco

Un deck è una directory scelta dall'utente. La struttura prevista dal codice è:

- **Root del deck**
  - file HTML appartenenti eventualmente al capitolo root;
  - slideui.css e slideui.js di default;
  - deck-theme.json, se è stato configurato uno stile globale;
  - deck-presenters.json, se è stato configurato un roster di presentatori.
- **Sottodirectory**
  - ogni directory è un capitolo;
  - i file HTML contenuti sono le slide del capitolo;
  - possono esserci immagini locali e, facoltativamente, versioni locali di slideui.css e slideui.js.

Le slide possono essere in root o in directory annidate. Il codice non richiede un manifest per identificare un deck: ricostruisce la struttura scandendo la directory.

### 2.2 Ordinamento

- Le directory e i nomi dei file vengono ordinati con confronto naturale e case-insensitive, quindi 2 precede 10.
- Il prefisso numerico nel nome del file stabilisce l'ordine all'interno del capitolo.
- Ogni capitolo può ricominciare da 01; il contatore mostrato nel player è invece globale sull'intero deck.
- Il nome può essere sincronizzato con il contenuto di h1 o title.
- pmaker può rinumerare i file di un capitolo e garantire slug distinti nello stesso percorso.

Non esiste un ordine indipendente dai nomi e dai percorsi dei file. Rinominare o spostare file può quindi cambiare l'ordine del deck.

### 2.3 Slide e framework

Una slide è un documento HTML. Normalmente contiene:

- un title e un h1;
- un riferimento a slideui.css;
- uno script slideui.js;
- un elemento principale .slide-layout;
- una section.slide, spesso anche .build;
- contenuto HTML/CSS/SVG ed eventualmente JavaScript locale;
- note del relatore nel commento SPEAKER NOTES;
- una sorgente opzionale nella fascia inferiore.

Il framework associato a una slide è quello della sua directory. Se lì non esiste, pmaker cerca nelle directory genitrici fino alla root; se non trova nulla usa il framework predefinito. In questo modo capitoli diversi possono tecnicamente avere framework diversi, pur potendo condividere quello della root.

Quando apre un deck privo di framework, pmaker scrive automaticamente slideui.css e slideui.js predefiniti nella root. Se non trova slide HTML, crea una slide iniziale.

### 2.4 Asset e metadati

- Le immagini locali supportate sono PNG, JPG/JPEG, GIF, WebP, SVG e AVIF.
- I riferimenti relativi vengono risolti rispetto alla directory della slide.
- Le immagini vengono caricate come Blob URL durante la sessione e convertite in data URL per gli export.
- I file nascosti (nomi che iniziano con un punto) vengono ignorati dalla scansione.
- deck-theme.json contiene la configurazione dello stile globale.
- deck-presenters.json contiene il roster dei presentatori; la loro assegnazione alle slide è registrata con data-presenter sulla section.
- Le operazioni di modifica massiva dell'AI creano copie di backup in .pmaker-backup/.

Il formato attuale è semplice da ispezionare e modificare a mano, ma non ha una versione di schema né un manifest che descriva esplicitamente capitoli, ordinamento, asset, framework o metadati del progetto.

## 3. Specifica funzionale: cosa deve fare il programma

### 3.1 Apertura e gestione del deck

1. L'utente seleziona una directory locale con la File System Access API in modalità lettura/scrittura.
2. pmaker scandisce ricorsivamente la directory e carica le slide HTML, i framework, le immagini e i metadati.
3. L'utente può riprendere la directory usata in precedenza. Il riferimento al FileSystemDirectoryHandle viene conservato in IndexedDB e la permission viene verificata nuovamente.
4. La sidebar mostra i capitoli e le slide ordinate.
5. L'utente può creare, duplicare, eliminare, rinominare, riordinare e spostare slide tra capitoli; può creare capitoli.
6. La ricerca permette di filtrare la lista e cercare contenuti nell'intero deck.
7. Le modifiche al codice vengono salvate automaticamente dopo circa 500 ms; Ctrl+S/Cmd+S richiede un salvataggio immediato.
8. Il programma deve rendere chiaro se il contenuto è salvato, in fase di salvataggio o in errore.

La persistenza locale è un requisito centrale: pmaker non deve diventare un editor che mantiene il deck soltanto nel proprio stato di memoria.

### 3.2 Editor e anteprima

L'interfaccia è organizzata attorno a tre aree:

- **Sidebar:** struttura del deck, capitoli, slide, ricerca e assegnazione del presentatore.
- **Editor:** sorgente HTML della slide corrente.
- **Preview:** rendering della slide in un iframe isolato.

Sono previsti un layout affiancato o impilato, il ridimensionamento del divisore, la possibilità di collassare editor/sidebar e un tema chiaro/scuro dell'applicazione.

L'editor usa Ace quando disponibile, con un fallback basato su textarea nativa. L'anteprima deve riflettere le modifiche senza richiedere un reload manuale e deve poter mantenere il build corrente quando viene aggiornata.

### 3.3 SlideUI: formato visuale e comportamento delle slide

Il runtime SlideUI è la parte concettuale più importante da preservare nella riscrittura.

- **Build progressivi:** data-steps="K" sulla slide definisce il numero di stati. data-step="N" fa apparire un elemento a partire dal build N.
- **Contenuto alternativo:** data-only="N" mostra una variante soltanto nello stato specificato; è il meccanismo adatto a sostituire contenuti nello stesso spazio senza sovrapporli.
- **Camera SVG:** data-camera-1, data-camera-2, ecc. definiscono viewBox progressivi per zoom e pan.
- **Liste progressive:** il runtime aggiorna gli elementi della lista/rail in base al build.
- **Animazioni continue:** SlideUI.animate() gestisce animazioni basate su frame, pause, stato ridotto e callback onBuild; sono disponibili helper come SlideUI.along() e SlideUI.placeDot().
- **Interattività locale:** controlli cliccabili all'interno della slide devono essere marcati con data-interactive="true" o con .interactive-svg, così il click non viene interpretato come avanzamento della presentazione.
- **Compatibilità legacy:** il runtime mantiene anche un percorso compatibile con vecchie slide basate su data-step e classi legacy.

Il runtime deve fornire un comportamento coerente in editor preview, player e PDF. In particolare, lo stato iniziale e quello finale devono essere renderizzabili senza dipendere da un'animazione che non è ancora partita.

### 3.4 Controlli di preview

L'anteprima deve permettere di:

- avanzare e retrocedere tra i build;
- passare direttamente al primo o all'ultimo build;
- mostrare contemporaneamente tutti gli step per un controllo rapido;
- mettere in pausa le animazioni continue;
- visualizzare la safe area inferiore;
- aprire e modificare le note del relatore;
- attivare la modalità annotazione.

La preview deve mostrare dimensioni e problemi di adattamento/overflow, così che una slide non venga considerata corretta solo perché appare bene in una finestra ridimensionata.

### 3.5 Modifica visuale e annotazioni

Sono presenti due funzioni distinte:

- **Inline text editing:** alcuni elementi testuali riconosciuti possono essere modificati direttamente sulla preview, con successivo aggiornamento dell'HTML sorgente.
- **Annotazioni:** una modalità sovrappone un layer SVG alla slide e consente di disegnare tratti o inserire testo. Le annotazioni sono poi trasformate in istruzioni per l'AI insieme all'HTML corrente.

Il flusso AI delle annotazioni offre sia la copia del prompt per un modello esterno, sia l'applicazione diretta tramite la connessione Claude configurata.

### 3.6 Stile globale

Lo stile globale consente di configurare:

- palette di background, foreground, card e tre accenti;
- font;
- raggi degli angoli;
- dimensione del titolo e del testo;
- CSS aggiuntivo;
- preset visuali, inclusi preset generati con AI.

Le impostazioni vengono salvate nel file deck-theme.json alla root e applicate alla preview e agli export. Le slide dovrebbero usare i token CSS del framework invece di fissare colori strutturali indipendenti, così che un cambio di tema resti coerente.

### 3.7 Presentatori e vista relatore

Il programma permette di definire un roster con nome, colore e rappresentazione visiva (colore, icona/emoji o foto). Un presentatore può essere assegnato alla singola slide o a un capitolo.

Il player comunica con la finestra relatore tramite BroadcastChannel e, quando necessario, postMessage. La vista relatore mostra almeno:

- slide corrente e successiva;
- note del relatore;
- presentatore corrente e successivo;
- timer con pausa/reset;
- controlli avanti/indietro.

Il player principale supporta fullscreen, navigazione da tastiera, touch/swipe, griglia panoramica delle slide e salto diretto a un numero di slide.

### 3.8 AI

L'integrazione AI corrente è centrata su Anthropic/Claude e comprende quattro flussi:

1. **Prompt per una slide:** genera un system prompt basato su tema, archetipo, livello di animazione, lingua e brief; l'utente può copiarlo o inviare direttamente la richiesta.
2. **Creazione di un deck:** l'utente incolla il testo sorgente; Claude restituisce un outline JSON con capitoli, slide e piano visuale; l'outline è modificabile; pmaker genera poi le slide una alla volta, creando le directory dei capitoli.
3. **Modifica massiva:** un'istruzione viene applicata a tutte le slide o al capitolo corrente. Prima viene creato un backup.
4. **Stile e annotazioni:** l'AI può proporre uno stile globale o riscrivere una slide a partire dalle annotazioni.

Nella generazione completa, il codice controlla la compatibilità delle classi e delle variabili CSS con il framework del capitolo e può richiedere una singola correzione se trova classi, variabili o primitive runtime non disponibili.

La connessione Claude ha due modalità implementate:

- **API key:** richiesta diretta dal browser a api.anthropic.com; la chiave può essere conservata in localStorage oppure soltanto nella memoria della scheda.
- **Claude Code subscription:** richiesta a endpoint locali /api/claude-code/status e /api/claude-code/generate, che dovrebbero essere forniti da un server locale esterno alla pagina.

Il programma deve supportare l'annullamento delle richieste e rendere visibili errori, progressi e slide fallite. La generazione di un deck è progressiva: le slide completate vengono scritte su disco anche se una successiva fallisce.

### 3.9 Esportazione

L'export supporta HTML interattivo, PDF 16:9 e produzione di entrambi.

**HTML**
- Produce un singolo file HTML scaricabile.
- Incorpora i documenti delle slide, il player, CSS e JavaScript dei framework e le immagini locali.
- Mantiene la navigazione fra slide e build.
- Non richiede le librerie PDF contenute in vendor/.

**PDF**
- Produce una pagina per ogni stato selezionato.
- Permette di esportare tutto il deck, il capitolo corrente o un intervallo (ad esempio 1-5, 8, 11-13).
- Per ciascuna slide consente di selezionare tutti i build, soltanto il finale, primo e finale oppure una selezione personalizzata.
- Usa il runtime reale della slide per raggiungere lo stato corretto.
- Attende il caricamento di font e immagini e, se presente, il typesetting MathJax.
- Cattura il DOM a 1280 × 720 tramite canvas e inserisce ogni immagine JPEG in una pagina PDF.
- Offre i profili 720p (1×, qualità JPEG 0,78), 1080p (1,5×, 0,86) e 1440p (2×, 0,90).
- Supporta annullamento, barra di progresso e pulizia dei frame temporanei.

La scelta dello stato deve essere deterministica: l'HTML interattivo deve rimanere interattivo, mentre il PDF deve contenere esattamente i build scelti, senza transizioni in corso o contenuti nascosti.

## 4. Cosa contiene davvero la directory vendor

La directory presentation/vendor/ contiene attualmente:

| File | Funzione |
|---|---|
| html-to-image-1.11.13.js | Clona il DOM e lo converte in canvas/immagine, includendo stili SVG e font quando possibile. |
| pdf-lib-1.17.1.min.js | Crea il PDF e inserisce le immagini catturate come pagine. |
| html-to-image.LICENSE | Licenza MIT di html-to-image. |
| pdf-lib.LICENSE.md | Licenza MIT di pdf-lib. |
| README.md | Provenienza delle dipendenze e istruzioni di collocazione. |

Queste dipendenze sono **vendorizzate**, cioè copiate nella repository a una versione fissata, così il browser può caricarle localmente senza installare pacchetti o dipendere da un CDN per l'export PDF.

Il codice le carica dinamicamente soltanto quando serve il PDF, usando percorsi relativi alla pagina pmaker. Per questo la cartella deve restare accanto a pmaker.html. Se viene spostata o rinominata, il PDF fallisce con un errore di caricamento; l'export HTML continua invece a non averne bisogno.

**Importante:** vendor/ non è una directory di output, non contiene i deck e non è il posto in cui vengono esportate le presentazioni. Non è nemmeno l'intero insieme delle dipendenze dell'applicazione.

Altre dipendenze attuali sono caricate da rete:

- Google Fonts per i font dell'interfaccia;
- Ace Editor da CDN, se non è disponibile la copia locale;
- MathJax da jsDelivr quando le slide contengono formule;
- Anthropic API per la generazione diretta.

Il codice tenta anche di caricare vendor/ace/ace.js, ma quel file non è presente nella directory vendor attuale: in sua assenza prova il CDN e poi il fallback textarea. Di conseguenza il programma non è completamente offline, anche se le librerie usate per l'assemblaggio PDF sono locali.

## 5. Mappa del codice attuale

Questa mappa serve per orientarsi nel monolite durante la riscrittura; i numeri di riga si riferiscono alla baseline indicata all'inizio e cambieranno.

| Area | Riferimento approssimativo in presentation/pmaker.html |
|---|---:|
| Shell UI, CSS e dialog | 1–3.600 |
| Traduzioni | 3.050–3.693 |
| Runtime SlideUI | 3.694–4.542 |
| HTML iniziale e player standalone | 4.543–4.931 |
| File System Access, IndexedDB e coda I/O | 4.932–5.011 |
| Presentatori, roster e badge | 5.012–5.463 |
| Scansione deck, autosave e caricamento | 5.464–5.688 |
| Editor, tema globale e risoluzione asset | 5.689–6.551 |
| Preview, editing inline e annotazioni | 6.552–7.587 |
| Gestione slide/capitoli e vista relatore | 7.588–8.709 |
| Export HTML/PDF | 8.710–9.483 |
| Prompt Studio e generazione singola | 9.484–9.770 circa |
| Orchestrazione AI dell'intero deck | 9.771–10.472 |
| Connessione AI, SSE e chiamate provider | 10.473–10.920 |
| Split, ridimensionamento e inizializzazione finale | 10.921–11.170 |

L'implementazione concentra UI, CSS, runtime, persistenza, logica di dominio, chiamate AI e renderer di export in un singolo documento di circa 570 KB e 11.170 righe. Nella repository analizzata non risultano package manifest, test automatici, pipeline di build o test browser.

## 6. Problemi e rischi rilevati

Questa sezione distingue le discrepanze verificabili dai rischi dedotti dal codice. Non sostituisce una sessione di test manuali e automatici.

### 6.1 Discrepanze verificate nella repository

1. **README non allineato al contenuto effettivo.** Descrive presentation/start.sh e presentation/sample-deck/, ma entrambi sono assenti dal tree corrente.
2. **Riferimenti di esempio non più presenti.** SPEC_SYSTEM_PROMPT.md cita sample-deck/ e samples/sample-presentation-*, ma tali directory non sono presenti nel branch corrente. La specifica resta utile come analisi dei prompt, non come prova che quei campioni siano inclusi.
3. **Copia locale di Ace mancante.** Il codice punta a vendor/ace/ace.js, ma la directory contiene soltanto le due librerie PDF e i relativi file di licenza.
4. **Backend Claude Code assente.** Il frontend si aspetta /api/claude-code/status e /api/claude-code/generate e cita server.py/start.bat, ma nessuno di questi file o endpoint è definito nella repository. La modalità subscription non è quindi autosufficiente con il solo contenuto versionato qui.
5. **Descrizione del framework troppo semplificata.** Il README parla di CSS e JS unificati per tutto il deck; il codice supporta invece framework locali per directory, con fallback verso i genitori.

### 6.2 Rischi importanti dimostrabili dal flusso di codice

| Priorità | Area | Rischio |
|---|---|---|
| Alta | Salvataggio | La coda I/O intercetta gli errori e li trasforma in promise risolte. Inoltre il flag dirty viene azzerato prima che la scrittura su disco sia riuscita. Un errore può quindi lasciare modifiche non salvate senza un retry automatico; anche il reload che attende la coda non riceve necessariamente il fallimento. |
| Alta | Export PDF | Promise.all attende image.decode() per tutte le immagini: una singola immagine non decodificabile può interrompere l'export completo invece di produrre un warning o uno placeholder. |
| Alta | Modalità Claude Code | Il frontend dipende da un servizio locale non incluso. La funzionalità può apparire selezionabile ma non è distribuibile come semplice pagina statica. |
| Media | Dipendenze/offline | Font, Ace e MathJax possono richiedere rete. La presenza di vendor/ non rende l'applicazione interamente offline. |
| Media | Export PDF | Le pagine sono immagini JPEG a piena pagina: testo e grafica non restano vettoriali/selezionabili e la qualità dipende da pixel ratio e compressione. Deck grandi possono richiedere molta memoria. |
| Media | Gestione HTML | Alcune trasformazioni di HTML e CSS sono fatte tramite regex. HTML annidato o attributi in forme non previste possono diventare fragili da modificare o inliner. |
| Media | Asset | La scansione riconosce un insieme limitato di estensioni; font locali, video, audio e altri asset non hanno un percorso di gestione/esportazione equivalente a quello delle immagini. |
| Media | Modello deck | L'assenza di un manifest/versione di schema lascia ordine e appartenenza ai capitoli dipendenti da nomi e percorsi, rendendo più delicati rename, move e migrazioni. |
| Media | Credenziali | Quando l'utente abilita Remember, la API key viene salvata in localStorage. È una scelta persistente e leggibile dal codice della stessa origin, non un vault sicuro. |

### 6.3 Cosa non è stato verificato

Non ho eseguito l'app in un browser né simulato filesystem, permessi, perdita di rete, export di deck grandi o interazioni concorrenti. Quindi non considero i rischi sopra come bug riprodotti e non invento un elenco di bug runtime. La prima fase della riscrittura deve aggiungere test che trasformino questi sospetti in regressioni riproducibili o li smentiscano.

## 7. Direzione consigliata per la riscrittura

La riscrittura dovrebbe preservare il modello di prodotto e rifare l'organizzazione interna, non trascrivere il monolite funzione per funzione.

### 7.1 Componenti separati

1. **Domain model:** Deck, Chapter, Slide, Build, Presenter, Theme e riferimenti agli asset. Nessuna dipendenza dal DOM.
2. **Deck storage:** adapter per File System Access API, IndexedDB per l'ultimo handle, scansione, ordinamento, rename/move e salvataggio atomico/recuperabile.
3. **Slide document layer:** parsing e aggiornamento strutturato dell'HTML, note, presenter metadata, framework link e asset.
4. **Slide runtime:** libreria indipendente dall'editor che gestisce build, camera, animazioni, interattività e reduced motion.
5. **Editor UI:** sidebar, editor codice, preview, ricerca, inline editing, annotazioni e tema dell'app.
6. **Presentation player:** renderer standalone, navigazione, overview e fullscreen.
7. **Presenter view:** sincronizzazione, note, timer, slide successiva e metadati del relatore.
8. **AI adapter:** provider/transport separati da prompt e logica del deck; validazione dell'output, cancellazione e gestione degli errori.
9. **Export pipeline:** un solo piano di export esplicito, un renderer di stato e serializer separati per HTML e PDF.

### 7.2 Correzioni architetturali da considerare obbligatorie

- Il salvataggio deve avere un risultato osservabile: una modifica resta dirty finché la scrittura non è completata; gli errori non devono essere inghiottiti; reload, rename e chiusura devono poter attendere o chiedere una decisione.
- Rename e move devono essere operazioni coerenti, con rollback o recupero se una delle scritture fallisce.
- Il numero e l'identità delle slide non devono dipendere soltanto dal nome del file; introdurre un manifest versionato, mantenendo un importer per i deck legacy.
- La logica di parsing/modifica HTML deve essere testata con DOM parser o trasformazioni strutturate, non con una collezione di regex indipendenti.
- Il runtime deve essere uno solo e usato da preview, player ed export; la selezione di un build deve poter essere applicata direttamente senza simulare pressioni di tasti.
- Le risorse non disponibili devono produrre errori isolati e diagnostici, non interrompere l'intero deck senza indicare la slide/risorsa responsabile.
- L'export PDF deve dichiarare esplicitamente se è raster o vettoriale e controllare memoria, dimensioni e qualità su deck lunghi.
- Le dipendenze devono essere esplicite, versionate e verificabili. Modalità online/offline e servizi locali opzionali devono essere distinguibili nella UI.
- Le chiavi API non dovrebbero essere persistite per default; la modalità persistente va trattata come una scelta consapevole, con istruzioni chiare.

### 7.3 Compatibilità e migrazione

Non conviene buttare il formato HTML attuale: è la caratteristica che rende le slide modificabili da persone e agenti AI con strumenti comuni.

La nuova versione dovrebbe quindi:

- continuare a importare directory legacy;
- leggere slideui.css, slideui.js, deck-theme.json, deck-presenters.json e le note esistenti;
- mantenere il significato dei principali attributi data-*;
- introdurre un manifest solo per i nuovi deck o generarlo durante la migrazione;
- offrire una validazione/migrazione esplicita, senza riscrivere automaticamente i file originali.

### 7.4 Test di accettazione minimi

- Apertura di un deck root-only, di un deck con capitoli annidati e di un deck senza framework.
- Ordinamento naturale e stabilità dopo rename, move, duplicate e delete.
- Persistenza con salvataggi rapidi consecutivi, errori di scrittura, permission revocata e reload.
- Risoluzione di asset relativi e asset ereditati da directory genitrici.
- Parità di build/camera tra preview, player e PDF, anche entrando direttamente in uno stato finale.
- Slide con immagini mancanti, font remoti assenti, MathJax non caricato e animazioni in pausa.
- Export HTML aperto offline su un altro computer, verificando player, immagini, note e presenter badge.
- Export PDF con tutti i preset di qualità, selezione build personalizzata, annullamento e deck lungo.
- Comunicazione player/relatore con cambi rapidi di slide e build.
- Generazione AI interrotta a metà, output HTML invalido, classi non supportate e fallimento di una singola slide.
- Modifica massiva con backup ripristinabile.

## 8. Funzioni future, non requisiti già implementati

Il file NoteDiMiglioramento&Features.md elenca tre idee future, da non confondere con le capacità correnti:

1. Un formato proprietario/archivio per esportare una presentazione in modo simile a PowerPoint.
2. Un puntatore laser visibile sulle slide, controllato dal puntatore nella vista relatore.
3. Lo spostamento diretto di testi e oggetti dalla UI.

Sono buone candidate per una roadmap, ma non devono complicare il primo rifacimento del core. In particolare, il formato proprietario può essere progettato dopo aver definito il manifest versionato e la strategia di packaging degli asset.

---

## 9. Decisione di prodotto in una frase

**pmaker è un editor locale di deck HTML modulari, assistito da AI, costruito attorno a un runtime visuale condiviso e a un player con export.** La riscrittura dovrebbe mantenere questa identità e rendere espliciti il modello dei dati, il contratto del runtime, la persistenza e il rendering degli export: sono questi i confini che oggi il monolite lascia mescolati.
