# Development setup

## Requirements

- Node.js **20.19+** or **22.12+**.
- npm (installed with Node.js).
- A recent Chromium-based browser exposing the File System Access API.

## Install and run

From the repository root, on the `rebuild/architecture-foundation` branch:

```bash
npm install
npm run dev
```

Vite prints a local URL (normally `http://localhost:5173`). Open it in Chrome,
Edge, or another supported Chromium browser.

Useful commands:

```bash
npm run typecheck
npm run build
npm run preview
```

- `typecheck` runs the TypeScript compiler without generating output.
- `build` type-checks the project and creates the static production bundle in
  `dist/`.
- `preview` serves the production bundle locally.

## Current editing workflow

The **New** action in the top toolbar and **Start guided tour** on the welcome
screen both open the same built-in tutorial. The guide is bundled into the
static application as source HTML/CSS/JS; it does not fetch a separate archive.

To build your own deck, use **+ Chapter** and **+ Slide** in the sidebar. Each
slide is an HTML file, and it can use local CSS, JavaScript and other assets.
Use Open to load an existing `.pmaker` file.

Editing does not write to the file automatically. Use Save / Ctrl+S to
overwrite the opened file, or Export copy to create a separate `.pmaker`
document. There is no autosave or recovery store.

The source editor is currently a lightweight HTML textarea with line numbers,
Tab indentation and cursor position feedback. Syntax highlighting and richer
code-editing features can be added independently later.


## AI prompt workflow

Use the **AI prompt** control above the preview navigation arrows to prepare a
prompt for the selected slide. Choose the output target and visual preferences,
then copy the prompt into an AI assistant of your choice. The prompt includes
the current slide as a reference by default and respects the reserved slide
counter area.

This workflow is local and copy-only: it does not contact an AI provider, store
API credentials or change the open presentation.
