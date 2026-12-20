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
- Saving is explicit: no autosave or recovery store is used.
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
- `src/features/presenters`: presenter roster editor.
- `src/app`: application composition and top-level event/state coordination.
- `src/slide-runtime`: reserved boundary for progressive builds and the
  standalone presentation player.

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
- No automatic writes, background autosave, local recovery, or browser storage
  are performed.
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


## Document-level presentation overlays

Presentation UI is stored in the optional `deck.json` `presentation` property.
It is independent from slide HTML and is rendered in a sibling layer above the
sandboxed slide iframe. The layer shares the slide's authoring coordinate space
and is scaled together with the iframe, both in the editor preview and in
presentation mode.

- Overlays are document-owned components rendered in a sibling layer above the
  slide iframe. The native `slide-counter` remains semantic; `header`,
  `footer` and one `custom` overlay are sandboxed HTML fragments.
- Header/footer/custom overlays use sandboxed HTML supplied through a compact
  source field. New overlays start empty and are intended to be populated by
  the AI; no visual preset gallery is provided. They can contain dynamic deck,
  chapter and slide information.
- The custom overlay is independent and renders last. It can visually replace
  a footer or counter without making the semantic components unavailable.
- Geometry is normalized relative to the slide canvas. Updating HTML changes
  only content and preserves each overlay's saved rectangle.
- Placement mode allows every enabled overlay to be dragged and resized on the
  preview; HTML iframes temporarily disable pointer events in placement mode.
- Every enabled overlay produces a reserved safe area. The core
  `getPresentationLayoutConstraints(manifest)` use case returns slide-pixel
  bounds and exclusion rectangles. PMaker sends this payload to the preview
  iframe using `pmaker:presentation-layout-constraints`; AI prompt builders
  should include the same data in their slide-generation contract.
- Dynamic placeholders such as `{{pmaker.slide.current}}` are resolved per
  slide. The same runtime values are available through `window.pmaker` inside
  the isolated HTML frame.
- Early format-version-1 documents without `presentation` continue to open
  with default runtime settings without being marked dirty merely by opening.


The document-level overlay inspector is a right-hand workspace sidebar with
presets, anchor positions and a compact appearance editor. It reuses the
application's auto-hiding pill scrollbar. Placement-mode completion is kept in
the sidebar footer, outside the slide canvas, so the slide's corners remain
unobstructed.
