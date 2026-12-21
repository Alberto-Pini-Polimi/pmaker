// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { readDeckContent } from "../src/core/model/deck-content";
import { createEmptyPmakerDocument } from "../src/core/use-cases/create-empty-pmaker-document";
import { applyEditBlocks, parseEditBlocks, resolveSlideAnswer } from "../src/features/ai-prompt/edit-blocks";
import { buildContentPrompt, buildOutlinePrompt, parseContentAnswer } from "../src/features/three-step/creation-prompts";
import {
  applySlideDesign,
  backupSlides,
  createSlidesFromOutline,
  listCreationSlides,
  readSlideHtml,
  setSlideContent
} from "../src/features/three-step/creation-workflow";
import { isDraftSlideHtml } from "../src/features/three-step/draft-slide";
import { formatOutlineText, parseOutlineAnswer, parseOutlineText } from "../src/features/three-step/outline";
import { findStaticSlideIssues } from "../src/features/three-step/slide-check";
import { FflateArchiveCodec } from "../src/adapters/archive/fflate-archive-codec";

const page = `<!doctype html>
<html><head><style>
h1 { color: red; }
</style></head><body>
  <h1>Old title</h1>
  <p>Keep me (manual retouch)</p>
</body></html>`;

describe("outline", () => {
  it("reads the text format and the AI's JSON", () => {
    const text = "# Intro\n- Welcome :: say hello\n- Problem\n\n# End\n1. Next steps :: what to do";
    const outline = parseOutlineText(text);
    expect(outline).toEqual([
      { title: "Intro", slides: [{ title: "Welcome", brief: "say hello" }, { title: "Problem", brief: "" }] },
      { title: "End", slides: [{ title: "Next steps", brief: "what to do" }] }
    ]);
    expect(parseOutlineText(formatOutlineText(outline))).toEqual(outline);
    const json = 'Here:\n```json\n{"chapters":[{"title":"A","slides":[{"title":"S1","brief":"b"}]}]}\n```';
    expect(parseOutlineAnswer(json)).toEqual([{ title: "A", slides: [{ title: "S1", brief: "b" }] }]);
    expect(parseOutlineText("- Lonely slide", "Chapter 1")[0]!.title).toBe("Chapter 1");
  });

  it("writes prompts that carry the language and the source", () => {
    const prompt = buildOutlinePrompt({ sourceText: "Atlas reduces waste by 42 %.", deckTitle: "Atlas", language: "fr", slideCount: 5 });
    expect(prompt).toContain("in French");
    expect(prompt).toContain("exactly 5 slides");
    expect(prompt).toContain("42 %");
    expect(() => buildOutlinePrompt({ sourceText: " ", deckTitle: "", language: "fr", slideCount: 0 })).toThrow();
  });
});

describe("FIND/REPLACE edits", () => {
  it("changes only the targeted passages", () => {
    const answer = "<<<<<<< FIND\n  <h1>Old title</h1>\n=======\n  <h1>New title</h1>\n>>>>>>> REPLACE";
    const result = resolveSlideAnswer(answer, page);
    expect(result).toContain("<h1>New title</h1>");
    expect(result).toContain("Keep me (manual retouch)");
  });

  it("tolerates indentation differences and rejects missing or ambiguous text", () => {
    const loose = parseEditBlocks("<<<<<<< FIND\nh1 { color: red; }\n</style>\n=======\nh1 { color: blue; }\n</style>\n>>>>>>> REPLACE");
    expect(applyEditBlocks(page, loose)).toContain("color: blue");
    expect(() => applyEditBlocks(page, [{ find: "<h2>nope</h2>", replace: "" }])).toThrow(/not in the slide/);
    expect(() => applyEditBlocks("<p>a</p><p>a</p>", [{ find: "<p>a</p>", replace: "" }])).toThrow(/several times/);
  });

  it("still accepts a complete document", () => {
    expect(resolveSlideAnswer("```html\n" + page + "\n```", "<p>old</p>")).toContain("Old title");
  });
});

describe("3-step creation in the document", () => {
  it("creates draft slides, stores content and records the design", () => {
    const document = createEmptyPmakerDocument("Atlas");
    const ids = createSlidesFromOutline(document, parseOutlineText("# Intro\n- Welcome :: hello\n- Problem :: why"), {
      replace: true, language: "fr", sourceText: "Source"
    });
    expect(ids).toHaveLength(2);
    expect(document.manifest.chapters).toHaveLength(1);
    expect(isDraftSlideHtml(readSlideHtml(document, ids[0]!)!)).toBe(true);

    const prompt = buildContentPrompt({
      sourceText: "Source", deckTitle: "Atlas", language: "fr", outline: parseOutlineText("# Intro\n- Welcome"),
      slides: [{ id: ids[0]!, chapter: "Intro", title: "Welcome", brief: "hello" }]
    });
    expect(prompt).toContain(ids[0]!);
    const answer = `{"slides":[{"id":"${ids[0]}","title":"Welcome","points":["One","Two"],"data":["42 %"],"notes":"Say hi"}]}`;
    const fields = parseContentAnswer(answer, ids).get(ids[0]!)!;
    setSlideContent(document, ids[0]!, fields, "fr");
    expect(readSlideHtml(document, ids[0]!)).toContain("<li>Two</li>");
    expect(listCreationSlides(document)[0]!.content.stage).toBe("content");

    applySlideDesign(document, ids[0]!, page);
    let slide = listCreationSlides(document)[0]!;
    expect(slide.content.stage).toBe("design");
    expect(slide.outdated).toBe(false);

    // A content change keeps the designed HTML and marks it "to update".
    setSlideContent(document, ids[0]!, { ...fields, title: "Hello" }, "fr");
    slide = listCreationSlides(document)[0]!;
    expect(slide.outdated).toBe(true);
    expect(readSlideHtml(document, ids[0]!)).toBe(page);
    expect(slide.slide.title).toBe("Hello");

    const folder = backupSlides(document, ids, new Date(2026, 11, 21, 17, 5, 9))!;
    expect(folder).toBe("backups/2026-12-21_170509");
    expect(document.files.some((file) => file.path === `${folder}/${slide.slide.file}`)).toBe(true);

    // Content and backups survive a save/open round trip.
    const codec = new FflateArchiveCodec();
    const reopened = codec.decode(codec.encode(document));
    expect(readDeckContent(reopened).slides[ids[0]!]!.notes).toBe("Say hi");
    expect(readDeckContent(reopened).sourceText).toBe("Source");
  });

  it("flags slides that bring their own navigation or internet resources", () => {
    const issues = findStaticSlideIssues('<button>Suivant ›</button><script>setInterval(f, 1000)</script><link href="https://fonts.googleapis.com/css">');
    expect(issues.map((issue) => issue.kind).sort()).toEqual(["navigation", "navigation", "network"]);
    expect(findStaticSlideIssues(page)).toEqual([]);
  });
});
