# Document-level presentation overlays

## Purpose

Overlays are document-owned elements stored in `presentation.overlays` in
`deck.json`. They render in a sibling layer above the slide iframe and are
saved in the `.pmaker` archive. PMaker provides four overlay types:

- **Slide counter**: a native, dynamic current/total indicator with its own
  compact style and anchor controls.
- **Header** and **footer**: shared HTML fragments for content repeated across
  slides.
- **Custom overlay**: one independent HTML layer for a floating component, a
  custom footer, or another composition that should not be coupled to the
  header/footer.

Header/footer/custom content runs in a separate sandboxed iframe, keeping it
isolated from the editor and the slide document.

## HTML content

Header and footer each provide a small set of ready-made HTML snippets.
Choosing one only fills the existing AI-managed source field; that same HTML
field remains the single source of truth and the normal overlay renderer shows
the result. The snippets are not a separate renderer preset system. The custom
overlay intentionally has no presets and exposes only its compact source field.

Each section shows its enable toggle and, while enabled, a compact one-line
HTML source field. New overlays start with empty HTML; the source is intended
to be written by the AI or populated from one of the header/footer snippets.
Existing saved HTML is preserved.

HTML fragments are limited to 100,000 characters. Inline scripts are enabled
inside the sandboxed iframe. Embedded third-party iframes are supported subject
to the browser sandbox and the provider's own embedding policy. The sandbox
does not grant same-origin access to PMaker's editor.

## Dynamic template data

PMaker resolves these tokens when an HTML fragment is rendered:

- `{{pmaker.deck.title}}`
- `{{pmaker.chapter.title}}`, `{{pmaker.chapter.current}}`,
  `{{pmaker.chapter.total}}`
- `{{pmaker.slide.current}}`, `{{pmaker.slide.total}}`,
  `{{pmaker.slide.progress}}`, `{{pmaker.slide.title}}`

The same information is exposed to scripts inside the iframe as an immutable
`window.pmaker` object with `deck`, `chapter` and `slide` properties.
An HTML footer or custom overlay can therefore include its own slide counter.
The separate native counter remains available; disable it when the HTML already
shows the same information to avoid duplicates.

## Geometry and direct manipulation

All overlay types store a normalized rectangle relative to the slide canvas.
When **Adjust position** is active, every enabled overlay can be dragged and
resized from its bottom-right handle. The grip belongs to the overlay's own
rectangle and uses the slide's scaled coordinate space. Position and size are
persisted in the document. Updating HTML changes only content; it never resets
the saved rectangle.

The layout-constraint contract reports each enabled overlay's actual saved
rectangle and expands it by the configured safe margin. Slide content and AI
generation tools can use the same geometry rather than guessing where overlays
appear.

## Layering

Overlays render in manifest order. The built-in counter, header and footer are
independent semantic components. The single custom overlay is rendered last,
so it sits above other overlays if their rectangles intersect. It can visually
replace a footer or counter, but it does not delete or disable those components
automatically. When its HTML includes dynamic slide tokens, the inspector warns
if the separate counter is still enabled.

## Compatibility

The optional `presentation` property remains compatible with
format-version-1 documents. Older header/footer entries with text and logo
fields continue to render until HTML content is supplied; then the HTML content
becomes the source of truth and obsolete fields are removed. Existing overlay
rectangles and saved HTML remain unchanged when documents are opened.
