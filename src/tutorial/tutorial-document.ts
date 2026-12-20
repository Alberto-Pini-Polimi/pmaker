import type { PmakerDocument } from "../core/model/pmaker-document";
import { TUTORIAL_MANIFEST } from "./tutorial-manifest";
import tutorialStyles from "./tutorial.css?raw";
import welcomeSlide from "./slides/01-welcome.html?raw";
import navigationSlide from "./slides/02-navigation.html?raw";
import createSlide from "./slides/03-create.html?raw";
import reorderSlide from "./slides/04-reorder.html?raw";
import presentersSlide from "./slides/05-presenters.html?raw";
import overlaysSlide from "./slides/06-overlays.html?raw";
import presentSlide from "./slides/07-present.html?raw";

const tutorialFiles = [
  { path: "tutorial.css", content: tutorialStyles },
  { path: "slides/01-welcome.html", content: welcomeSlide },
  { path: "slides/02-navigation.html", content: navigationSlide },
  { path: "slides/03-create.html", content: createSlide },
  { path: "slides/04-reorder.html", content: reorderSlide },
  { path: "slides/05-presenters.html", content: presentersSlide },
  { path: "slides/06-overlays.html", content: overlaysSlide },
  { path: "slides/07-present.html", content: presentSlide }
] as const;

/** Build a fresh in-memory tutorial document from HTML/CSS bundled by Vite. */
export function createTutorialDocument(): PmakerDocument {
  return {
    manifest: structuredClone(TUTORIAL_MANIFEST),
    files: tutorialFiles.map(({ path, content }) => ({
      path,
      data: new TextEncoder().encode(content)
    }))
  };
}
