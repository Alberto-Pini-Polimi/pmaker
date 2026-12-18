# Rebuild architecture

PMaker is a browser-based, client-side presentation editor. This branch is the
new implementation; there is no application backend or remote database.

## Product constraints

- The only native project/document format is a single `.pmaker` file.
- A `.pmaker` file is a ZIP container with a versioned `deck.json` manifest
  and the original slide and asset files.
- Slides remain ordinary HTML. CSS, JavaScript, and media assets are preserved
  as normal files rather than converted into a proprietary slide representation.
- The application opens and saves files directly through the browser's File
  System Access API. It does not expose a folder-based project workflow.
- No autosave or recovery store is used. Saving is explicit.
- The production application can be hosted as static files; no backend is needed.
- Core rules must not depend on the DOM, Vite, or a particular browser API.

## Technology choices

- **TypeScript** for explicit data contracts and compile-time checks.
- **Vite** for local development and production static builds.
- **Plain HTML/CSS/TypeScript** for the UI; no React or other UI framework.
- **A native textarea source editor** is used in this initial vertical slice.
  A richer code editor can replace it later without changing the document model.
- **fflate** provides ZIP encoding and decoding for the `.pmaker` container.

## Dependency direction

```text
UI
 |
 v
Core use cases -----> Core ports (interfaces)
                           ^
                           |
                      Adapters
              (file picker, ZIP codec, preview)
```

The core defines what an operation needs. An adapter implements that contract.
The browser file adapter owns the File System Access API; the use cases only
know about the `PmakerFileAccess` interface.

The UI calls use cases rather than handling ZIP bytes or native file handles
directly. The slide preview adapter translates archive-relative asset
references into embedded data URLs; it does not depend on the editor UI.

## Current source layout

- `src/core/model`: versioned deck manifest and in-memory document model.
- `src/core/ports`: contracts for document file access and ZIP encoding.
- `src/core/use-cases`: create, open, save, and export document operations.
- `src/adapters/file-access`: browser open/save picker implementation.
- `src/adapters/archive`: ZIP-backed `.pmaker` codec.
- `src/adapters/preview`: prepares HTML documents and local resources for the
  isolated iframe preview.
- `src/app`: application composition, sidebar, source editor and preview UI.
- `src/slide-runtime`: reserved boundary for progressive builds and the
  standalone presentation player.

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

- A newly created document has no file handle. Its first Save opens Save As and
  associates the chosen file with the current editing session.
- Opening a document retains its file handle for subsequent overwrites.
- Save / Ctrl+S writes the complete in-memory document to the currently
  associated `.pmaker` file.
- Export copy opens a new destination and writes a snapshot without changing
  the current document's associated file handle.
- No automatic writes, background autosave, local recovery, or browser storage
  are performed.
- Navigating between slides does not save to disk; all slide edits remain in
  the in-memory document until Save or Export copy.

## Browser support

PMaker requires both `showOpenFilePicker()` and `showSaveFilePicker()` plus a
secure context (HTTPS or localhost). If the environment does not provide them,
the app displays a warning and disables document actions. It deliberately does
not fall back to HTML file inputs or download-based saving.

## Browser security and isolation

The static host never receives the selected presentation. The browser grants
access to the selected file. The slide preview uses a sandboxed iframe with no
`allow-same-origin` permission, so slide scripts cannot read the editor's DOM
or same-origin storage.
