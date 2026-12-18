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

You do not need to run `npm create vite` in this repository: the Vite project
configuration and `package.json` are already present. `npm install` installs
Vite and the other declared dependencies locally.

## Current foundation

The UI can create a new in-memory presentation, open an existing `.pmaker`
file, list its chapter/slide structure, and inspect a selected slide's HTML
source. Save / Ctrl+S overwrites the open file (or asks for a filename for a
new document); Export copy creates a separate file.

No autosave or recovery storage is implemented. Editing, live preview,
presentation playback, and complete asset management are later steps.
