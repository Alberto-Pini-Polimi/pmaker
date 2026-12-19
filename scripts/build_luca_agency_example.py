#!/usr/bin/env python3
"""Build a native .pmaker example from MeMo's historical Luca agency deck."""

from __future__ import annotations

import html
import json
import posixpath
import re
import urllib.parse
import zipfile
from pathlib import Path

SOURCE_REPOSITORY = "Alberto-Pini-Polimi/MeMo"
SOURCE_COMMIT = "ff2f1d970452fafde9a40dd34e12be689c4d5f58"
SOURCE_BASE = Path("examples/luca-agency-meeting-source")
OUTPUT = Path("examples/luca-agency-meeting.pmaker")

SECTIONS = [
    (
        "01-introduction",
        "Introduction",
        [
            "01-preparing-cinese-con-luca-for-the-new-hsk.html",
            "02-engineers-who-learn-chinese-every-day.html",
        ],
    ),
    (
        "02-our-data-foundation",
        "Our data foundation",
        [
            "01-three-linked-databases-built-for-hsk-30.html",
            "02-the-new-hsk-reshuffles-the-vocabulary.html",
            "03-every-course-module-becomes-a-ready-card-deck.html",
        ],
    ),
    (
        "03-the-method",
        "The method",
        ["01-spaced-repetition-beats-forgetting.html"],
    ),
    (
        "04-two-options-for-your-course",
        "Two options for your course",
        [
            "01-two-options-from-simplest-to-most-complete.html",
            "02-option-1-one-anki-deck-per-module.html",
            "03-option-2-spaced-repetition-inside-the-course.html",
            "04-option-2-comes-with-ready-made-bonus-resources.html",
            "05-see-who-actually-remembers.html",
        ],
    ),
    (
        "05-vision-and-next-steps",
        "Vision and next steps",
        [
            "01-a-learning-philosophy-that-goes-beyond-chinese.html",
            "02-lets-discuss-your-answers-shape-the-first-delive.html",
            "03-from-kickoff-to-launch-in-four-steps.html",
            "04-thank-you.html",
        ],
    ),
]

PORTRAITS = [
    "01-introduction/portraits/alberto.jpg",
    "01-introduction/portraits/mattia.jpg",
    "01-introduction/portraits/nathan.jpg",
]
LOCAL_REF_RE = re.compile(r"""(?:src|href)\s*=\s*["']([^"']+)["']""", re.I)


def read_source(relative_path: str) -> bytes:
    """Read an imported source asset from the checked-in, pinned fixture."""
    source_path = SOURCE_BASE / relative_path
    if not source_path.is_file():
        raise FileNotFoundError(f"Missing imported source asset: {source_path}")
    return source_path.read_bytes()


def slide_title(source: bytes, fallback: str) -> str:
    decoded = source.decode("utf-8")
    match = re.search(r"<title[^>]*>(.*?)</title>", decoded, re.I | re.S)
    if not match:
        return fallback
    return html.unescape(re.sub(r"\s+", " ", match.group(1))).strip()


def resolve_local_reference(slide_path: str, reference: str) -> str | None:
    value = urllib.parse.unquote(reference.strip())
    if (
        not value
        or value.startswith(("#", "//"))
        or re.match(r"^(?:[a-z][a-z0-9+.-]*:)", value, re.I)
    ):
        return None
    value = value.split("#", 1)[0].split("?", 1)[0]
    return posixpath.normpath(posixpath.join(posixpath.dirname(slide_path), value))


def validate_local_references(files: dict[str, bytes]) -> None:
    for path, data in files.items():
        if not path.endswith(".html"):
            continue
        decoded = data.decode("utf-8")
        for reference in LOCAL_REF_RE.findall(decoded):
            resolved = resolve_local_reference(path, reference)
            if resolved is not None and resolved not in files:
                raise RuntimeError(
                    f"Missing local resource referenced by {path}: "
                    f"{reference} -> {resolved}"
                )


