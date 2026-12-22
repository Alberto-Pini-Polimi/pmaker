/**
 * Extra section for prompts copied to an external AI (free plans often answer
 * at once, without a thinking phase). It asks for written working notes and a
 * self-review before the final answer. PMaker ignores the notes: it reads only
 * the final code block, JSON object or FIND/REPLACE blocks.
 */
export type ThinkingTask = "plan" | "content" | "slide" | "edits" | "style";

const REVIEW: Record<ThinkingTask, { explore: string; check: string; final: string }> = {
  plan: {
    explore: "Identify the audience, the one message to remember and the logical thread of the source. Compare two different ways to organise the deck and keep the clearer one.",
    check: "every important idea of the source has its place; one idea per slide; no two slides say the same thing; the order tells a story; nothing is invented; the number of slides is respected.",
    final: "the JSON object in one ```json block"
  },
  content: {
    explore: "For each slide, decide the single takeaway and find in the source the most concrete facts that support it.",
    check: "each point is specific rather than generic; every figure, name and date matches the source exactly; no repetition between slides; length limits are respected; the notes add something the slide does not show; every id is present.",
    final: "the JSON object in one ```json block"
  },
  slide: {
    explore: "State in one sentence what the audience must remember. Compare three clearly different compositions (one line each) and choose the one that makes it visible fastest. Say what the illustration shows and why it helps. Then draw the LAYOUT MAP of the chosen one: one line per block, floating card and caption, with name, x, y, width and height in pixels on the real canvas. Compute each text height: characters per line = width ÷ (0.52 × font size), lines = length ÷ characters per line rounded up, height = lines × font size × line height, plus the padding. The heights and gaps of a column must add up to the available height.",
    check: "all text is present and exact; going through the LAYOUT MAP pair by pair, no two blocks intersect, none leaves the canvas or enters a reserved area, and the blocks together occupy the whole usable area without a large hole on one side; the CSS really produces that map (look for a later rule of equal specificity that would override a position); the text of each card fits inside its height with at least 20 px of free space above and below; no text is under 14 px and the points are 18 px or more; alignments and gaps are regular; the deck style is respected; the animation helps understanding; replaceable images carry data-pm-image; the HTML is valid and complete.",
    final: "the complete HTML document in one ```html block"
  },
  edits: {
    explore: "Restate precisely what must change and what must stay. Locate every passage concerned, in the HTML and in the CSS, and foresee the side effects on the layout.",
    check: "each FIND is copied exactly and appears only once in the slide; the whole request is covered and nothing else changes; the changed elements and their neighbours still fit the canvas, with no overlap and no hole (compute their x, y, width and height before and after); the HTML stays valid.",
    final: "the FIND/REPLACE blocks, without a code fence"
  },
  style: {
    explore: "Describe the mood in three words, then compare three palettes that fit it (one line each) and keep the most distinctive one that stays readable.",
    check: "the contrast ratios are respected (estimate each one); the two accents are easy to tell apart; the graphic style and the palette suit each other.",
    final: "the JSON object in one ```json block"
  }
};

export function withDeepThinking(prompt: string, task: ThinkingTask): string {
  const { explore, check, final } = REVIEW[task];
  return [
    prompt,
    "",
    "HOW TO ANSWER — TAKE YOUR TIME",
    "Quality matters far more than speed or brevity. Your answer has two parts, in this order.",
    "",
    "PART 1 — WORKING NOTES (plain text, at most 40 lines, no code, no code fence, no curly or angle brackets)",
    `a. Explore. ${explore}`,
    `b. Criticise your plan as a demanding reviewer, before writing the answer. Check that ${check}`,
    "c. Write each weakness you found and its correction. If you found none, look again: a first plan always has at least two.",
    "",
    `PART 2 — FINAL ANSWER: ${final}`,
    "It applies the corrected plan exactly. Reread it once against the notes before finishing, and write nothing after it."
  ].join("\n");
}
