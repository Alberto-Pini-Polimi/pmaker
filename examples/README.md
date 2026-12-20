# PMaker examples

## Luca agency meeting

[luca-agency-meeting.pmaker](luca-agency-meeting.pmaker) is a native PMaker
archive generated from the historical 15-slide New HSK agency meeting
presentation in the MeMo repository.

It preserves the original HTML slides, chapter grouping, shared SlideUI
styles/runtime, team portraits, and the original deck theme metadata. The
archive uses the current .pmaker format (deck.json plus slide/resource files);
theme.json is retained as source metadata because native theme editing is not
implemented yet.

Open it from PMaker with Open. The exact source files are also kept under
[examples/luca-agency-meeting-source](luca-agency-meeting-source/), pinned to
the MeMo commit recorded in the archive's SOURCE.md. The reproducible build
script is [scripts/build_luca_agency_example.py](../scripts/build_luca_agency_example.py).


## PMaker guided tour

The guided tour is part of the PMaker application source under
[src/tutorial](../src/tutorial/). Its ten slides, stylesheet, mini-game assets and UI walkthrough are imported
into the static JavaScript bundle. The workspace demonstration uses the
application's actual `src/styles.css`, keeping the example aligned with the
real editor. The game is a working HTML/CSS/JavaScript interaction. The tour
works on GitHub Pages without requesting or opening a separate `.pmaker`
archive.
