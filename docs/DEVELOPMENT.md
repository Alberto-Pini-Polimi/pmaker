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

Create a new presentation or open an existing `.pmaker` file. Both actions
enter the source editing workspace directly and automatically select the first
slide. The editor updates an isolated live preview while typing.

Editing does not write to the file. Use Save / Ctrl+S to overwrite the opened
file, or Export copy to create a separate `.pmaker` document. There is no
autosave or recovery store.

The source editor is currently a lightweight HTML textarea with line numbers,
Tab indentation and cursor position feedback. Syntax highlighting and richer
code-editing features can be added independently later.
