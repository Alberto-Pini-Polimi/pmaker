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

- **New presentation** creates a document in memory.
- **Open .pmaker** opens an existing document.
- **Save / Ctrl+S** overwrites the currently opened file. For a new document,
  the first Save asks where to create it.
- **Export copy** writes a separate snapshot without changing the current
  document's save target.

The browser must support `showOpenFilePicker()` and `showSaveFilePicker()`
and the app must run in a secure context (HTTPS or localhost). Otherwise PMaker
displays a warning and disables document actions. No fallback download workflow,
autosave, or recovery storage is provided.

## Architecture and format

- [Architecture](docs/ARCHITECTURE.md)
- [Document format](docs/DECK_FORMAT.md)
- [Development setup](docs/DEVELOPMENT.md)
- [Static deployment](docs/DEPLOYMENT.md)

The current foundation creates a blank document, opens and decodes an existing
`.pmaker` archive, lists chapters and slides, inspects a slide's HTML source,
saves over the associated file, and exports a separate copy. The editor, live
preview, player, and complete asset pipeline are not implemented yet.
