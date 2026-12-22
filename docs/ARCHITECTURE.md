# Rebuild architecture

PMaker is a browser-based, client-side presentation editor. The production app is
static and has no application backend or remote database.

## Product constraints

- The only native project/document format is a single `.pmaker` file.
- A `.pmaker` file is a ZIP container with a versioned `deck.json` manifest
  and the original slide and asset files.
- Slides remain ordinary HTML. CSS, JavaScript, and media assets are preserved
  as normal files rather than converted into a proprietary slide representation.
- The application opens and saves files directly through the browser's File
  System Access API. It does not expose a folder-based project workflow.
- Saving is explicit: the .pmaker file is only written by Save or Export copy.
  A local rescue draft (IndexedDB) protects against a closed tab or a crash;
  it never replaces the file.
- The production application can be hosted as static files.
- Core rules do not depend on the DOM, Vite, or a particular browser API.

## Technology choices

- **TypeScript** for explicit data contracts and compile-time checks.
- **Vite** for local development and production static builds.
- **Plain HTML/CSS/TypeScript** for the UI; no React or other UI framework.
- **Native textarea source editor** for the first editing workflow.
- **fflate** for ZIP encoding and decoding.

## Dependency direction

```text
UI features
   |
   v
Core use cases -----> Core models
   ^                     ^
   |                     |
Adapters ----------------+
(file picker, ZIP codec, preview)
```

UI features invoke core operations and render the resulting document state.
Adapters handle browser-specific file access, ZIP packaging and preparation of
slide HTML for the isolated preview.

## Source layout

- `src/core/model`: versioned manifest, presenter and in-memory document types.
- `src/core/ports`: contracts for document file access and ZIP encoding.
- `src/core/use-cases`: document creation/open/save and deck structure operations.
- `src/adapters/file-access`: browser open/save picker implementation.
- `src/adapters/archive`: ZIP-backed `.pmaker` codec.
- `src/adapters/preview`: prepares HTML documents and archive-relative resources
  for the isolated iframe.
- `src/features/deck-explorer`: chapter/slide navigation, rename, drag/drop and
  presenter assignment controls.
- `src/features/ai-prompt`: isolated prompt dialog and pure prompt construction;
  it does not connect to an AI provider or modify the document.
- `src/features/presenters`: presenter roster editor.
- `src/app`: application composition and top-level event/state coordination.
- `src/slide-runtime`: the standalone presentation player (`player.js`), the
  bridge injected into each exported slide (`slide-bridge.js`) and the native
  overlay appearance shared with the editor preview.
- `src/adapters/export`: single-file HTML export and its save helper.
- `src/adapters/recovery`: the IndexedDB rescue draft.
- `src/features/html-export`: the export dialog (whole deck, chapter, range).

## Deck editing

- `deck.json` is the authoritative index for the presentation title, chapter
  order, slide order, stable IDs, slide titles and presenter assignments.
- The order of `chapters` and each chapter's `slides` array is the visible order.
- Slide IDs are stable and independent from paths. Renaming a slide changes its
  manifest title, not its file path.
- Creating, duplicating, deleting and moving slides updates the in-memory
  document and its manifest together.
- Moving a slide between chapters preserves its ID, HTML file and assets.
- Reordering chapters changes only the manifest order.

## Presenter assignment

The manifest has a presenter roster. A chapter can define a default presenter;
a slide can inherit that default, explicitly select a presenter, or explicitly
have no presenter. The roster and assignments are persisted in `deck.json`.

## Editing and preview

Opening an existing document and creating a new one both enter the editing
workspace directly. The first slide is selected automatically.

- The source editor modifies the in-memory document only.
- The preview is refreshed from the current source, with a short debounce while
  typing. This is not a save operation.
- The preview runs in an iframe sandboxed with scripts enabled but without
  same-origin access to the editor.
- Relative images, media, classic scripts and stylesheets found in the archive
  are embedded into the preview. Advanced module imports and complex asset
  loading will be addressed with the full asset/runtime pipeline.

## Save semantics

- A new document has no file handle. Its first Save opens Save As and associates
  the chosen file with the editing session.
- Opening a document retains its file handle for subsequent overwrites.
- Save / Ctrl+S writes the complete in-memory document to the currently
  associated `.pmaker` file.
- Export copy opens a new destination and writes a snapshot without changing
  the current document's associated file handle.
