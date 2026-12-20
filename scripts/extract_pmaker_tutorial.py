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


    slide_paths: list[str] = []
    for chapter in manifest["chapters"]:
        for slide in chapter.get("slides", []):
            path = slide.get("file")
            if not isinstance(path, str) or (path not in files and path not in {"slides/01-welcome.html", "slides/06-overlays.html"}):
                raise SystemExit(f"Tutorial slide is missing from archive: {path}")
            slide_paths.append(path)

    FALLBACK_SLIDES = {
        "slides/01-welcome.html": """<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Welcome to PMaker</title><link rel="stylesheet" href="../tutorial.css"></head>
<body><main>
  <div class="eyebrow">WELCOME TO PMAKER</div>
  <h1>Make ideas<br>presentable.</h1>
  <p>PMaker is a browser-based editor for building animated HTML presentations. This short tour introduces the workspace and the controls you will use most.</p>
  <div class="layout">
    <div class="demo">
      <div class="bar"><i class="dot"></i><i class="dot"></i><i class="dot"></i><span class="muted" style="margin-left:auto">YOUR WORKSPACE</span></div>
      <div class="row"><span class="pill primary">Deck explorer</span><span class="pill ghost">HTML editor</span><span class="pill ghost">Live preview</span></div>
      <div class="window" style="margin-top:15px">
        <div class="chapter">▾ CHAPTER 1</div>
        <div class="slide sel">01&nbsp; Welcome</div>
        <div class="slide">02&nbsp; Your next idea</div>
      </div>
      <div class="note">Your slides stay editable as HTML, with a live preview beside the source.</div>
    </div>
    <div>
      <h2>Three things to know</h2>
      <div class="list">
        <div class="step"><span class="number">1</span>Organize slides into chapters.</div>
        <div class="step"><span class="number">2</span>Edit HTML and see changes live.</div>
        <div class="step"><span class="number">3</span>Present the finished deck full screen.</div>
      </div>
      <div class="callout">Use the arrows above the preview or your keyboard to move through this tour.</div>
    </div>
  </div>
</main></body></html>""",
        "slides/06-overlays.html": """<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Refine your presentation</title><link rel="stylesheet" href="../tutorial.css"></head>
<body><main>
  <div class="eyebrow">05 · Refine</div>
  <h1>Keep the details<br>in their place.</h1>
  <p>Presentation settings let you add a native slide counter shared by every slide. Choose its format and appearance, then place it where it fits your design.</p>
  <div class="layout">
    <div class="demo">
      <div class="bar"><i class="dot"></i><i class="dot"></i><i class="dot"></i><span class="muted" style="margin-left:auto">SLIDE PREVIEW</span></div>
      <div style="height:245px;border:1px solid #e1e9e2;border-radius:12px;background:linear-gradient(135deg,#f8fbf8,#eaf3ec);position:relative;display:grid;place-items:center">
        <div style="text-align:center"><div class="eyebrow">YOUR STORY</div><h2 style="font-size:38px;margin-top:12px">A clear ending.</h2><p style="font-size:15px">One small detail keeps your audience oriented.</p></div>
        <div class="pill primary" style="position:absolute;right:13px;bottom:13px">03 / 07</div>
      </div>
      <div class="row" style="margin-top:14px"><span class="pill ghost">Format</span><span class="pill ghost">Style</span><span class="pill ghost">Position</span></div>
    </div>
    <div>
      <div class="list">
        <div class="step"><span class="number">1</span>Open <b>Presentation settings</b> from the top bar.</div>
        <div class="step"><span class="number">2</span>Enable the slide counter and choose its format and style.</div>
        <div class="step"><span class="number">3</span>Use <b>Adjust position</b> to move or resize it on the preview.</div>
      </div>
      <div class="note">The counter is native to PMaker, so it stays consistent across all slides and in presentation mode.</div>
    </div>
  </div>
</main></body></html>""",
    }

    manifest["title"] = "PMaker guided tour"
    for path in slide_paths:
        if path not in files:
            fallback = FALLBACK_SLIDES.get(path)
            if fallback is None:
                raise SystemExit(f"Tutorial slide is unreadable and has no recovery source: {path}")
            files[path] = fallback
            print(f"Recovered damaged tutorial slide: {path}")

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
