# Document-level presentation overlays

## Purpose

Overlays are UI elements owned by the presentation document rather than by any
individual slide. PMaker renders them in a dedicated layer above the sandboxed
slide iframe. Slides remain ordinary HTML and do not need to include or position
the counter themselves.

The first semantic component is the slide counter. PMaker owns its value and
updates it from the document's current slide order. The current slide number is
rendered prominently; when the total is shown, it is deliberately smaller and
muted.

## Geometry

Each overlay stores a normalized rectangle relative to the slide canvas:

- \`x\`, \`y\`: top-left corner, where 0 is the left/top edge and 1 is the
  right/bottom edge.
- \`width\`, \`height\`: fractions of the slide width and height.
- \`safeMargin\`: extra distance around the visible overlay, in slide authoring
  pixels.

The rectangle is scaled together with the slide, so its placement is identical
in the editor preview and presentation mode.

## Safe-area contract

The core use case \`getPresentationLayoutConstraints(manifest)\` returns:

- \`schemaVersion\`: version of the constraints payload.
- \`slideSize\`: the slide canvas dimensions in authoring pixels.
- \`reservedAreas[]\`: enabled overlays, each with its visible \`bounds\` and
  expanded \`safeArea\`.

The preview receives the same structure in the
\`pmaker:presentation-layout-constraints\` message. Consumers should avoid
placing important foreground content inside \`safeArea\`, while backgrounds and
full-bleed decorative elements may extend behind overlays.

AI generation and editing prompts should include these constraints verbatim or
as an equivalent structured description. They must not infer the reserved
regions from screenshots or hard-code the default counter location.

## Editing interaction

The presentation settings control in the application header opens a right-side
inspector. The user can turn the indicator on or off, choose whether to show
only the current slide or both current and total, select a visual preset, and
place the indicator at one of eight edge or corner anchors.

The **Customize style** control expands a compact editor directly below the
button. It is prefilled from the currently selected style, including any
previous custom edits. Colors, typography, surface opacity, border, padding,
corner radius and shadow use direct controls rather than sliders. Turning the
indicator off hides all of these settings and the inspector footer actions.

The three built-in presets are:

- **Minimal**: no background, a larger current number and a subdued total.
- **Dark pill**: a compact, high-contrast dark capsule.
- **Paper**: a light surface with a restrained border.

Presets update the existing semantic component's style; they do not introduce
preset-specific rendering behavior. The number format uses two compact
visual-choice buttons rather than a dropdown.

The **Adjust position on slide** action enters an explicit placement mode:
drag the overlay to move it and use its bottom-right handle to resize it. The
mode provides a visual safe-area outline and snapping to canvas edges and
center lines. It temporarily disables inline editing in the slide iframe. The
completion control remains in the inspector footer, not on the slide canvas.