- No automatic write to the .pmaker file is performed. Two seconds after each
  change, a rescue copy of the in-memory document is stored in IndexedDB; the
  welcome screen offers to recover it after an accidental close. Saving the
  file or discarding the changes deletes it.
- Undo / redo (buttons next to Overlays, Ctrl+Z / Ctrl+Y outside text fields)
  restores snapshots of the in-memory document. Typing in one slide or moving
  a slider within ~1 s forms a single step. The HTML editor keeps its own
  native text undo while it has focus.
- Navigating between slides and deck-structure operations do not write to disk.
  All changes remain in memory until Save or Export copy.

## Browser support and isolation

PMaker requires `showOpenFilePicker()`, `showSaveFilePicker()` and a secure
context (HTTPS or localhost). If the environment does not provide them, the
app displays a warning and disables document actions. It deliberately does not
fall back to HTML file inputs or download-based saving.

The static host never receives the selected presentation. The browser grants
access to the selected file. The slide preview uses a sandboxed iframe without
`allow-same-origin`, so slide scripts cannot read the editor's DOM or
same-origin storage.


## Interaction details

- Slide actions are exposed in a right-click context menu: open, rename,
  duplicate, move to another chapter, and delete.
- Chapter actions are exposed in a right-click context menu, while drag and drop
  is used to reorder chapters and slides.
- The sidebar width is adjustable using its divider; the divider also supports
  keyboard resizing and double-click reset.
- The editor and preview occupy the remaining workspace height. The slide title
  is shown in the explorer and is renamed there, rather than in a separate
  title toolbar above the editor.


## Workspace controls

- The HTML editor and slide preview share the available workspace height.
- Their divider can be dragged or adjusted with the keyboard; double-click
  restores the default split.
- A preview-only toggle hides the code pane and divider for a larger slide view.
- The editor's scrollbars use white thumbs for visibility against the dark source
  canvas.
- Appearance can be set to **System**, **Light**, or **Dark**. System follows
  the operating system's `prefers-color-scheme` and updates when it changes.
  The selected appearance is stored as an application preference, separately
  from the `.pmaker` document.


## Document-level presentation overlay

PMaker has one document-level overlay: the native slide counter. It is
independent from slide HTML and is rendered in a sibling layer above the
sandboxed slide iframe. Its geometry is normalized relative to the slide
canvas and scaled together with the preview.

- The counter supports current-only or current/total number formats, style
  presets, a compact appearance editor and anchor positions.
- Placement mode lets the counter move and resize on the preview. Its saved
  rectangle is also used by the layout-constraint contract.
- The core `getPresentationLayoutConstraints(manifest)` use case reports the
  counter's slide-pixel bounds and exclusion area. PMaker sends this payload to
  the preview iframe using `pmaker:presentation-layout-constraints`; AI prompt
  builders should consume the same data.
- Earlier version-1 documents may contain experimental HTML header, footer or
  custom overlay entries. The manifest validator removes those legacy entries
  while preserving any native slide counter.
- A missing `presentation` property in an early version-1 document is
  interpreted using default counter settings without marking the document dirty
  merely by opening.

The overlay inspector is a right-hand workspace sidebar containing only the
counter's number format, style, appearance, safe margin and position controls.
The placement-mode completion control remains in the sidebar footer, outside
the slide canvas, so the counter's corners stay accessible.


## AI prompt workflow

The AI prompt dialog is a local prompt-authoring tool. Its UI lifecycle lives in
`src/features/ai-prompt/ai-prompt-dialog.ts`; the deterministic prompt builder
lives in `prompt-builder.ts`. The app supplies a snapshot of the selected slide,
deck metadata and presentation-layout constraints.

The prompt dialog separates operation selection, deterministic prompt
construction, response validation and application. It samples up to two nearby
slides from the same chapter (then the wider deck) to infer the shared visual
system, including locally linked stylesheets that are part of the .pmaker file.
A replacement prompt deliberately excludes the selected slide's old HTML when
other style references exist, while retaining the document-level overlay safe
areas from getPresentationLayoutConstraints(manifest).

The workflow copies a prompt to the clipboard and then switches to an editable
agent-response field. A dedicated parser accepts exactly one complete HTML
document; multiple blocks, fragments and oversized responses are rejected.
Only after validation does the app replace the selected slide's in-memory HTML.
No network request or provider credential is involved, and saving remains
explicit. A future provider integration should be introduced behind a separate
adapter rather than coupling provider access to the dialog.


