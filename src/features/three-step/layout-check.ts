import type { SlideIssue } from "./slide-check";

/**
 * Layout problems a reader sees at once: text hidden behind a card, text
 * running across the edge of another element, and a composition that leaves a
 * large part of the slide empty. Expects a laid-out document, with its
 * animations stopped and pointer events enabled (elementsFromPoint is used to
 * know what is painted above what).
 */
export function measureLayoutIssues(doc: Document, size: { width: number; height: number }): SlideIssue[] {
  const view = doc.defaultView;
  if (!view || typeof doc.elementsFromPoint !== "function") return [];
  const issues: SlideIssue[] = [];
  const opacities = new Map<Element, number>();
  const opacityOf = (element: Element | null): number => {
    if (!element) return 1;
    const known = opacities.get(element);
    if (known !== undefined) return known;
    const value = Number(view.getComputedStyle(element).opacity || 1) * opacityOf(element.parentElement);
    opacities.set(element, value);
    return value;
  };
  const isBox = (element: Element): boolean => {
    const style = view.getComputedStyle(element);
    return alphaOf(style.backgroundColor) * opacityOf(element) > 0.5 || element.localName === "img";
  };

  const root = doc.querySelector(".pm-slide") ?? doc.body;
  const texts = [...root.querySelectorAll("*")].filter((element) =>
    !element.closest("script, style, template, noscript, svg") &&
    [...element.childNodes].some((node) => node.nodeType === 3 && (node.textContent ?? "").trim()) &&
    view.getComputedStyle(element).visibility !== "hidden" && opacityOf(element) >= 0.3);

  for (const element of texts) {
    const range = doc.createRange();
    range.selectNodeContents(element);
    let points = 0;
    const covered = new Map<Element, number>();
    const crossed = new Map<Element, number>();
    for (const line of [...range.getClientRects()].slice(0, 12)) {
      if (line.width < 4 || line.height < 4) continue;
      for (const ratio of [0.04, 0.2, 0.4, 0.6, 0.8, 0.96]) {
        const x = line.left + line.width * ratio;
        const y = line.top + line.height / 2;
        if (x < 0 || y < 0 || x >= size.width || y >= size.height) continue;
        points += 1;
        let above = true;
        for (const other of doc.elementsFromPoint(x, y)) {
          if (other === element || element.contains(other)) {
            // A badge carries its own background: it may sit across an edge.
            if (isBox(other)) break;
            above = false;
            continue;
          }
          if (other.contains(element)) {
            // Its own background hides whatever lies further behind.
            if (isBox(other)) break;
            above = false;
            continue;
          }
          if (!isBox(other)) continue;
          const found = above ? covered : crossed;
          found.set(other, (found.get(other) ?? 0) + 1);
          break;
        }
      }
    }
    if (!points) continue;
    const text = label(element);
    const hiding = strongest(covered);
    if (hiding && hiding[1] / points >= 0.15) {
      add("covered", `The text “${text}” is hidden behind another element (${name(hiding[0])}, box ${box(hiding[0])}). Move them apart so that they no longer overlap.`);
      continue;
    }
    // Text entirely on a box is a label; text across its edge is a collision.
    const crossing = strongest(crossed);
    const edge = crossing?.[0].getBoundingClientRect();
    if (crossing && edge && Math.min(edge.width, edge.height) >= 30 && crossing[1] / points >= 0.15 && crossing[1] / points <= 0.85) {
      add("covered", `The text “${text}” runs across the edge of another element (${name(crossing[0])}, box ${box(crossing[0])}). Give each its own area.`);
    }
  }

  const empty = largestEmptySide();
  if (empty) add("empty", empty);
  return issues;

  function largestEmptySide(): string | undefined {
    const area = size.width * size.height;
    const boxes = [...root.querySelectorAll("*")]
      .filter((element) => opacityOf(element) >= 0.3 && (texts.includes(element) || element.localName === "svg" || isBox(element)))
      .map((element) => element.getBoundingClientRect())
      .filter((rect) => rect.width > 3 && rect.height > 3 && rect.width * rect.height < area * 0.8);
    if (!boxes.length) return undefined;
    const left = Math.min(...boxes.map((rect) => rect.left)) / size.width;
    const right = 1 - Math.max(...boxes.map((rect) => rect.right)) / size.width;
    const bottom = 1 - Math.max(...boxes.map((rect) => rect.bottom)) / size.height;
    const [side, share] = ([["left", left], ["right", right], ["bottom", bottom]] as const).reduce((a, b) => (b[1] > a[1] ? b : a));
    if (share < 0.32) return undefined;
    return `The ${side} ${Math.round(share * 100)} % of the slide is empty while the content is packed on the other side. Redistribute the elements over the whole canvas, with regular margins.`;
  }

  function add(kind: SlideIssue["kind"], message: string): void {
    if (issues.length < 8) issues.push({ kind, message });
  }
}

/**
 * A blanket rule such as "[data-step] { position: relative; z-index: 4 }",
 * written after the slide's own classes, cancels their position: absolute and
 * throws whole groups out of place. Giving it no specificity (:where) keeps
 * its effect on the elements that have no position of their own.
 */
export function softenBlanketPositionRules(html: string): string {
  return html.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style\s*>)/gi, (_all, open: string, css: string, close: string) =>
    open + css.replace(/([^{}]+)\{([^{}]*)\}/g, (rule: string, prelude: string, body: string) => {
      if (!/(?:^|[;\s])position\s*:/i.test(body)) return rule;
      const [, before = "", selector = "", after = ""] = /^((?:\s|\/\*[\s\S]*?\*\/)*)([\s\S]*?)(\s*)$/.exec(prelude) ?? [];
      const blanket = selector.split(",").every((part) => /^(?:\.pm-slide\s*>?\s*)?(?:\*|\*?\[data-step\])$/.test(part.trim()));
      return selector && blanket ? `${before}:where(${selector})${after}{${body}}` : rule;
    }) + close);
}

function strongest(counts: Map<Element, number>): [Element, number] | undefined {
  return [...counts].sort((a, b) => b[1] - a[1])[0];
}

function alphaOf(color: string): number {
  if (!color || color === "transparent") return 0;
  const alpha = /^rgba?\([^)]*[,/]\s*([\d.]+%?)\s*\)$/.exec(color)?.[1];
  if (!alpha || (color.startsWith("rgb(") && !color.includes("/"))) {
    const modern = /\/\s*([\d.]+)\s*\)$/.exec(color)?.[1];
    return modern === undefined ? 1 : Number(modern);
  }
  return alpha.endsWith("%") ? parseFloat(alpha) / 100 : Number(alpha);
}

function label(element: Element): string {
  const text = (element.textContent ?? "").replace(/\s+/g, " ").trim();
  return text.length > 60 ? text.slice(0, 57) + "…" : text;
}

function name(element: Element): string {
  return element.localName + (element.classList[0] ? "." + element.classList[0] : "");
}

function box(element: Element): string {
  const rect = element.getBoundingClientRect();
  return `x ${Math.round(rect.left)}–${Math.round(rect.right)}, y ${Math.round(rect.top)}–${Math.round(rect.bottom)}`;
}
