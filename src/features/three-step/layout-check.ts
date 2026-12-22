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
