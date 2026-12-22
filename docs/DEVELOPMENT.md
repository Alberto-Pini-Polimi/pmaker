# Development setup

## Requirements

- Node.js **20.19+** or **22.12+**.
- npm (installed with Node.js).
- A recent Chromium-based browser exposing the File System Access API.

## Install and run

From the repository root, on the branch you want to run:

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

The **Start guided tour** action on the welcome screen opens the built-in
tutorial. The guide is bundled into the static application as source
HTML/CSS/JS; it does not fetch a separate archive.

Choose **New presentation** to create a blank document and enter the editor.
Use **+ Chapter** and **+ Slide** in the sidebar to build the deck. Each slide
is an HTML file and can use local CSS, JavaScript and other assets. Use **Open**
to load an existing `.pmaker` file.

Editing does not write to the file automatically. Use Save / Ctrl+S to
overwrite the opened file, or Export copy to create a separate `.pmaker`
document. There is no autosave or recovery store.

The source editor is currently a lightweight HTML textarea with line numbers,
Tab indentation and cursor position feedback. Syntax highlighting and richer
code-editing features can be added independently later.


## AI prompt workflow

Use the **AI prompt** control to the right of the preview navigation arrows.
Choose whether to modify the current slide or rebuild it from scratch, describe
the task and select language, theme, composition and motion preferences. The
prompt can include neighbouring slides and their local stylesheets as visual
references, and always carries the document-level overlay safe areas.

After copying the prompt to an AI agent, paste its response into the second
dialogue step. PMaker accepts one complete HTML document, validates it and
applies it to the currently selected slide in memory. It does not contact an AI
provider or store API credentials. Save explicitly to write the change to the
.pmaker file.
