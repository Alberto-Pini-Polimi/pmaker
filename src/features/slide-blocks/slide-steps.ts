/** The order in which a slide reveals its elements (data-step), for the blocks added to it. */
export interface SlideStep {
  value: number;
  /** Beginning of the texts revealed, to recognise the step. */
  text: string;
}

export function listSlideSteps(root: ParentNode): SlideStep[] {
  const texts = new Map<number, string[]>();
  root.querySelectorAll("[data-step]").forEach((element) => {
    const value = Number.parseFloat(element.getAttribute("data-step") ?? "") || 0;
    const block = element.closest("[data-pm-block]")?.getAttribute("data-pm-block");
    const text = (element.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 70);
    texts.set(value, [...(texts.get(value) ?? []), [block ? `[${block}]` : "", text].filter(Boolean).join(" ")]);
  });
  return [...texts].sort(([a], [b]) => a - b).map(([value, parts]) => ({ value, text: parts.filter(Boolean).slice(0, 4).join(" / ") }));
}

/** The step after all the others, or undefined when the slide shows everything at once. */
export function nextStep(root: ParentNode): number | undefined {
  const last = listSlideSteps(root).pop();
  return last ? Math.floor(last.value) + 1 : undefined;
}

/** Prompt lines about the reveal order; none when the slide has no steps. */
export function stepsForPrompt(slideHtml: string, blockIds: string[], isNew: boolean): string[] {
  const parsed = new DOMParser().parseFromString(slideHtml, "text/html");
  const steps = listSlideSteps(parsed);
  if (!steps.length) return [];
  const always = isNew ? [] : [...parsed.querySelectorAll("[data-pm-block]")].filter((element) =>
    blockIds.includes(element.getAttribute("data-pm-block") ?? "") && !element.closest("[data-step]") && !element.querySelector("[data-step]"))
    .map((element) => element.getAttribute("data-pm-block"));
  return [
    "",
    "ORDER OF APPEARANCE — this slide is revealed click by click with data-step: an element without data-step, and outside any element that has one, is visible from the start.",
    ...steps.map((step) => `- data-step="${step.value}": ${step.text || "(a picture or a drawing)"}`),
    isNew
      ? "Give the new block its place in this order: a data-step on its root, chosen from what the block says or illustrates."
      : (always.length ? `At present, ${always.join(", ")}: visible from the start, before everything else. ` : "") +
        "When the request is to integrate, harmonise or place the block in the slide, its place in this order is part of the work: give its root (or its parts) the data-step that fits what it says or illustrates. For any other request, keep its data-step as it is.",
    "- The same number as an element makes both appear together. A number in between (2.5 between 2 and 3) inserts a click without renumbering the others. A higher number comes last.",
    "- Leave the block without data-step only if it must be seen from the start, such as a title or a background."
  ];
}
