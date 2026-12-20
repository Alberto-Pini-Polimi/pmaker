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

[pmaker-tutorial.pmaker](pmaker-tutorial.pmaker) is the built-in, editable
getting-started presentation opened by the green button on the welcome screen.
It contains seven animated slides across three chapters and demonstrates
navigation, slide and chapter creation, drag-and-drop ordering, presenter
management and assignment, the native slide-counter overlay, and presentation
mode. The deck includes a small example presenter roster and a working slide
counter so the corresponding editor controls are visible as soon as the guide
opens.
