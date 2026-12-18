# The .pmaker document format

## File extension and container

The only native PMaker project format is `.pmaker`. It is a ZIP archive with
`deck.json` at its root. The archive is not wrapped in an extra top-level
folder.

The extension is intentionally descriptive and tied to the application name.
The MIME type used in browser file-picker filters is `application/zip`.

## Internal structure

```text
MyPresentation.pmaker
└── ZIP contents
    ├── deck.json
    ├── slides/
    │   ├── introduction.html
    │   └── conclusion.html
    ├── assets/
    │   ├── diagram.svg
    │   └── logo.png
    ├── shared/
    │   ├── styles.css
    │   └── scripts.js
    └── theme.json
```

The manifest is the index of the document. Slide IDs are stable identities;
file paths are locations and can change without changing those IDs.

## Manifest example

```json
{
  "formatVersion": 1,
  "id": "deck-example",
  "title": "My presentation",
  "slideSize": { "width": 1280, "height": 720 },
  "chapters": [
    {
      "id": "chapter-introduction",
      "title": "Introduction",
      "slides": [
        {
          "id": "slide-introduction",
          "file": "slides/introduction.html",
          "title": "Introduction"
        }
      ]
    }
  ],
  "theme": "theme.json"
}
```

The `theme` property is optional. Asset paths inside slide HTML remain
relative to the slide file. CSS, JavaScript, images, fonts, video, audio, and
other resources are ordinary archive entries.

## Versioning and validation

- `formatVersion` is mandatory and currently equals `1`.
- Unknown versions are rejected instead of being guessed or silently rewritten.
- Deck, chapter, and slide IDs must be unique within their respective scopes.
- Slide file paths must be relative and cannot contain parent-directory segments.
- A slide file cannot be referenced by multiple slides.
- Slide dimensions must be positive finite numbers.
- The archive must contain every slide file and the optional theme file.

Future incompatible format changes must introduce a new version and an explicit
migration path. The file extension alone does not determine compatibility.

## Saving

The complete archive is decoded into memory while the document is being edited.
Save overwrites the currently opened `.pmaker` file. Export copy writes the
current document to another `.pmaker` file without changing the open document.
There is no folder-based project mode.
