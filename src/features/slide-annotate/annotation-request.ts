/** Pure helpers of the "Annotate the slide" mode (no DOM). */

export type AnnotationKind = "note" | "zone" | "pen";

export interface SlideAnnotation {
  id: number;
  kind: AnnotationKind;
  /** Bounding box in slide pixels. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Freehand points (pen only), slide pixels. */
  points?: Array<[number, number]>;
  text: string;
}

export interface AnnotatedBlock {
  id: string | null;
  html: string;
}

/** Area sent to the slide to find which blocks a mark covers. */
export function annotationHitRect(mark: SlideAnnotation): { x: number; y: number; w: number; h: number } {
  if (mark.kind === "note") return { x: mark.x - 12, y: mark.y - 12, w: 24, h: 24 };
  return { x: mark.x, y: mark.y, w: Math.max(4, mark.w), h: Math.max(4, mark.h) };
}

function describePlace(mark: SlideAnnotation, width: number, height: number): string {
  const horizontal = (x: number): string => x < width / 3 ? "left" : x > (2 * width) / 3 ? "right" : "centre";
  const vertical = (y: number): string => y < height / 3 ? "top" : y > (2 * height) / 3 ? "bottom" : "middle";
  const cx = mark.kind === "note" ? mark.x : mark.x + mark.w / 2;
  const cy = mark.kind === "note" ? mark.y : mark.y + mark.h / 2;
  const where = `${vertical(cy)} ${horizontal(cx)}`;
  if (mark.kind === "note") return `point at x=${Math.round(mark.x)}, y=${Math.round(mark.y)} (${where})`;
  const area = `x=${Math.round(mark.x)}, y=${Math.round(mark.y)}, ${Math.round(mark.w)}×${Math.round(mark.h)} px (${where})`;
  return mark.kind === "zone" ? `rectangle ${area}` : `freehand drawing around ${area}`;
}

/**
 * The request sent to the AI: each numbered mark with its instruction and
 * the blocks it covers, then the source of those blocks (once each).
 */
export function buildAnnotationRequest(
  marks: SlideAnnotation[],
  blocks: AnnotatedBlock[][],
  slideSize: { width: number; height: number },
  general = ""
): string {
  const lines: string[] = [
    `The user annotated this ${slideSize.width}×${slideSize.height} slide. Apply each numbered instruction to the element(s) it points at.`,
    "Change only what the instructions ask. Every other element, text and style stays exactly as it is.",
    "Keep every data-pm-block attribute, the deck's component classes and style variables.",
    ""
  ];
  const sources = new Map<string, string>();
  marks.forEach((mark, index) => {
    const covered = blocks[index] ?? [];
    const named = covered.map((block) => block.id).filter((id): id is string => Boolean(id));
    covered.forEach((block) => { if (block.id && !sources.has(block.id)) sources.set(block.id, block.html); });
    const target = named.length
      ? `on block${named.length > 1 ? "s" : ""} ${named.map((id) => `"${id}"`).join(", ")}`
      : "on no identified block (use the position to find the element)";
    lines.push(`${mark.id}. ${describePlace(mark, slideSize.width, slideSize.height)}, ${target}:`);
    lines.push(`   ${mark.text.trim() || "(no text: improve this part)"}`);
  });
  if (general.trim()) {
    lines.push("", "General instruction for the whole slide:", general.trim());
  }
  if (sources.size) {
    lines.push("", "Source of the annotated blocks:");
    for (const [id, html] of sources) lines.push("", `[${id}]`, html);
  }
  return lines.join("\n");
}

/** Smooth SVG path for a freehand mark. */
export function penPath(points: Array<[number, number]>): string {
  if (!points.length) return "";
  return points.map(([x, y], index) => `${index ? "L" : "M"}${Math.round(x)} ${Math.round(y)}`).join(" ");
}
