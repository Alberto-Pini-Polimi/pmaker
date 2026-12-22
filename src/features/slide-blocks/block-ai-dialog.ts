import { withDeepThinking } from "../ai-prompt/deep-thinking";
import { applyTranslations, i18nAttr, i18nText, t } from "../../i18n/i18n";

export interface BlockAiDialogHost {
  connectedLabel(): string | undefined;
  /** Full prompt (system + user) asking the AI to change one block. */
  buildRequest(slideId: string, blockId: string, instruction: string): { system: string; prompt: string };
  /** Sends the request to Claude in the background and applies the answer. */
  ask(slideId: string, blockId: string, instruction: string): void;
  /** Applies an answer pasted from another AI. Throws a readable error. */
  applyAnswer(slideId: string, blockId: string, answer: string): void;
}

export interface BlockAiDialogHandle {
  open(slideId: string, blockId: string): void;
}

/** Small window to change one block of a slide with the AI. */
export function mountBlockAiDialog(appHost: HTMLElement, host: BlockAiDialogHost): BlockAiDialogHandle {
  const dialog = document.createElement("dialog");
  dialog.className = "presenter-dialog block-ai-dialog";
  dialog.setAttribute("aria-labelledby", "block-ai-title");
  dialog.innerHTML = `
    <div class="block-ai-form">
      <header class="dialog-header">
        <div>
          <div class="eyebrow" ${i18nText("SLIDE BLOCK")}></div>
          <h2 id="block-ai-title"></h2>
        </div>
        <button type="button" class="dialog-close" ${i18nAttr("aria-label", "Close")}>×</button>
      </header>
      <p class="block-ai-intro" ${i18nText("The AI changes this block only. The rest of the slide stays as it is, and PMaker checks it.")}></p>
      <textarea class="block-ai-instruction" rows="4" ${i18nAttr("placeholder", "What should change? e.g. make it a 3-column comparison, shorten the text, add an icon…")}></textarea>
      <div class="block-ai-paste" hidden>
        <textarea rows="5" ${i18nAttr("placeholder", "Paste the AI's answer here (FIND/REPLACE blocks or the whole slide)…")}></textarea>
        <button type="button" class="button button-primary block-ai-apply" ${i18nText("Apply the answer")}></button>
      </div>
      <p class="creation-status block-ai-status" role="status" aria-live="polite"></p>
      <footer class="dialog-actions">
        <button type="button" class="button button-secondary block-ai-copy" ${i18nText("Copy the prompt")}></button>
        <button type="button" class="button button-secondary block-ai-paste-toggle" ${i18nText("Paste the answer")}></button>
        <button type="button" class="button button-primary block-ai-ask" ${i18nText("Change with Claude")}></button>
      </footer>
    </div>
  `;
  appHost.append(dialog);

  const title = dialog.querySelector<HTMLElement>("#block-ai-title")!;
  const instruction = dialog.querySelector<HTMLTextAreaElement>(".block-ai-instruction")!;
  const pasteBox = dialog.querySelector<HTMLElement>(".block-ai-paste")!;
  const pasteArea = pasteBox.querySelector<HTMLTextAreaElement>("textarea")!;
  const status = dialog.querySelector<HTMLElement>(".block-ai-status")!;
  const askButton = dialog.querySelector<HTMLButtonElement>(".block-ai-ask")!;
  let target: { slideId: string; blockId: string } | undefined;

  function setStatus(text: string, kind: "info" | "error" | "success" = "info"): void {
    status.textContent = text;
    status.dataset.kind = kind;
  }

  function requireInstruction(): string | undefined {
    const value = instruction.value.trim();
    if (!value) {
      setStatus(t("Describe the change first."), "error");
      instruction.focus();
      return undefined;
    }
    return value;
  }

  dialog.querySelector(".dialog-close")!.addEventListener("click", () => dialog.close());
  dialog.querySelector(".block-ai-paste-toggle")!.addEventListener("click", () => {
    pasteBox.hidden = !pasteBox.hidden;
    if (!pasteBox.hidden) pasteArea.focus();
  });
  dialog.querySelector(".block-ai-copy")!.addEventListener("click", async () => {
    const value = requireInstruction();
    if (!value || !target) return;
    try {
      const request = host.buildRequest(target.slideId, target.blockId, value);
      await navigator.clipboard.writeText(withDeepThinking(request.prompt, "edits"));
      pasteBox.hidden = false;
      setStatus(t("Prompt copied. Paste the AI's answer below."), "success");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : String(error), "error");
    }
  });
  dialog.querySelector(".block-ai-apply")!.addEventListener("click", () => {
    if (!target) return;
    try {
      host.applyAnswer(target.slideId, target.blockId, pasteArea.value);
      dialog.close();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : String(error), "error");
    }
  });
  askButton.addEventListener("click", () => {
    const value = requireInstruction();
    if (!value || !target) return;
    host.ask(target.slideId, target.blockId, value);
    dialog.close();
  });

  return {
    open(slideId, blockId) {
      const changed = !target || target.slideId !== slideId || target.blockId !== blockId;
      target = { slideId, blockId };
      applyTranslations(dialog);
      title.textContent = t("Change the block “{block}”", { block: blockId });
      askButton.hidden = !host.connectedLabel();
      if (changed) {
        instruction.value = "";
        pasteArea.value = "";
        pasteBox.hidden = true;
      }
      setStatus("");
      if (!dialog.open) dialog.showModal();
      instruction.focus();
    }
  };
}