## Standalone HTML export

"HTML" in the header exports the whole deck, one chapter or a range of slides
as **one self-contained HTML file**. Each slide is prepared like the preview
(archive stylesheets, scripts and media inlined as data URLs), receives the
small player bridge, and is embedded in a JSON block. The player shows one
slide at a time in a sandboxed iframe and drives `data-step` builds with the
existing `slideui` messages (`setBuild`, `build-state`), so the exported file
behaves like the preview: arrows / space / click / swipe move step by step,
F toggles full screen, Home / End jump, `#n` in the URL opens slide n. Native
overlays are drawn by the player with the same appearance code as the editor.
Resources loaded from the internet (CDN fonts, MathJax…) are reported in the
export message because they will not work offline.

## Presentation language

`deck.json` may carry `language` (a BCP 47 tag such as `fr`). It is set from
the interface language when a presentation is created, can be changed in
Settings → This presentation, preselects the language of the AI prompt and is
written on the exported file's `<html lang>`. It is independent from the
interface language.


## Connected AI (phase 3)

The AI prompt dialog keeps its copy / paste workflow and, when Claude is
connected, adds **Generate with Claude**. The prompt is the same; PMaker sends
it with a short system prompt (`AI_SLIDE_SYSTEM_PROMPT`) and applies the single
HTML document of the answer to the target slide.

- **Connection pill** in the header ("Connect Claude") opens a small dialog:
  *My Claude subscription*, *API key* or *No connection*. Preferences are kept
  in `localStorage` (`pmaker-ai-settings`); the API key stays in memory for the
  tab unless "Remember the key" is ticked.
- **Subscription** (`src/adapters/ai/claude-code-local-generator.ts`): the
  Vite dev server (`npm run dev`) exposes `/api/claude-code/status` and
  `/api/claude-code/generate` through `tools/claude-code-bridge.ts`, which runs
  `claude -p --output-format stream-json` with the account signed in to Claude
  Code (`ANTHROPIC_API_KEY` is removed from its environment). It answers only
  pages of the same dev server and does not exist in the static build. For now
  this mode is meant for the project owner's computer.
- **API key** (`src/adapters/ai/claude-api-generator.ts`): the official
  `@anthropic-ai/sdk`, loaded on demand, calls the Messages API from the
  browser (`dangerouslyAllowBrowser`) with streaming, `claude-opus-5-5` by
  default, effort `medium`, and server-side refusal fallbacks
  (`server-side-fallback-2026-07-01`, `fallbacks: "default"`).
- **Background work**: the generation runs while the person keeps editing. A
  status chip next to undo / redo shows progress and can cancel the request.
  The result replaces the target slide even if another slide is selected, as
  one undo step; it is dropped if the slide was deleted or another
  presentation was opened meanwhile.

## Create in 3 steps (phase 4)

`src/features/three-step/` turns a pasted text into a deck: structure (plan),
content (text of each slide, no design), design (finished HTML slide).

- The plan is edited as text (`# Chapter` / `- Title :: brief`); the AI's JSON
  answer is converted to that format. Creating the plan adds draft slides
  (`<meta name="pmaker-draft">`) that show their content plainly, so the deck
  can be read at every stage. Draft slides are never used as style references.
- Content is stored in the archive as `pmaker/content.json` (source text and,
  per slide id: brief, title, points, exact data, speaker notes, stage, and the
  content used for the current design). See `src/core/model/deck-content.ts`.
- Design uses the regular slide prompt (rebuild) with the content as request,
  then `slide-check.ts` checks the result: own navigation, internet resources
  and, laid out in a hidden frame without scripts, text outside the canvas,
  cut off by its container or over an overlay's reserved area. One repair is
  asked with FIND/REPLACE blocks; the better version is kept.
- Once designed, the HTML is the reference. Editing a slide's content marks it
  "to update"; the update is a targeted edit of the existing HTML.
- "Generate everything" chains the three steps with Claude. Every step also
  has a copy/paste route. Before a change of several designed slides, their
  HTML is copied to `backups/<date_time>/` inside the .pmaker.

### Targeted modifications

"Edit in place" in the AI prompt now asks for FIND/REPLACE blocks
(`src/features/ai-prompt/edit-blocks.ts`) instead of a whole document, so
manual retouching is kept. A pasted answer may be blocks or a complete
document. With a connected Claude, if the blocks do not apply, the complete
document is asked once.