def build_manifest(slides_by_section: list[dict]) -> dict:
    return {
        "formatVersion": 1,
        "id": "luca-agency-meeting",
        "title": "Preparing for the New HSK — Agency Meeting",
        "slideSize": {"width": 1280, "height": 720},
        "presenters": [
            {"id": "presenter-alberto", "name": "Alberto", "color": "#3478C8", "icon": "A"},
            {"id": "presenter-mattia", "name": "Mattia", "color": "#178B78", "icon": "M"},
            {"id": "presenter-nathan", "name": "Nathan", "color": "#C87943", "icon": "N"},
        ],
        "theme": "theme.json",
        "chapters": [
            {
                "id": section["id"],
                "title": section["title"],
                "slides": section["slides"],
            }
            for section in slides_by_section
        ],
        # Preserve the indicator configuration used by the checked-in sample.
        "presentation": {
            "overlays": [
                {
                    "id": "slide-counter",
                    "type": "slide-counter",
                    "enabled": True,
                    "bounds": {
                        "x": 0.895,
                        "y": 0.04,
                        "width": 0.07,
                        "height": 0.05,
                    },
                    "safeMargin": 20,
                    "format": "current-total",
                    "style": {
                        "fontFamily": "system",
                        "fontSize": 26,
                        "fontWeight": 700,
                        "textAlign": "center",
                        "textColor": "#303640",
                        "backgroundColor": "#FFFFFF",
                        "backgroundOpacity": 0,
                        "borderColor": "#FFFFFF",
                        "borderWidth": 0,
                        "borderRadius": 0,
                        "padding": 0,
                        "shadow": False,
                    },
                }
            ]
        },
    }


def main() -> None:
    files: dict[str, bytes] = {}
    slides_by_section: list[dict] = []
    slide_number = 0

    # These shared runtime files have identical content across the source folders.
    shared_css = read_source("01-introduction/slideui.css")
    shared_js = read_source("01-introduction/slideui.js")

    for section_id, section_title, slide_names in SECTIONS:
        section_dir = "slides/" + section_id
        files[section_dir + "/slideui.css"] = shared_css
        files[section_dir + "/slideui.js"] = shared_js
        section_slides = []

        for filename in slide_names:
            slide_number += 1
            source_relative = section_id + "/" + filename
            source_bytes = read_source(source_relative)
            archive_path = section_dir + "/" + filename
            files[archive_path] = source_bytes
            section_slides.append(
                {
                    "id": f"slide-{slide_number:02d}",
                    "file": archive_path,
                    "title": slide_title(source_bytes, filename.removesuffix(".html")),
                }
            )

        slides_by_section.append(
            {
                "id": "chapter-" + section_id,
                "title": section_title,
                "slides": section_slides,
            }
        )

    # Keep portrait paths relative to the second introduction slide.
    for source_relative in PORTRAITS:
        files["slides/" + source_relative] = read_source(source_relative)

    files["theme.json"] = read_source("deck-theme.json")
    files["SOURCE.md"] = (
        "# Source\n\n"
        "Imported from the historical Luca agency meeting presentation in "
        + SOURCE_REPOSITORY
        + ".\n\nSource commit: "
        + SOURCE_COMMIT
        + "\n\nThe original HTML slides, shared SlideUI CSS/JavaScript, team "
        "portraits, and deck theme metadata are preserved. The current PMaker "
        "editor stores and previews the HTML slides; it does not yet interpret "
        "the legacy SlideUI deck-level navigation protocol or apply theme.json "
        "as a native PMaker theme editor.\n"
    ).encode("utf-8")

    # Protect the cover illustration from accidental loss in the generated archive.
    cover_path = "slides/01-introduction/01-preparing-cinese-con-luca-for-the-new-hsk.html"
    cover_html = files[cover_path].decode("utf-8")
    cover_scene = re.search(
        r'<div class="cover-scene"[^>]*>(.*?)</div>',
        cover_html,
        re.I | re.S,
    )
    if not cover_scene or "<svg" not in cover_scene.group(1):
        raise RuntimeError("The first-slide cover illustration is missing.")

    validate_local_references(files)
    manifest = build_manifest(slides_by_section)
    files["deck.json"] = (
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n"
    ).encode("utf-8")

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(
        OUTPUT, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6
    ) as archive:
        for path, data in sorted(files.items()):
            archive.writestr(path, data)

    with zipfile.ZipFile(OUTPUT, "r") as archive:
        bad_member = archive.testzip()
        if bad_member:
            raise RuntimeError(f"Corrupt archive member: {bad_member}")
        packaged_manifest = json.loads(archive.read("deck.json"))
        packaged_names = set(archive.namelist())
        packaged_slides = [
            slide
            for chapter in packaged_manifest["chapters"]
            for slide in chapter["slides"]
        ]
        if len(packaged_slides) != 15:
            raise RuntimeError("The sample should contain exactly 15 slides.")
        for slide in packaged_slides:
            if slide["file"] not in packaged_names:
                raise RuntimeError(f"Missing slide after packaging: {slide['file']}")
        if packaged_manifest["theme"] not in packaged_names:
            raise RuntimeError("The packaged theme file is missing.")

    print(
        f"Created {OUTPUT} ({OUTPUT.stat().st_size:,} bytes) with "
        f"{slide_number} slides and {len(files)} archive entries."
    )


if __name__ == "__main__":
    main()
