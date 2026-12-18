# Development setup

## Requirements

- Node.js **20.19+** or **22.12+**.
- npm (installed with Node.js).
- A modern browser. Directory mode depends on the browser's File System Access API.

## Install and run

From the repository root, on the `rebuild/architecture-foundation` branch:

```bash
npm install
npm run dev
```

Vite prints a local URL (normally `http://localhost:5173`). Open it in a browser.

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

To try the directory flow, open the repository's `examples/minimal-deck/` folder.

The initial UI can open a version-1 deck directory or import a version-1
`.pmaker` archive, show its chapter/slide structure, and read a selected slide's
HTML source. Editing, preview rendering, archive export UI, and the player are
not implemented yet.
