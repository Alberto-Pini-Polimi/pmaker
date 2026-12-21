# PMaker

PMaker is a local-first, browser-based presentation editor. The implementation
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

- **New presentation** asks for an optional title, creates a blank document
  (one chapter, one title slide) and opens it in the editor.
- **Start guided tour** opens the animated tour of the editor.
- **Open .pmaker** opens an existing document directly in the editor.
- **Live preview** follows source changes without saving the document.
- **Save / Ctrl+S** overwrites the currently opened file. For a new document,
  the first Save asks where to create it.
- **Export copy** writes a separate snapshot without changing the current
  document's save target.

The browser must support `showOpenFilePicker()` and `showSaveFilePicker()`
and the app must run in a secure context (HTTPS or localhost). Otherwise PMaker
displays a warning and disables document actions. There is no fallback download
workflow, autosave or recovery storage.

## Editing the deck

The workspace has a compact deck explorer on the left and HTML source editor /
live preview on the right. It currently supports:

- Adding chapters and slides.
- Renaming the presentation, chapters and slides inline.
- Reordering chapters and slides by drag and drop, including moving slides
  between chapters.
- Duplicating and deleting slides; empty chapters can be removed.
- Managing a presenter roster and assigning presenters to individual slides
  or as a default for an entire chapter.

These deck-structure and source changes are kept in memory until Save or Export
copy. The deck title, chapter/slide order, slide titles and presenter assignments
are persisted in `deck.json`.

The source editor currently provides line numbers, Tab indentation and cursor
position feedback. Syntax highlighting and richer code-editing features can be
added independently later.

## Architecture and format

- [Architecture](docs/ARCHITECTURE.md)
- [Document format](docs/DECK_FORMAT.md)
- [Development setup](docs/DEVELOPMENT.md)
- [Static deployment](docs/DEPLOYMENT.md)


## Workspace appearance

The code/preview divider can be dragged to change the split. **Preview only**
hides the source pane for a slide-focused view.

The gear icon at the right of the header opens **Settings** (application
preferences, stored in the browser and never written into the document):

- **Language**: Français, Italiano or English. The whole interface is
  translated; messages live in `src/i18n/messages.ts` (key = English text).
- **Appearance**: Light, Dark, or System (follows the operating system).

Presentation **overlays** (slide counter…) are document content and have their
own **Overlays** button (layers icon) in the preview toolbar.