## Global style and overlays (phase 5)

- `theme.json` (`src/core/model/deck-theme.ts`): graphic style (minimalist, glassmorphism, swiss, neumorphism, brutalism) and palette, chosen separately in the Style window. `buildThemeCss` turns them into the component catalog (`pm-*` classes, `--pm-*` variables) injected into every slide; the AI is told to use only that catalog and to mark each top-level block with `data-pm-block="id"`.
- General overlays (`deck.json` → `presentation.overlays`): slide counter, header band and footer band (`BandOverlay`: left/centre/right texts with `{title} {chapter} {slide} {total} {date}`, optional logo under `assets/overlays/`, colours from the theme or custom). Each overlay has `hiddenOn` (slide ids). They are drawn by the editor, the exported player (`player.js`) and Present, never inside the slide.
- Their zones (`getPresentationLayoutConstraints(manifest, slideId)`) are reserved in every AI prompt and measured after each generation (`slide-check.ts`).
- Local overlays = slide blocks (`[data-pm-block]`). In the editor preview, hovering a block outlines it and shows an "AI" chip; the block window asks the AI to change that block only and `checkBlockOnlyChange` refuses any answer that touches the rest of the slide. Text stays directly editable on click.
- Changing the style or palette restyles every slide (CSS variables), the bands (theme colours) and the counter (`restyleCounterColors`).
- Animation: the theme also carries a pure-CSS animation kit (`MOTION_KIT` in `theme-css.ts`: entrances `pm-anim-rise/fade/zoom/slide/grow-x/grow-y/draw`, ambient loops `pm-anim-float/pulse/orbit/wave/flow/glow`, `pm-delay-1…6`). An entrance inside a hidden step waits for the step to be revealed. The animation level (0 static … 3 rich) and "reveal step by step" are chosen with a slider in the 3-step window and the AI prompt (`animation-control.ts`, remembered in localStorage). Each animated illustration is its own block (`data-pm-block="anim-…"`), so it can be changed with the block AI.
- **Created graphic styles** (`src/core/model/custom-style.ts`): `graphicStyle: "custom"` with its description in `custom` (radius, border, shadow, fonts, a few CSS rules on the `pm-*` classes). Everything is sanitised when read (AI answer, file, `theme.json`): no layout property, no at-rule, no URL; colours go through `--pm-*`, so any palette works.
- **Exchange** (`src/core/model/style-file.ts`): a `.pmstyle` JSON file holds a style, a palette or both; the AI answers in the same format.
- Styles created by the user or the AI are kept in "Your styles" (theme.json `savedStyles` + localStorage `pmaker-saved-styles`).

## Presenting (phase 6)

- Speaker notes: `src/core/model/slide-notes.ts`. Slides from "Create in 3 steps" keep their notes in `pmaker/content.json` (Content step); other slides use `pmaker/notes.json`. Edited under the preview ("Speaker notes"). Notes do not mark a design as outdated.
- The exported player (`player.js`) carries the notes, each slide's presenter, the presenter view (`presenter.js` + `presenter-styles.ts`, embedded in the deck data) and translated labels. Keys: P presenter view (second window: current and next slide or step, notes with A−/A+, presenter, clock, timer, laser, overview), G overview grid, digits + Enter jump to a slide. The presenter view drives the player with postMessage; the laser is drawn in the player's stage.
- Present in the app uses the same player; with the presenter view open, leaving full screen keeps the presentation open (Esc closes it).

## Phase 7: direct editing (arrange, images, annotations)

- `src/slide-runtime/editor-tools.js` is injected only into the editor preview
  (`injectEditorTools` in `slide-preview-document.ts`), never into exports.
  The editor picks the tool with `{ type: "pmaker:set-tool", tool }`.
- **Direct editing** (no mode to enter): drag a `data-pm-block` to
  move it, drag the corner handle to resize it, align it with the small
  toolbar, arrows nudge it (Shift = 10 px), Alt disables the snapping guides.
  The slide posts `pmaker:block-arrange`; `applyBlockArrangement` writes
  `translate`, `width`, `height` as inline styles on the block in the source.
  Clicking the selected block again selects a whole part of it (in an `anim-…`
  block the first click does); a double-click goes deeper. A part is arranged the same way
  and is identified by its child path from the block (`InnerElement`). An SVG
  drawing moves as a whole. Esc goes back to the block.
