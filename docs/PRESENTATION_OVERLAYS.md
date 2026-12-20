# Document-level presentation overlays

## Purpose

Overlays are document-owned UI elements rendered above the slide iframe. They
are stored in `presentation.overlays` in `deck.json`, not copied into
individual slide HTML files.

PMaker supports a slide counter, a header and a footer. The header and footer
are disabled by default. Each can contain an arbitrary HTML fragment, including
custom CSS and embedded iframes. Their content is saved in the `.pmaker`
archive and rendered in a separate sandboxed iframe, keeping it isolated from
the editor and the slide document.

## Header and footer editor

The right-side inspector offers three document-palette-aware presets:
transparent outline, rounded surface and square surface. A preset controls the
overlay container's fill, border and shape. The HTML editor controls everything
inside the container: text, images, layout, CSS and embedded content. There are
no separate text, logo, alignment or numeric-size controls.

The HTML fragment is limited to 20,000 characters. Use inline CSS or a
`<style>` block for custom appearance. External embeds can be added with an
ordinary `<iframe src="…">` element; their availability and interaction still
depend on the embedded provider and browser sandbox restrictions. The HTML
preview updates when **Apply HTML** is selected. Ctrl+Enter applies the current
fragment from the editor.

## Geometry and direct manipulation

All three overlays store a normalized rectangle relative to the slide canvas.
When **Adjust position** is active, each enabled overlay can be dragged to move
and resized from its bottom-right handle. Position and size are persisted in
the document. Opening the inspector does not overwrite these coordinates.

The layout-constraint contract reports the actual saved rectangle and expands
it by the overlay's configured safe margin. Slide content and future generation
tools can consume the same geometry rather than guessing where overlays appear.

## Document palette

Preset colors are read from the theme file referenced by `manifest.theme`.
PMaker maps `bg`, `fg`, `card`, `accent`, `accent2` and `accent3` into
the overlay style system. Documents without a compatible theme use a neutral
fallback palette. A preset can be changed at any time; custom HTML can also
override the variables `--pmaker-text` and `--pmaker-accent`.

## Compatibility

The optional `presentation` property remains compatible with
format-version-1 documents. Older header/footer entries with text and logo
fields continue to render until the user applies HTML in the new editor; at
that point the custom HTML becomes the source of truth and the legacy fields
are removed. The previous `layout`, `justify` and logo-order fields remain
accepted when reading those older documents.
