# Rebuild architecture

This branch starts a new implementation alongside the existing single-file studio.
The legacy application remains in `presentation/pmaker.html` as a behavioral
reference; it is not modified or removed by the rebuild.

## Product constraints

- The application is client-side and can be deployed as static files.
- There is no application backend, account system, or remote database.
- A slide remains ordinary HTML. CSS, JavaScript, and media assets remain normal
  files rather than being converted into a proprietary slide representation.
- A working deck can be a directory or a portable `.pmaker` archive.
- Core rules must not depend on the DOM, Vite, or a particular storage mechanism.

## Technology choices

- **TypeScript** for explicit data contracts and compile-time checks.
- **Vite** for local development and production static builds.
- **Plain HTML/CSS/TypeScript** for the UI; no React or other UI framework.
- **CodeMirror** is a planned editor dependency, not part of this initial scaffold.
- **fflate** provides ZIP encoding and decoding for the `.pmaker` container.

## Dependency direction

```text
UI features
    |
    v
Core use cases -----> Core ports (interfaces)
                           ^
                           |
                      Adapters
                 (filesystem, archive)
```

The core defines what an operation needs. An adapter implements that contract.
For example, the directory adapter knows about browser file handles, while a
use case only knows about the `DeckRepository` interface.

The UI should call use cases rather than write files directly. This creates a
single place to add validation, autosave policy, undo/redo, AI operations, and
future batch actions.

## Current source layout

- `src/core/model`: versioned deck data model and validation.
- `src/core/ports`: contracts for directory workspaces and archive encoding.
- `src/core/use-cases`: application operations independent from UI components.
- `src/adapters/filesystem`: browser directory access implementation.
- `src/adapters/archive`: ZIP-backed `.pmaker` implementation.
- `src/app`: application composition and top-level UI wiring.
- `src/slide-runtime`: reserved boundary for the independent slide player.

The first UI is deliberately small: it can open a directory manifest, import a
`.pmaker` archive, list chapters/slides, and read a selected slide's source.
It is an architecture smoke test, not yet the replacement editor.

## Persistence rules to preserve

- Never mark a slide as saved until the corresponding write succeeds.
- Serialize writes per file and retain dirty state after a failed write.
- Multi-file operations should either complete or expose a recoverable partial
  result; do not silently discard the previous version.
- Treat a directory manifest as versioned data, not as the only source of truth
  when migrating legacy folders. Missing or stale manifests should eventually
  trigger an explicit import/reconciliation flow.
- Keep stable slide IDs independent from file paths.

## Browser security and isolation

Directory access is granted by the user through browser UI and requires a secure
context. The static host never receives the selected files. Archive imports are
parsed in the browser and paths are validated before they are used.

When the slide runtime is implemented, slide HTML and its scripts must be kept
separate from the editor's application context. The exact iframe sandbox policy
must be tested against the runtime features before it is finalized.
