# Document-level presentation overlays

## Purpose

Overlays are UI elements owned by the presentation document rather than by any
individual slide. PMaker renders them in a dedicated layer above the isolated
slide iframe. They are stored in the `presentation.overlays` array in
`deck.json`, not copied into individual slide HTML files.

PMaker supports a slide counter, a header and a footer. Header and footer are
disabled by default. Their text, optional logo asset, horizontal logo order,
content alignment, dimensions and visual style are persisted in the document.
Uploaded logos are copied into the `.pmaker` archive under
`assets/overlays/`.

## Header and footer layout

The header is anchored to the top edge and the footer to the bottom edge.
Their horizontal position is intentionally fixed; width and height remain
editable in slide pixels. The content alignment slider places the combined
logo-and-text group along the horizontal axis (0 = left, 50 = center,
100 = right). A switch controls whether the logo appears before or after the
text.

The inspector offers three compact style presets derived from the document
palette: transparent outline, rounded surface and square surface. Selecting a
preset provides a starting point; typography, colors, opacity, border, radius,
padding and shadow remain manually overridable.

## Geometry

Each overlay stores a normalized rectangle relative to the slide canvas.
Header and footer have fixed top/bottom anchors; their width and height remain
persisted and editable. The slide counter retains its movable normalized
rectangle and safe margin.

## Inspector and direct manipulation

The right-side presentation inspector has three independent accordion
sections: **Slide counter**, **Header** and **Footer**. All three are collapsed
when the inspector is opened. The counter retains its position anchors and
direct move/resize mode. Header and footer do not expose position controls;
their size is controlled numerically, and their fixed top/bottom placement
keeps their role obvious.

## Document palette

The preset colors are read from the theme file referenced by `manifest.theme`.
PMaker maps `bg`, `fg`, `card`, `accent`, `accent2` and `accent3` into
the overlay style system. Documents without a compatible theme file use a
neutral fallback palette. Preset selection copies those colors into the overlay
style, which can always be overridden with the custom appearance controls.

## Compatibility

The `presentation` property remains optional in format-version-1 documents.
Legacy header/footer `layout` values are accepted and migrated to the new
logo-order and alignment fields when the inspector opens.