- **Replace image**: hovering a replaceable image (indexed
  `data-pmaker-img-index`) shows a chip; the file goes to
  `<slide folder>/images/` and `replaceImageSource` updates the n-th one.
  `listReplaceableImages` (`src/core/model/replaceable-images.ts`) defines
  them: `<img>`, SVG `<image>`, any element the AI declares with
  `data-pm-image="description"`, and an `<svg>` directly inside `.pm-image`.
  A drawn placeholder becomes an `<img>` of the same size. The AI prompt asks
  for `data-pm-image` on every picture the person should supply.
- **Annotate** (`src/features/slide-annotate/`): notes, zones and freehand
  marks drawn on a layer above the preview, each with an instruction. The
  slide answers `pmaker:hit-test` with the blocks under each mark;
  `buildAnnotationRequest` builds the request (positions, block ids, block
  sources), sent as a "modify" prompt (FIND/REPLACE edits) through Claude or
  copy/paste.
- **Pasted slides**: `softenBlanketPositionRules` (`layout-check.ts`) wraps
  `[data-step] { position… }` in `:where()`, because it cancelled the absolute
  position of whole scenes and threw cards out of the slide. The slide check
  measures the slide with its theme and its animations stopped.
- **Full canvas** (`deck-style/full-canvas.ts`): a slide written from scratch by
  the AI gets `data-pm-canvas="full"` on its root, which removes the theme's
  inner margin. Older slides keep it. Only enabled overlays reserve space.
- **Thinking in copied prompts** (`ai-prompt/art-direction.ts`): `withArtDirection`
  asks for a written idea before the code of a new slide; `buildImprovementPrompt`
  is a second message for the same chat. No layout rules there: they made the
  slides poorer.
- **Add to a block** (`slide-blocks/block-content.ts`): "+ Add" in the toolbar of a block puts a
  text, an image or a video in the selected container, or after the selected text;
  the changed blocks are remembered (`pending-changes.ts`), and "Harmonise the changes",
  above the slide, copies one prompt for all of them; each block of the answer is put
  in place separately. There is no "Arrange" mode: `editor-tools.js` does everything
  on the slide itself.
- **Enlarged video**: the slides are sandboxed frames, where the browser ignores a
  nested full screen. `slide-bridge.js` puts the video in the top layer of the slide
  and `player.js` gives the slide the whole window (`video-zoom`).
- **Animate** (`slide-blocks/block-motion.ts`, `slide-runtime/motion.css`):
  "Animation" writes `data-pm-motion="rise"…` and `data-step` on the element. The slide
  carries the stylesheet at the end of its body, so that text indexes do not move.
- **Write**: clicking a text edits it in place
  (`window.__pmakerText`); the toolbar is sized with `--pm-ui`, sent by the editor,
  so that it stays readable when the slide is shown reduced.
- **Order of appearance** (`slide-blocks/slide-steps.ts`): on a slide with steps, the
  block prompts list them and ask for a `data-step`; a new block without one comes last.
- **Videos** (`src/core/model/slide-videos.ts`): files go in `pm-videos/` beside the
  slide; those no slide uses any more are left out of the saved archive. The editor
  preview does not embed them: it receives them as blobs after loading
  (`pmaker:media`). Presentation and HTML export embed them as data URLs. The AI
  reserves a frame with `data-pm-video="description"`, and gets that rule only when
  the request, the plan or the slide mentions a video.
- **Change one block** (`slide-blocks/new-block.ts`): the AI returns the whole
  block in one html code block and `replaceBlock` swaps it. FIND/REPLACE marks
  are used only for changes to a whole slide, inside a text code block: without
  one, chats hide `=======` and HTML tags when the answer is copied.
- **New block** (`slide-blocks/new-block.ts`): "+ Block" asks the AI for one block
  only. `insertBlock` places it (absolute) in the slide and wraps its CSS in
  `@scope`, so the rest of the slide cannot change.
- **Moving**: an element dragged out of its container stays visible
  (`keepVisible` in `editor-tools.js`): containers that cut it get
  `overflow: visible`, and z-index is raised only when something hides it.
- **Create in 3 steps** has an options bar: graphic style and palette
  (`style-picker.ts`, applied at once) and animation, unfolded over the content.
