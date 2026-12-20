# The .pmaker document format

## File extension and container

The only native PMaker document format is `.pmaker`. It is a ZIP archive with
`deck.json` at its root. The archive is not wrapped in an extra top-level
folder.

The browser file picker identifies the file as a ZIP container and filters by
the `.pmaker` extension.

## Import limits

To keep browser-side extraction bounded, PMaker rejects archives larger than
256 MiB compressed, archives with more than 5,000 entries, individual entries
larger than 128 MiB, or archives whose combined extracted contents exceed
512 MiB. Entry and total extracted sizes are checked from ZIP metadata before
the corresponding payloads are decompressed.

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
- `title` is a required string and may be empty for an untitled presentation; the editor-only placeholder is never persisted as the document title.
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


## Presentation overlay

The optional `presentation` property stores one document-level UI component:
the native `slide-counter`. It can display the current slide number alone or
the current number and total. Its normalized `bounds` rectangle, safe margin
and style are stored in the manifest.

The slide counter is rendered in a sibling layer above the isolated slide
iframe. It can be moved and resized in the preview. Its visible bounds and
expanded safe area are exposed through
`getPresentationLayoutConstraints(manifest)` to slide-generation features.

Earlier format-version-1 files may contain experimental `header`, `footer`
or `custom` HTML overlay entries. The decoder removes those entries while
preserving the native slide counter and its configuration. This migration does
not change the format version.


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
