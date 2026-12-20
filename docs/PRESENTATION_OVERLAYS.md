# Document-level presentation overlay

PMaker currently supports one document-level overlay: the native **slide
counter**. It is stored in `presentation.overlays` in `deck.json`, rendered
above the isolated slide iframe, and saved with the `.pmaker` document.

The counter can show the current slide alone or the current slide and total.
It has a compact style editor, anchor positions, direct move/resize controls,
and a configurable safe margin. Its normalized rectangle is shared by the
preview, presentation mode and layout-constraint contract.

## Layout constraints

The core `getPresentationLayoutConstraints(manifest)` use case reports the
counter's visible bounds and expanded `safeArea` in slide-pixel coordinates.
PMaker sends this payload to the slide iframe through the
`pmaker:presentation-layout-constraints` message. AI slide-generation features
should consume the same geometry rather than guessing where the counter is.

## Compatibility

The manifest remains format version 1. Files created by earlier PMaker builds
may contain experimental HTML `header`, `footer` or `custom` overlay entries.
Those entries are ignored and removed from the in-memory manifest when a file
is opened or saved. The native slide counter, including its stored position,
size and appearance, is preserved. No HTML iframe overlays are rendered.
