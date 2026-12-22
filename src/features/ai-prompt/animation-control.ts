import { t, type MessageKey } from "../../i18n/i18n";

/** 0 = static, 1 = light, 2 = balanced, 3 = rich. */
export type AnimationLevel = 0 | 1 | 2 | 3;

export interface AnimationChoice {
  level: AnimationLevel;
  /** Reveal the content progressively with PMaker steps. */
  steps: boolean;
}

const STORAGE_KEY = "pmaker-animation";

export const ANIMATION_LEVEL_NAMES: Record<AnimationLevel, MessageKey> = {
  0: "Static",
  1: "Light",
  2: "Balanced",
  3: "Rich"
};

export function loadAnimationChoice(): AnimationChoice {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as Partial<AnimationChoice> | null;
    const level = value?.level;
    return {
      level: level === 0 || level === 1 || level === 2 || level === 3 ? level : 2,
      steps: typeof value?.steps === "boolean" ? value.steps : true
    };
  } catch {
    return { level: 2, steps: true };
  }
}

export function saveAnimationChoice(choice: AnimationChoice): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(choice));
  } catch {
    // The choice simply is not remembered.
  }
}

function esc(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

/** Slider (animation level) + "step by step" switch. */
export function animationControlHtml(choice: AnimationChoice): string {
  return `
    <div class="animation-control">
      <label class="animation-level">
        <span class="animation-level-label">${esc(t("Animation level"))} · <strong class="animation-level-name">${esc(t(ANIMATION_LEVEL_NAMES[choice.level]))}</strong></span>
        <input type="range" class="animation-level-input" min="0" max="3" step="1" value="${choice.level}" aria-label="${esc(t("Animation level"))}">
        <span class="animation-level-scale" aria-hidden="true"><span>${esc(t("Static"))}</span><span>${esc(t("Rich"))}</span></span>
      </label>
      <label class="animation-steps"><input type="checkbox" class="animation-steps-input"${choice.steps ? " checked" : ""}> <span>${esc(t("Reveal step by step (click or arrow keys)"))}</span></label>
    </div>`;
}

/** Wires a control rendered by animationControlHtml; calls back on each change. */
export function bindAnimationControl(root: ParentNode, onChange: (choice: AnimationChoice) => void): void {
  const range = root.querySelector<HTMLInputElement>(".animation-level-input");
  const steps = root.querySelector<HTMLInputElement>(".animation-steps-input");
  const name = root.querySelector<HTMLElement>(".animation-level-name");
  if (!range || !steps) return;
  const update = () => {
    const choice: AnimationChoice = { level: Number(range.value) as AnimationLevel, steps: steps.checked };
    if (name) name.textContent = t(ANIMATION_LEVEL_NAMES[choice.level]);
    saveAnimationChoice(choice);
    onChange(choice);
  };
  range.addEventListener("input", update);
  steps.addEventListener("change", update);
}
