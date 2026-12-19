# Document-level presentation overlays

## Purpose

Overlays are UI elements owned by the presentation document rather than by any
individual slide. PMaker renders them in a dedicated layer above the sandboxed
slide iframe. Slides remain ordinary HTML and do not need to include or position
the counter themselves.

The first semantic component is the slide counter. It is intentionally not a
generic text box: PMaker owns its value and updates it from the document's
current slide order. The user can customize its visual style and geometry.

## Geometry

Each overlay stores a normalized rectangle relative to the slide canvas:

- `x`, `y`: top-left corner, where 0 is the left/top edge and 1 is the
  right/bottom edge.
- `width`, `height`: fractions of the slide width and height.
- `safeMargin`: extra distance around the visible overlay, in slide authoring
  pixels.

The rectangle is scaled together with the slide, so its placement is identical
in the editor preview and presentation mode.

## Safe-area contract

The core use case `getPresentationLayoutConstraints(manifest)` returns:

- `schemaVersion`: version of the constraints payload.
- `slideSize`: the slide canvas dimensions in authoring pixels.
- `reservedAreas[]`: enabled overlays, each with its visible `bounds` and
  expanded `safeArea`.

The preview receives the same structure in the
`pmaker:presentation-layout-constraints` message. Consumers should avoid
placing important foreground content inside `safeArea`, while backgrounds and
full-bleed decorative elements may extend behind overlays.

AI generation and editing prompts should include these constraints verbatim or
as an equivalent structured description. They must not infer the reserved
regions from screenshots or hard-code the default counter location.

## Editing interaction

The presentation settings control in the application header opens the semantic
counter settings dialog. The user can configure visibility, value format,
typography, colors, opacity, border, padding, corner radius, shadow and safe
margin.

The **Adjust position on slide** action enters an explicit placement mode:
drag the overlay to move it and use its bottom-right handle to resize it. The
mode provides a visual safe-area outline and snapping to canvas edges and
center lines. It temporarily disables inline editing in the slide iframe.
