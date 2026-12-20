#!/usr/bin/env python3
"""Extract the built-in PMaker tour into embeddable source files.

The generated HTML/CSS files are imported as Vite ?raw modules, so the static
application bundle contains the complete tour and never fetches a .pmaker file.
"""
from __future__ import annotations

import json
import re
import shutil
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ARCHIVE = ROOT / "examples" / "pmaker-tutorial.pmaker"
OUTPUT = ROOT / "src" / "tutorial"
MANIFEST_NAME = "deck.json"


def identifier_for(index: int, path: str) -> str:
    stem = Path(path).stem
    slug = re.sub(r"[^a-zA-Z0-9]+", "_", stem).strip("_").lower()
    return f"tutorialFile{index:02d}_{slug}"


def main() -> None:
    if not ARCHIVE.is_file():
        raise SystemExit(f"Tutorial archive not found: {ARCHIVE}")

    with zipfile.ZipFile(ARCHIVE) as archive:
        names = archive.namelist()
        if MANIFEST_NAME not in names:
            raise SystemExit(f"Missing {MANIFEST_NAME} in tutorial archive")

        manifest = json.loads(archive.read(MANIFEST_NAME))
        if not isinstance(manifest, dict) or not isinstance(manifest.get("chapters"), list):
            raise SystemExit("Tutorial manifest has an invalid shape")

        files: dict[str, str] = {}
        for name in names:
            if name.endswith("/") or name == MANIFEST_NAME:
                continue
            path = Path(name)
            if path.is_absolute() or ".." in path.parts or "\\" in name:
                raise SystemExit(f"Unsafe archive path: {name}")
            try:
                raw = archive.read(name)
                files[name] = raw.decode("utf-8")
                print(f"Read {name}: {len(raw)} bytes")
            except Exception as error:
                print(f"UNREADABLE {name}: {type(error).__name__}: {error}")


    print("TUTORIAL_MANIFEST_JSON=" + json.dumps(manifest, ensure_ascii=False))
    for source_path, source_content in files.items():
        print(f"BEGIN_SOURCE:{source_path}")
        print(source_content)
        print(f"END_SOURCE:{source_path}")

    slide_paths: list[str] = []
    for chapter in manifest["chapters"]:
        for slide in chapter.get("slides", []):
            path = slide.get("file")
            if not isinstance(path, str) or path not in files:
                raise SystemExit(f"Tutorial slide is missing from archive: {path}")
            slide_paths.append(path)

    if len(slide_paths) < 2:
        raise SystemExit("The built-in tutorial must contain multiple slides")

    ordered_paths = []
    if "tutorial.css" in files:
        ordered_paths.append("tutorial.css")
    ordered_paths.extend(slide_paths)
    ordered_paths.extend(path for path in files if path not in ordered_paths)

    if OUTPUT.exists():
        shutil.rmtree(OUTPUT)
    (OUTPUT / "slides").mkdir(parents=True, exist_ok=True)

    for path, content in files.items():
        destination = OUTPUT / path
        destination.parent.mkdir(parents=True, exist_ok=True)
        destination.write_text(content, encoding="utf-8")

    manifest_source = (
        'import type { DeckManifest } from "../core/model/deck-manifest";\n\n'
        + "export const TUTORIAL_MANIFEST: DeckManifest = "
        + json.dumps(manifest, ensure_ascii=False, indent=2)
        + ";\n"
    )
    (OUTPUT / "tutorial-manifest.ts").write_text(manifest_source, encoding="utf-8")

    imports = [
        'import type { PmakerDocument } from "../core/model/pmaker-document";',
        'import { TUTORIAL_MANIFEST } from "./tutorial-manifest";',
    ]
    entries = []
    for index, path in enumerate(ordered_paths, start=1):
        variable = identifier_for(index, path)
        import_path = "./" + path
        imports.append(f'import {variable} from "{import_path}?raw";')
        entries.append(
            f'  {{ path: {json.dumps(path)}, content: {variable} }}'
        )

    module_source = (
        "\n".join(imports)
        + "\n\nconst tutorialFiles = [\n"
        + ",\n".join(entries)
        + "\n] as const;\n\n"
        + "export function createTutorialDocument(): PmakerDocument {\n"
        + "  return {\n"
        + "    manifest: structuredClone(TUTORIAL_MANIFEST),\n"
        + "    files: tutorialFiles.map(({ path, content }) => ({\n"
        + "      path,\n"
        + "      data: new TextEncoder().encode(content)\n"
        + "    }))\n"
        + "  };\n"
        + "}\n"
    )
    (OUTPUT / "tutorial-document.ts").write_text(module_source, encoding="utf-8")
    print(f"Extracted {len(slide_paths)} tutorial slides and {len(files) - len(slide_paths)} shared assets into {OUTPUT}")


if __name__ == "__main__":
    main()
