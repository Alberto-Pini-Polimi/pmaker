import { t } from "../../i18n/i18n";
import { setFullCanvas, usesFullCanvas } from "../deck-style/full-canvas";
import { softenBlanketPositionRules } from "../three-step/layout-check";
import { AgentResponseError, extractSingleHtmlDocument } from "./agent-response";

/**
 * Targeted modifications: the AI answers with FIND/REPLACE blocks that change
 * only the passages concerned, so manual retouching elsewhere is kept.
 *
 *   <<<<<<< FIND
 *   exact text of the current slide
 *   =======
 *   replacement
 *   >>>>>>> REPLACE
 */
export interface EditBlock {
  find: string;
  replace: string;
}

const BLOCK_PATTERN = /<{5,}[ \t]*FIND[ \t]*\r?\n([\s\S]*?)\r?\n?={5,}[ \t]*\r?\n([\s\S]*?)\r?\n?>{5,}[ \t]*REPLACE/g;

export function hasEditBlocks(answer: string): boolean {
  return /<{5,}[ \t]*FIND/.test(answer);
}

export function parseEditBlocks(answer: string): EditBlock[] {
  return [...answer.matchAll(BLOCK_PATTERN)].map((match) => ({ find: match[1] ?? "", replace: match[2] ?? "" }));
}

export class EditBlockError extends AgentResponseError {
  constructor(message: string, readonly blockIndex: number) {
    super(message);
    this.name = "EditBlockError";
  }
}

/** Applies every block in order. Each FIND must match exactly one place. */
export function applyEditBlocks(html: string, blocks: EditBlock[]): string {
  if (blocks.length === 0) throw new EditBlockError(t("The answer contains no complete FIND/REPLACE block."), -1);
  let result = html;
  blocks.forEach((block, index) => {
    if (!block.find.trim()) throw new EditBlockError(t("Change {number}: the FIND part is empty.", { number: index + 1 }), index);
    const exact = countOccurrences(result, block.find);
    if (exact === 1) {
      result = result.replace(block.find, () => block.replace);
      return;
    }
    if (exact > 1) throw new EditBlockError(t("Change {number}: the text to find appears several times in the slide.", { number: index + 1 }), index);
    // Tolerate indentation and line-ending differences.
    const loose = new RegExp(
      block.find.trim().split(/\r?\n/).map((line) => escapeRegExp(line.trim())).join("[ \\t]*\\r?\\n[ \\t]*"),
      "g"
    );
    const matches = [...result.matchAll(loose)];
    if (matches.length !== 1) {
      throw new EditBlockError(
        matches.length === 0
          ? t("Change {number}: the text to find is not in the slide.", { number: index + 1 })
          : t("Change {number}: the text to find appears several times in the slide.", { number: index + 1 }),
        index
      );
    }
    const match = matches[0]!;
    result = result.slice(0, match.index) + block.replace.trim() + result.slice((match.index ?? 0) + match[0].length);
  });
  return result;
}

/**
 * Turns an AI answer into the new slide HTML: FIND/REPLACE blocks are applied
 * to the current slide, otherwise the answer must be one complete document.
 */
export function resolveSlideAnswer(answer: string, currentHtml: string, redesigned = false): string {
  if (hasEditBlocks(answer)) {
    const html = applyEditBlocks(currentHtml, parseEditBlocks(answer));
    return softenBlanketPositionRules(extractSingleHtmlDocument(html));
  }
  return setFullCanvas(softenBlanketPositionRules(extractSingleHtmlDocument(answer)), redesigned || usesFullCanvas(currentHtml));
}

function countOccurrences(text: string, part: string): number {
  let count = 0;
  let index = text.indexOf(part);
  while (index >= 0) {
    count += 1;
    index = text.indexOf(part, index + part.length);
  }
  return count;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
