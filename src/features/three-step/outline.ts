/**
 * The structure step's plan: chapters and slide titles with a one-line brief.
 * People edit it as plain text:
 *
 *   # Chapter title
 *   - Slide title :: what the slide must convey
 */
export interface OutlineSlide {
  title: string;
  brief: string;
}

export interface OutlineChapter {
  title: string;
  slides: OutlineSlide[];
}

export function formatOutlineText(chapters: OutlineChapter[]): string {
  return chapters
    .map((chapter) => [
      `# ${chapter.title}`,
      ...chapter.slides.map((slide) => `- ${slide.title}${slide.brief ? ` :: ${slide.brief}` : ""}`)
    ].join("\n"))
    .join("\n\n");
}

/** Reads the editable outline text. Slides before any chapter go in a first chapter. */
export function parseOutlineText(text: string, defaultChapterTitle = "Chapter 1"): OutlineChapter[] {
  const chapters: OutlineChapter[] = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const heading = /^#{1,3}\s*(.+)$/.exec(line);
    if (heading) {
      chapters.push({ title: heading[1]!.trim(), slides: [] });
      continue;
    }
    const item = /^(?:[-*•]|\d+[.)])\s*(.+)$/.exec(line);
    const body = (item ? item[1]! : line).trim();
    const separator = body.indexOf("::");
    const title = (separator >= 0 ? body.slice(0, separator) : body).trim();
    const brief = separator >= 0 ? body.slice(separator + 2).trim() : "";
    if (!title) continue;
    if (chapters.length === 0) chapters.push({ title: defaultChapterTitle, slides: [] });
    chapters[chapters.length - 1]!.slides.push({ title, brief });
  }
  return chapters.filter((chapter) => chapter.slides.length > 0);
}

/**
 * Reads the plan returned by the AI: JSON {"chapters":[{"title","slides":[{"title","brief"}]}]}
 * or, failing that, the plain-text outline format.
 */
export function parseOutlineAnswer(answer: string, defaultChapterTitle?: string): OutlineChapter[] {
  const json = extractJsonValue(answer);
  if (json && typeof json === "object") {
    const rawChapters = (json as { chapters?: unknown }).chapters;
    if (Array.isArray(rawChapters)) {
      const chapters: OutlineChapter[] = [];
      for (const raw of rawChapters) {
        if (!raw || typeof raw !== "object") continue;
        const record = raw as { title?: unknown; slides?: unknown };
        const slides = Array.isArray(record.slides)
          ? record.slides.flatMap((slide): OutlineSlide[] => {
              if (!slide || typeof slide !== "object") return [];
              const value = slide as { title?: unknown; brief?: unknown };
              const title = typeof value.title === "string" ? value.title.trim() : "";
              return title ? [{ title, brief: typeof value.brief === "string" ? value.brief.trim() : "" }] : [];
            })
          : [];
        const title = typeof record.title === "string" && record.title.trim() ? record.title.trim() : (defaultChapterTitle ?? "Chapter");
        if (slides.length) chapters.push({ title, slides });
      }
      if (chapters.length) return chapters;
    }
  }
  return parseOutlineText(stripFences(answer), defaultChapterTitle);
}

/** Finds the JSON value in an answer: a fenced block, or the outermost braces. */
export function extractJsonValue(answer: string): unknown {
  const text = answer.replace(/^\uFEFF/, "").trim();
  const fenced = /\x60{3,}[ \t]*(?:json)?[ \t]*\r?\n([\s\S]*?)\r?\n[ \t]*\x60{3,}/i.exec(text);
  const candidates = [fenced?.[1], text];
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start >= 0 && end > start) candidates.push(text.slice(start, end + 1));
  for (const candidate of candidates) {
    if (!candidate) continue;
    try {
      return JSON.parse(candidate);
    } catch {
      // Try the next candidate.
    }
  }
  return undefined;
}

function stripFences(text: string): string {
  return text.replace(/^[ \t]*\x60{3,}.*$/gm, "");
}
