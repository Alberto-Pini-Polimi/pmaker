# The .pmaker document format

## File extension and container

The only native PMaker document format is `.pmaker`. It is a ZIP archive with
`deck.json` at its root. The archive is not wrapped in an extra top-level
folder.

The browser file picker identifies the file as a ZIP container and filters by
the `.pmaker` extension.

## Internal structure

```text
MyPresentation.pmaker
└── ZIP contents
    ├── deck.json
    ├── slides/
    │   ├── slide-<stable-id>.html
    │   └── ...
    ├── assets/
    │   ├── diagram.svg
    │   └── logo.png
    ├── shared/
    │   ├── styles.css
    │   └── scripts.js
    └── theme.json
```

The archive is the project document. Its HTML, CSS, JS, images, fonts, video,
audio and other resources stay as ordinary files.

## Manifest example

```json
{
  "formatVersion": 1,
  "id": "deck-example",
  "title": "My presentation",
  "slideSize": { "width": 1280, "height": 720 },
  "presenters": [
    {
      "id": "presenter-alex",
      "name": "Alex",
      "color": "#635bdb",
      "icon": "🎤"
    },
    {
      "id": "presenter-sam",
      "name": "Sam",
      "color": "#159b78"
    }
  ],
  "chapters": [
    {
      "id": "chapter-introduction",
      "title": "Introduction",
      "presenterId": "presenter-alex",
      "slides": [
        {
          "id": "slide-context",
          "file": "slides/slide-context.html",
          "title": "Context"
        },
        {
          "id": "slide-problem",
          "file": "slides/slide-problem.html",
          "title": "The problem",
          "presenterId": "presenter-sam"
        },
        {
          "id": "slide-summary",
          "file": "slides/slide-summary.html",
          "title": "Summary",
          "presenterId": null
        }
      ]
    }
  ],
  "theme": "theme.json"
}
```

## Chapter and slide ordering

- The order of entries in `chapters` defines chapter order.
- The order of entries in `chapter.slides` defines slide order inside a chapter.
- Dragging a chapter or slide in the deck explorer updates these arrays.
- Moving a slide between chapters preserves its stable ID and HTML path.
- Renaming a slide changes `title`; it does not rename its internal HTML file.

## Presenters

`presenters` is an optional roster of unique presenter IDs, names, six-digit hex
colors and optional short icons.

- `chapter.presenterId` sets the chapter's default presenter.
- An omitted `slide.presenterId` inherits the chapter default.
- A string `slide.presenterId` overrides the chapter default.
- `slide.presenterId: null` explicitly marks the slide as having no presenter.
- Applying a presenter to a chapter changes its default and clears slide-level
  overrides in that chapter.
- Presenter IDs referenced by chapters or slides must exist in the roster.

The `presenters` property is optional when reading early version-1 documents;
missing rosters are treated as empty. This keeps existing documents compatible.

## Versioning and validation

- `formatVersion` is mandatory and currently equals `1`.
- Unknown versions are rejected instead of being guessed or silently rewritten.
- Deck, chapter, slide and presenter IDs must be unique within their scopes.
- Slide file paths must be relative and cannot contain parent-directory segments.
- A slide file cannot be referenced by multiple slides.
- Slide dimensions must be positive finite numbers.
- The archive must contain every referenced slide file and optional theme file.

Future incompatible format changes must introduce a new version and an explicit
migration path.

## Saving

The complete archive is decoded into memory while the document is being edited.
Save overwrites the currently opened `.pmaker` file. Export copy writes the
current document to another `.pmaker` file without changing the open document.
There is no folder-based project mode or autosave.


## Presentation overlays

The optional `presentation` property stores document-level UI overlays. These
are rendered by the PMaker presentation runtime above the isolated slide iframe;
they are not copied into individual slide HTML files.

The `presentation.overlays` array supports three semantic components:

- `slide-counter`: current slide number, optionally with the total.
- `header`: shared text with an optional logo, fixed to the top edge.
- `footer`: shared text with an optional logo, fixed to the bottom edge.

Each overlay stores `enabled`, normalized `bounds`, `safeMargin` and a
constrained `style`. Header and footer additionally store `text`, optional
`logo` (a relative path to an image inside the archive), `logoSize`,
`justify` (horizontal content alignment from 0 to 100) and `logoOnRight`.
Their width and height can be edited in slide pixels; their top/bottom position
is fixed by the renderer. The previous `layout` field is accepted as a legacy
value when reading existing documents.

The inspector's three accordion sections start collapsed. The eight position
anchors and direct preview move/resize remain specific to the slide counter.
Header and footer have three palette-aware style presets and manual overrides.
Uploaded logos are stored under `assets/overlays/`, so they are included in
every saved or exported `.pmaker` file.


A missing `presentation` property in an early version-1 document is interpreted
using PMaker's default presentation settings. New documents persist those
defaults. Opening an existing document does not mark it dirty just because the
default settings are being supplied at runtime; they are written when the user
saves explicit presentation settings.

The runtime exposes the current layout constraints to the slide iframe through
a `pmaker:presentation-layout-constraints` message. The payload includes slide
dimensions and, for each enabled overlay, its visible bounds and expanded
`safeArea`. AI slide-generation features should consume the same
`getPresentationLayoutConstraints(manifest)` core use case instead of
re-deriving or guessing the reserved regions.
