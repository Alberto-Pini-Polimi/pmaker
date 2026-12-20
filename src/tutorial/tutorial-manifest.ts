import type { DeckManifest } from "../core/model/deck-manifest";

export const TUTORIAL_MANIFEST: DeckManifest = {
  formatVersion: 1,
  id: "pmaker-guided-tour",
  title: "PMaker guided tour",
  slideSize: { width: 1280, height: 720 },
  presenters: [
    { id: "presenter-alex", name: "Alex Rivera", color: "#4774B4", icon: "A" },
    { id: "presenter-sam", name: "Sam Lee", color: "#C47A43", icon: "S" }
  ],
  presentation: {
    overlays: [
      {
        id: "slide-counter",
        type: "slide-counter",
        enabled: true,
        bounds: { x: 0.91, y: 0.92, width: 0.07, height: 0.05 },
        safeMargin: 16,
        format: "current-total",
        style: {
          fontFamily: "system",
          fontSize: 16,
          fontWeight: 600,
          textAlign: "center",
          textColor: "#FFFFFF",
          backgroundColor: "#202020",
          backgroundOpacity: 0.82,
          borderColor: "#FFFFFF",
          borderWidth: 0,
          borderRadius: 12,
          padding: 8,
          shadow: false
        }
      }
    ]
  },
  chapters: [
    {
      id: "chapter-getting-started",
      title: "Getting started",
      slides: [
        { id: "slide-1", file: "slides/01-welcome.html", title: "Welcome to PMaker" },
        { id: "slide-2", file: "slides/02-navigation.html", title: "Navigate" }
      ]
    },
    {
      id: "chapter-build",
      title: "Build your deck",
      presenterId: "presenter-alex",
      slides: [
        { id: "slide-3", file: "slides/03-create.html", title: "Create" },
        { id: "slide-4", file: "slides/04-reorder.html", title: "Organize" },
        { id: "slide-5", file: "slides/05-presenters.html", title: "Presenters", presenterId: "presenter-sam" }
      ]
    },
    {
      id: "chapter-finish",
      title: "Refine and present",
      presenterId: "presenter-sam",
      slides: [
        { id: "slide-6", file: "slides/06-overlays.html", title: "Overlays" },
        { id: "slide-7", file: "slides/07-present.html", title: "Present" }
      ]
    }
  ]
};
