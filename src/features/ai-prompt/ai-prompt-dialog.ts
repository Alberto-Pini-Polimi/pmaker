import {
  buildAiPrompt,
  type AiPromptContext,
  type AiPromptOptions
} from "./prompt-builder";

export interface AiPromptDialogHandle {
  open(context: AiPromptContext, opener?: HTMLElement): void;
  close(): void;
  destroy(): void;
}

export function mountAiPromptDialog(
  host: HTMLElement,
  onCopied?: () => void
): AiPromptDialogHandle {
  const dialog = document.createElement("dialog");
  dialog.className = "ai-prompt-dialog";
  dialog.id = "ai-prompt-dialog";
  dialog.setAttribute("aria-labelledby", "ai-prompt-title");
  dialog.innerHTML = `
    <form class="ai-prompt-dialog-form">
      <header class="ai-prompt-dialog-header">
        <div>
          <p class="ai-prompt-eyebrow">PMaker · AI ASSISTANT</p>
          <h2 id="ai-prompt-title">Create with AI</h2>
          <p class="ai-prompt-description">Shape a prompt for the selected slide.</p>
        </div>
        <button class="ai-prompt-close" type="button" data-close aria-label="Close dialog" title="Close">×</button>
      </header>

      <div class="ai-prompt-dialog-body">
        <p class="ai-prompt-context" id="ai-prompt-context"></p>

        <label class="ai-prompt-field">
          <span>What should the slide explain?</span>
          <textarea
            id="ai-prompt-request"
            rows="5"
            maxlength="8000"
            required
            placeholder="Describe the idea, content, audience or source material…"
          ></textarea>
        </label>

        <div class="ai-prompt-options">
          <label class="ai-prompt-field">
            <span>Language</span>
            <select id="ai-prompt-language">
              <option value="auto">Same as the request</option>
              <option value="en">English</option>
              <option value="it">Italian</option>
            </select>
          </label>

          <label class="ai-prompt-field">
            <span>Theme</span>
            <select id="ai-prompt-theme">
              <option value="match">Match this deck</option>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </label>

          <label class="ai-prompt-field">
            <span>Visual direction</span>
            <select id="ai-prompt-composition">
              <option value="auto">Choose automatically</option>
              <option value="editorial">Editorial</option>
              <option value="diagram">Diagram or process</option>
              <option value="data">Data visualisation</option>
              <option value="dashboard">Interface or dashboard</option>
              <option value="interactive">Interactive experience</option>
            </select>
          </label>

          <label class="ai-prompt-field">
            <span>Motion</span>
            <select id="ai-prompt-motion">
              <option value="subtle">Subtle</option>
              <option value="steps" selected>Step by step</option>
              <option value="rich">Rich, purposeful motion</option>
            </select>
          </label>

          <label class="ai-prompt-field">
            <span>Place the result</span>
            <select id="ai-prompt-target">
              <option value="new">New slide after this one</option>
              <option value="replace">Replace this slide</option>
            </select>
          </label>
        </div>

        <label class="ai-prompt-reference">
          <input id="ai-prompt-reference" type="checkbox" checked>
          <span>Use the current slide as a design reference</span>
        </label>

        <p class="ai-prompt-privacy">
          The prompt is built locally. PMaker does not contact an AI service or change your presentation.
        </p>
      </div>

      <footer class="ai-prompt-dialog-footer">
        <p id="ai-prompt-status" class="ai-prompt-status" role="status" aria-live="polite"></p>
        <div class="ai-prompt-actions">
          <button class="ai-prompt-button ai-prompt-button-secondary" type="button" data-close>Close</button>
          <button class="ai-prompt-button ai-prompt-button-primary" id="ai-prompt-copy" type="submit">Copy prompt</button>
        </div>
      </footer>
    </form>
  `;

  host.append(dialog);

  const form = requireElement<HTMLFormElement>(dialog, "form");
  const requestInput = requireElement<HTMLTextAreaElement>(dialog, "#ai-prompt-request");
  const languageSelect = requireElement<HTMLSelectElement>(dialog, "#ai-prompt-language");
  const themeSelect = requireElement<HTMLSelectElement>(dialog, "#ai-prompt-theme");
  const compositionSelect = requireElement<HTMLSelectElement>(dialog, "#ai-prompt-composition");
  const motionSelect = requireElement<HTMLSelectElement>(dialog, "#ai-prompt-motion");
  const targetSelect = requireElement<HTMLSelectElement>(dialog, "#ai-prompt-target");
  const referenceCheckbox = requireElement<HTMLInputElement>(dialog, "#ai-prompt-reference");
  const contextLabel = requireElement<HTMLElement>(dialog, "#ai-prompt-context");
  const status = requireElement<HTMLElement>(dialog, "#ai-prompt-status");
  const copyButton = requireElement<HTMLButtonElement>(dialog, "#ai-prompt-copy");

  let activeContext: AiPromptContext | undefined;
  let opener: HTMLElement | undefined;
  let copying = false;

  function setStatus(message: string, kind: "success" | "error" | "neutral" = "neutral"): void {
    status.textContent = message;
    status.className = "ai-prompt-status" + (kind === "neutral" ? "" : " is-" + kind);
  }

  function updateReferenceAvailability(): void {
    const hasSource = Boolean(activeContext?.currentSlideHtml.trim());
    const replacing = targetSelect.value === "replace";
    if (replacing) referenceCheckbox.checked = true;
    referenceCheckbox.disabled = replacing || !hasSource;
  }

  function updateCopyButton(): void {
    copyButton.disabled = copying || requestInput.value.trim().length === 0;
  }

  async function handleSubmit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (copying || !activeContext) return;

    const request = requestInput.value.trim();
    if (!request) {
      setStatus("Describe the slide before copying the prompt.", "error");
      requestInput.focus();
      updateCopyButton();
      return;
    }

    const options: AiPromptOptions = {
      request,
      language: languageSelect.value as AiPromptOptions["language"],
      theme: themeSelect.value as AiPromptOptions["theme"],
      composition: compositionSelect.value as AiPromptOptions["composition"],
      motion: motionSelect.value as AiPromptOptions["motion"],
      target: targetSelect.value as AiPromptOptions["target"],
      includeCurrentSlide: referenceCheckbox.checked
    };

    let prompt: string;
    try {
      prompt = buildAiPrompt(options, activeContext);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : String(error), "error");
      return;
    }

    copying = true;
    updateCopyButton();
    setStatus("Copying prompt…");

    try {
      await copyTextToClipboard(prompt, dialog);
      setStatus("Prompt copied. Paste it into your preferred AI assistant.", "success");
      onCopied?.();
    } catch (error) {
      setStatus(
        error instanceof Error ? error.message : "The prompt could not be copied.",
        "error"
      );
    } finally {
      copying = false;
      updateCopyButton();
    }
  }

  form.addEventListener("submit", (event) => {
    void handleSubmit(event);
  });

  requestInput.addEventListener("input", updateCopyButton);
  targetSelect.addEventListener("change", updateReferenceAvailability);

  dialog.querySelectorAll<HTMLButtonElement>("[data-close]").forEach((button) => {
    button.addEventListener("click", () => dialog.close());
  });

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  dialog.addEventListener("close", () => {
    opener?.focus();
    opener = undefined;
  });

  function open(context: AiPromptContext, trigger?: HTMLElement): void {
    activeContext = context;
    opener = trigger;
    contextLabel.textContent =
      context.slideTitle + " · Slide " + context.slidePosition + " of " + context.totalSlides +
      " · " + context.slideSize.width + " × " + context.slideSize.height;
    setStatus("");
    updateReferenceAvailability();
    updateCopyButton();

    if (!dialog.open) dialog.showModal();
    window.requestAnimationFrame(() => requestInput.focus());
  }

  function close(): void {
    if (dialog.open) dialog.close();
  }

  function destroy(): void {
    close();
    dialog.remove();
    activeContext = undefined;
    opener = undefined;
  }

  return { open, close, destroy };
}

async function copyTextToClipboard(value: string, fallbackHost: HTMLElement): Promise<void> {
  if (window.isSecureContext && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return;
    } catch {
      // Use the selection-based fallback when clipboard permissions are unavailable.
    }
  }

  const fallback = document.createElement("textarea");
  fallback.value = value;
  fallback.readOnly = true;
  fallback.setAttribute("aria-hidden", "true");
  fallback.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0";
  fallbackHost.append(fallback);

  try {
    fallback.select();
    const copied = document.execCommand("copy");
    if (!copied) throw new Error("Clipboard access is unavailable in this browser.");
  } finally {
    fallback.remove();
  }
}

function requireElement<T extends Element>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error("Missing AI prompt dialog element: " + selector);
  return element;
}
