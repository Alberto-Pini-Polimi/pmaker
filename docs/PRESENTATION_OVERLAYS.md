# Document-level presentation overlays

## Purpose

Overlays are UI elements owned by the presentation document rather than by any
individual slide. PMaker renders them in a dedicated layer above the isolated
slide iframe. They are stored in the `presentation.overlays` array in
`deck.json`, not copied into individual slide HTML files.

PMaker supports three overlay types:

- **Slide counter**: shows the current slide number, optionally with the total.
- **Header**: shared text with an optional image logo.
- **Footer**: shared text with an optional image logo.

The header and footer are disabled by default so existing presentations keep
their previous appearance. Their text, optional logo asset, arrangement,
dimensions, position and visual style are persisted in the document. Uploaded
logos are copied into the `.pmaker` archive under `assets/overlays/`, so the
document remains portable and does not depend on external image URLs.

## Geometry

Each overlay stores a normalized rectangle relative to the slide canvas:

- `x`, `y`: top-left corner, where 0 is the left/top edge and 1 is the
  right/bottom edge.
- `width`, `height`: fractions of the slide width and height.
- `safeMargin`: extra distance around the visible overlay, in slide authoring
  pixels.

The rectangle is scaled together with the slide, so its placement is identical
in the editor preview and presentation mode. Header and footer additionally
store explicit text, optional logo path, logo size and an arrangement
(`logo-left`, `logo-right` or `logo-top`). Their width and height can be
edited numerically in slide pixels or by dragging the resize handle in the
preview.

## Visual settings and editing

The right-side presentation inspector contains three independent accordion
sections: **Slide counter**, **Header** and **Footer**. All three sections are
collapsed whenever the inspector is opened. Each section can be enabled
independently.

The counter retains its number format, presets, position anchors, safe margin
and compact style editor. Header and footer provide text and optional logo
selection/upload, logo arrangement, logo size, eight position anchors,
dimensions and typography/surface controls.

The **Adjust position** action enables direct manipulation on the preview.
Enabled overlays can be dragged to move them and resized with the bottom-right
handle. The edit mode shows the safe-area outline and snapping guides, and
temporarily disables inline editing in the slide iframe. Disabled overlays
remain editable through the inspector's position and dimension controls.

## Safe-area contract

The core use case `getPresentationLayoutConstraints(manifest)` returns:

- `schemaVersion`: version of the constraints payload.
- `slideSize`: the slide canvas dimensions in authoring pixels.
- `reservedAreas[]`: enabled overlays, each with its visible `bounds` and
  expanded `safeArea`.

The preview receives the same structure in the
`pmaker:presentation-layout-constraints` message. Consumers should avoid
placing important foreground content inside `safeArea`, while backgrounds and
full-bleed decorative elements may extend behind overlays. Header and footer
therefore reserve space just like the slide counter.

AI generation and editing prompts should consume these constraints rather than
inferring reserved regions from screenshots or hard-coding default positions.

## Compatibility

The `presentation` property remains optional in format-version-1 documents.
Older documents with only a slide counter remain valid. Missing header/footer
settings are supplied as disabled defaults in the inspector and are persisted
when the user next changes and saves presentation settings.
