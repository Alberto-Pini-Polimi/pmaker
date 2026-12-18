# PMaker

PMaker is a local-first, browser-based presentation editor. The new implementation
uses TypeScript, Vite, and plain HTML/CSS without React or an application backend.

## Run locally

Requirements: Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

Vite prints the local development URL. Build the static production site with:

```bash
npm run build
npm run preview
```

The production files are written to `dist/` and can be hosted on GitHub Pages,
Caddy, Nginx, or another static web server. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Native document format

PMaker uses one native project format: `.pmaker`. It is a ZIP container holding
a `deck.json` manifest, editable HTML slides, and all their assets. There is no
folder-based project workflow.

- **New presentation** creates a document and opens its first slide in the editor.
- **Open .pmaker** opens an existing document directly in the editor.
- **Live preview** follows source changes without saving the document.
- **Save / Ctrl+S** overwrites the currently opened file. For a new document,
  the first Save asks where to create it.
- **Export copy** writes a separate snapshot without changing the current
  document's save target.

The browser must support `showOpenFilePicker()` and `showSaveFilePicker()`
and the app must run in a secure context (HTTPS or localhost). Otherwise PMaker
displays a warning and disables document actions. No fallback download workflow,
autosave, or recovery storage is provided.

## Current editing workflow

The workspace contains a slide list, a source editor and an isolated live
preview. Editing changes only the in-memory document. Use Save or Export copy
to persist the result. The preview embeds local resources from the archive when
they can be resolved relative to the selected slide.

The source editor currently provides line numbers, Tab indentation and cursor
position feedback. Syntax highlighting and richer code-editing features can be
added independently later.

## Architecture and format

- [Architecture](docs/ARCHITECTURE.md)
- [Document format](docs/DECK_FORMAT.md)
- [Development setup](docs/DEVELOPMENT.md)
- [Static deployment](docs/DEPLOYMENT.md)
