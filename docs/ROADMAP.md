# PMaker roadmap

This document tracks product capabilities that are intentionally outside the
current fast-preview / quick-edit milestone. It is a planning document, not a
promise that every item is already implemented.

## Current baseline: v0.1.0

The first usable milestone is focused on opening and saving a native `.pmaker`
document, quickly editing individual HTML slide files, previewing the result,
navigating slides and progressive builds, and making basic deck-structure
changes. It is a practical lightweight editor and viewer, not yet a complete
presentation production/export suite.

## Planned capabilities

### 1. Standalone HTML export

Export a presentation as a single self-contained HTML file that can be opened
without PMaker. The export should package slide markup, CSS, scripts and media
assets and provide a standalone player for navigation and progressive builds.
This is distinct from the native `.pmaker` project export: it is a delivery
artifact for presenting or sharing.

Key design questions:
- Embed local assets as data URLs or inline resources, while managing output
  size and browser limits.
- Preserve supported progressive-build behavior and navigation.
- Decide how external fonts, remote assets and script restrictions are handled.
- Include document-level overlays in the generated player.

### 2. AI Copy Prompt

Provide a dedicated workflow to copy a well-structured prompt/context package
for an external AI assistant. It should include the selected slide or requested
scope, relevant source and asset context, document conventions, and the
presentation contract.

The prompt contract must include document-level overlay metadata and
`getPresentationLayoutConstraints(manifest)` safe areas. It should tell the
model which regions are reserved, distinguish foreground content from
full-bleed backgrounds, and prevent it from recreating document-owned UI inside
slide HTML.

### 3. Global themes

Add a document-level theme system that applies consistently across slides,
rather than requiring every slide to duplicate colors, typography and design
tokens. Define how global tokens interact with slide-local styles and how
authors can intentionally override them. The current theme pointer in the
manifest is only a placeholder for this full workflow.

### 4. Global animations and transitions

Define reusable animation primitives and slide transitions at document level.
The system should make timing, easing, reduced-motion behavior and progressive
build semantics consistent across slides, while still allowing local custom
animations where necessary.

### 5. Native PowerPoint-compatible export

Evaluate an export path to a conventional presentation format such as PPTX.
This will require a capability map for HTML/CSS features and a rendering or
conversion strategy; it should not be conflated with standalone HTML export.

### 6. Presenter tools

Add a presenter-mode laser pointer that renders a transient pointer on the
presented slide while keeping the presenter's normal cursor usable in the
editor interface.

### 7. Direct manipulation of slide content

Extend direct manipulation beyond document-level overlays so users can move,
resize and align actual slide objects from the preview. This is separate from
the existing one-click inline text editing and must define how DOM elements map
to safe editable objects without unexpectedly breaking authored HTML/CSS.

## Dependencies and implementation notes

- The standalone HTML player should reuse the same navigation and overlay
  runtime as PMaker presentation mode where possible.
- AI Copy Prompt depends on a stable document/slide context model and the
  document-level safe-area contract.
- Global themes and global animations should be designed as document-level
  systems before adding one-off per-slide controls.
- Direct manipulation of slide content should remain distinct from overlay
  placement, since document-owned UI and author-authored slide DOM have
  different ownership and editing semantics.
