# Deck and .pmaker format

## Working directory

A version-1 deck has this shape:

```text
my-deck/
├── deck.json
├── slides/
│   ├── introduction.html
│   └── conclusion.html
├── assets/
│   └── diagram.svg
└── theme.json
```

The manifest is the index of the deck. Slide IDs are stable identities; file
paths are locations and can change without changing those IDs.

Example:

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

The `theme` property is optional. Asset paths inside slide HTML remain relative
to the slide file, just as they are in a normal HTML project.

## Portable archive

A `.pmaker` file is a ZIP archive with the same directory structure. It must
contain `deck.json` at the archive root; it must not wrap the deck in an extra
top-level directory.

For example:

```text
my-deck.pmaker
└── ZIP contents
    ├── deck.json
    ├── slides/
    │   ├── introduction.html
    │   └── conclusion.html
    ├── assets/
    │   └── diagram.svg
    └── theme.json
```

The archive is a container, not a second slide language. HTML, CSS, JS, images,
fonts, and other assets are kept as files. The archive codec currently validates
that the manifest and referenced slide/theme files exist. The full import/export
workflow and migration tooling will be added in later steps.

## Versioning and validation

- `formatVersion` is mandatory and currently equals `1`.
- Unknown versions are rejected instead of being guessed or silently rewritten.
- Deck, chapter, and slide IDs must be unique within their respective scopes.
- Slide file paths must be relative and cannot contain parent-directory segments.
- A slide file cannot be referenced by multiple slides.
- Slide dimensions must be positive finite numbers.

Future incompatible format changes must introduce a new version and an explicit
migration path. The file extension alone does not determine compatibility.
