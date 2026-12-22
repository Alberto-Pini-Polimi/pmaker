# PMaker 1.0.0

The first stable release of the TypeScript/Vite-based PMaker application. This release replaces the earlier standalone SlideUI v2 HTML editor with a local-first presentation workspace and a native single-file project format.

## Highlights

- **Native project files:** presentations use the `.pmaker` format, a ZIP archive containing a `deck.json` manifest, editable HTML slides, and their assets.
- **Presentation workspace:** create and manage chapters and slides, rename and reorder them, duplicate or delete slides, and move slides between chapters.
- **HTML editing and live preview:** edit slide source while seeing an isolated live preview. The editor and preview panes can be resized, and the source pane can be hidden for a slide-focused view.
- **Presenter management:** maintain a presenter roster and assign presenters to chapters or individual slides.
- **Presentation settings:** configure the native slide counter overlay and choose System, Light, or Dark application appearance.
- **AI-assisted authoring:** prepare context-aware prompts for an external AI assistant, then paste a complete HTML response back into PMaker for validation and application. The prompt workflow is provider-agnostic; this release does not include a built-in remote AI service.
- **Guided introduction:** an integrated tutorial introduces the editor and its workflow.

## Documents and saving

A `.pmaker` document is a ZIP container with a versioned `deck.json` manifest. Slide HTML, styles, scripts, and media remain ordinary files inside the archive.

Saving is explicit: **Save / Ctrl+S** overwrites the currently opened document, while **Export copy** writes a separate snapshot. PMaker does not automatically save changes and does not provide background autosave or recovery storage.

## Requirements

- A recent Chromium-based browser with the File System Access API (for example, Chrome or Edge).
- A secure context when hosted (HTTPS or localhost).
- Node.js 20.19+ or 22.12+ and npm only when running the development server or building from source.

## Known limitations

- File open/save actions depend on browser support for `showOpenFilePicker()` and `showSaveFilePicker()`; unsupported environments display a warning and disable document actions.
- There is no folder-based project workflow, download-based save fallback, autosave, or recovery store.
- AI generation is performed using an external assistant: PMaker prepares prompts and validates pasted HTML, but does not contact an AI provider in this release.

## Release scope

This release is based on the 101-commit architectural rebuild promoted from `rebuild/architecture-foundation` to `main`. The additional 39 commits on `nathan/phase-8` are intentionally not included in v1.0.0.

The original SlideUI v2 application is preserved separately in the `legacy_version` release.
