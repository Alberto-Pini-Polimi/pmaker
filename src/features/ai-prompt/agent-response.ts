import { t } from "../../i18n/i18n";

const MAX_AGENT_RESPONSE_CHARS = 1_000_000;

/**
 * Extracts one complete HTML document from a plain response or a single fenced
 * HTML block. Multiple blocks and fragments are rejected rather than guessed.
 */
export function extractSingleHtmlDocument(response: string): string {
  const input = response.replace(/^\uFEFF/, "").trim();
  if (!input) throw new AgentResponseError(t("Paste the HTML response from your agent first."));
  if (input.length > MAX_AGENT_RESPONSE_CHARS) {
    throw new AgentResponseError(t("The response is larger than 1 MB. Ask the agent for a smaller slide."));
  }

  const blocks = [...input.matchAll(/^[ \t]*\x60{3,}[ \t]*(?:html|htm)?[ \t]*\r?\n([\s\S]*?)^[ \t]*\x60{3,}[ \t]*$/gim)];
  if (blocks.length > 1) {
    throw new AgentResponseError(t("The response contains more than one code block. This action accepts exactly one slide."));
  }

  const source = (blocks[0]?.[1] ?? input).trim();
  if (!source) throw new AgentResponseError(t("The HTML code block is empty."));

  const structure = source
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, "");
  const htmlOpen = [...structure.matchAll(/<html\b/gi)];
  const htmlClose = [...structure.matchAll(/<\/html\s*>/gi)];
  if (htmlOpen.length !== 1 || htmlClose.length !== 1) {
    throw new AgentResponseError(t("The response must contain exactly one complete HTML document, not a fragment or multiple slides."));
  }

  const headOpen = structure.search(/<head\b/i);
  const headClose = structure.search(/<\/head\s*>/i);
  const bodyOpen = structure.search(/<body\b/i);
  const bodyClose = structure.search(/<\/body\s*>/i);
  const htmlOpenIndex = htmlOpen[0].index ?? -1;
  const htmlCloseIndex = htmlClose[0].index ?? -1;

  if (
    htmlOpenIndex < 0 ||
    headOpen <= htmlOpenIndex ||
    headClose <= headOpen ||
    bodyOpen <= headClose ||
    bodyClose <= bodyOpen ||
    htmlCloseIndex <= bodyClose
  ) {
    throw new AgentResponseError(t("The HTML document is incomplete. Make sure it includes html, head and body opening and closing tags."));
  }

  if (!/^<!doctype\s+html\b/i.test(source)) {
    throw new AgentResponseError(t("The HTML document must start with <!doctype html>."));
  }

  return source;
}

export class AgentResponseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AgentResponseError";
  }
}
