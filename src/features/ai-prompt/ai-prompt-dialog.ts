import {
  buildAiPrompt,
  type AiPromptContext,
  type AiPromptOperation,
  type AiPromptOptions
} from "./prompt-builder";
import { extractSingleHtmlDocument } from "./agent-response";

export interface AiPromptDialogHandle {
  open(context: AiPromptContext, opener?: HTMLElement): void;
  close(): void;
  destroy(): void;
}

export function mountAiPromptDialog(
  host: HTMLElement,
  onApply: (slideId: string, html: string) => string | undefined
): AiPromptDialogHandle {
  const dialog = document.createElement("dialog");
  dialog.className = "ai-prompt-dialog";
  dialog.id = "ai-prompt-dialog";
  dialog.setAttribute("aria-labelledby", "ai-prompt-title");
  dialog.innerHTML = `
    <form class="ai-prompt-dialog-form">
      <header class="ai-prompt-dialog-header">
        <div>
          <p class="ai-prompt-eyebrow">PMaker · AI WORKFLOW</p>
          <h2 id="ai-prompt-title">Work with an AI agent</h2>
          <p class="ai-prompt-description" id="ai-prompt-description">Choose how the selected slide should be handled.</p>
        </div>
        <button class="ai-prompt-close" type="button" data-close aria-label="Close dialog" title="Close">×</button>
      </header>

      <div class="ai-prompt-step-indicator" aria-label="Workflow steps">
        <span class="ai-prompt-step is-active" data-step="configure"><b>1</b> Prepare prompt</span>
        <span class="ai-prompt-step-divider"></span>
        <span class="ai-prompt-step" data-step="response"><b>2</b> Review response</span>
      </div>

      <section class="ai-prompt-screen ai-prompt-config-screen" data-screen="configure">
        <div class="ai-prompt-dialog-body">
          <p class="ai-prompt-context" id="ai-prompt-context"></p>

          <fieldset class="ai-prompt-operation">
            <legend>What should happen to this slide?</legend>
            <div class="ai-prompt-operation-options">
              <label class="ai-prompt-operation-card">
                <input type="radio" name="ai-operation" value="modify" checked>
                <span class="ai-prompt-operation-card-content">
                  <span class="ai-prompt-operation-title">Modify this slide</span>
                  <span class="ai-prompt-operation-description">Keep its content and structure. Apply only the changes you describe.</span>
                </span>
                <span class="ai-prompt-operation-check" aria-hidden="true">✓</span>
              </label>
              <label class="ai-prompt-operation-card">
                <input type="radio" name="ai-operation" value="replace">
                <span class="ai-prompt-operation-card-content">
                  <span class="ai-prompt-operation-title">Replace this slide completely</span>
                  <span class="ai-prompt-operation-description">Start over with a new composition, while matching the deck's theme and overlay-safe area.</span>
                </span>
                <span class="ai-prompt-operation-check" aria-hidden="true">✓</span>
              </label>
            </div>
          </fieldset>

          <label class="ai-prompt-field ai-prompt-request-field" for="ai-prompt-request">
            <span id="ai-prompt-request-label">What should change?</span>
            <textarea id="ai-prompt-request" rows="4" maxlength="8000" required
              placeholder="Describe the changes, what to keep and what to improve…"></textarea>
          </label>

          <div class="ai-prompt-options">
            <fieldset class="ai-prompt-choice-group">
              <legend>Language</legend>
              <div class="ai-prompt-choice-row">
                <label class="ai-prompt-choice"><input type="radio" name="ai-language" value="auto" checked><span>Auto</span></label>
                <label class="ai-prompt-choice"><input type="radio" name="ai-language" value="en"><span>English</span></label>
                <label class="ai-prompt-choice"><input type="radio" name="ai-language" value="it"><span>Italian</span></label>
              </div>
            </fieldset>

            <fieldset class="ai-prompt-choice-group">
              <legend>Theme</legend>
              <div class="ai-prompt-choice-row">
                <label class="ai-prompt-choice"><input type="radio" name="ai-theme" value="match" checked><span>Match deck</span></label>
                <label class="ai-prompt-choice"><input type="radio" name="ai-theme" value="light"><span>Light</span></label>
                <label class="ai-prompt-choice"><input type="radio" name="ai-theme" value="dark"><span>Dark</span></label>
              </div>
            </fieldset>

            <fieldset class="ai-prompt-choice-group">
              <legend>Visual direction</legend>
              <div class="ai-prompt-choice-row ai-prompt-choice-wrap">
                <label class="ai-prompt-choice"><input type="radio" name="ai-composition" value="auto" checked><span>Auto</span></label>
                <label class="ai-prompt-choice"><input type="radio" name="ai-composition" value="editorial"><span>Editorial</span></label>
                <label class="ai-prompt-choice"><input type="radio" name="ai-composition" value="diagram"><span>Diagram</span></label>
                <label class="ai-prompt-choice"><input type="radio" name="ai-composition" value="data"><span>Data</span></label>
                <label class="ai-prompt-choice"><input type="radio" name="ai-composition" value="dashboard"><span>Dashboard</span></label>
                <label class="ai-prompt-choice"><input type="radio" name="ai-composition" value="interactive"><span>Interactive</span></label>
              </div>
            </fieldset>

            <fieldset class="ai-prompt-choice-group">
              <legend>Motion</legend>
              <div class="ai-prompt-choice-row">
                <label class="ai-prompt-choice"><input type="radio" name="ai-motion" value="subtle"><span>Subtle</span></label>
                <label class="ai-prompt-choice"><input type="radio" name="ai-motion" value="steps" checked><span>Step by step</span></label>
                <label class="ai-prompt-choice"><input type="radio" name="ai-motion" value="rich"><span>Rich</span></label>
              </div>
            </fieldset>
          </div>

          <label class="ai-prompt-reference">
            <input id="ai-prompt-reference" type="checkbox" checked>
            <span><b>Match the surrounding slides</b>
              <small id="ai-prompt-reference-description">Use nearby slides as references for the deck's theme and visual style.</small>
            </span>
          </label>
          <p class="ai-prompt-privacy">The generated prompt includes the slide counter's reserved area. Nothing is sent or changed yet.</p>
        </div>

        <footer class="ai-prompt-dialog-footer">
          <p id="ai-prompt-config-status" class="ai-prompt-status" role="status" aria-live="polite"></p>
          <div class="ai-prompt-actions">
            <button class="ai-prompt-button ai-prompt-button-secondary" type="button" data-close>Cancel</button>
            <button class="ai-prompt-button ai-prompt-button-primary" id="ai-prompt-copy" type="submit">Copy prompt &amp; send to agent</button>
          </div>
        </footer>
      </section>

      <section class="ai-prompt-screen ai-prompt-response-screen" data-screen="response" hidden>
        <div class="ai-prompt-dialog-body">
          <div class="ai-prompt-response-intro">
            <span class="ai-prompt-response-icon" aria-hidden="true">✓</span>
            <div><h3>Prompt copied</h3><p>Send it to your AI agent, then paste its complete HTML response below.</p></div>
          </div>
          <div class="ai-prompt-response-meta">
            <span id="ai-prompt-response-mode"></span>
            <button class="ai-prompt-text-button" type="button" id="ai-prompt-copy-again">Copy prompt again</button>
          </div>
          <label class="ai-prompt-field ai-prompt-agent-field" for="ai-prompt-agent-response">
            <span>Agent response · complete HTML document</span>
            <textarea id="ai-prompt-agent-response" rows="14" maxlength="1000000" spellcheck="false"
              placeholder="Paste the agent's complete HTML response here…"></textarea>
          </label>
          <p class="ai-prompt-agent-hint">Your current slide stays unchanged until you apply. A single complete HTML document is required; multiple slides and partial snippets are rejected.</p>
        </div>
        <footer class="ai-prompt-dialog-footer ai-prompt-response-footer">
          <p id="ai-prompt-response-status" class="ai-prompt-status" role="status" aria-live="polite"></p>
          <div class="ai-prompt-actions">
            <button class="ai-prompt-button ai-prompt-button-secondary" type="button" id="ai-prompt-back">Back</button>
            <button class="ai-prompt-button ai-prompt-button-secondary" type="button" id="ai-prompt-paste">Paste</button>
            <button class="ai-prompt-button ai-prompt-button-primary" type="button" id="ai-prompt-apply" disabled>Apply changes</button>
          </div>
        </footer>
      </section>
    </form>
  `;

  host.append(dialog);

  const form = requireElement<HTMLFormElement>(dialog, "form");
  const description = requireElement<HTMLElement>(dialog, "#ai-prompt-description");
  const contextLabel = requireElement<HTMLElement>(dialog, "#ai-prompt-context");
  const requestInput = requireElement<HTMLTextAreaElement>(dialog, "#ai-prompt-request");
  const requestLabel = requireElement<HTMLElement>(dialog, "#ai-prompt-request-label");
  const referenceCheckbox = requireElement<HTMLInputElement>(dialog, "#ai-prompt-reference");
  const referenceDescription = requireElement<HTMLElement>(dialog, "#ai-prompt-reference-description");
  const configScreen = requireElement<HTMLElement>(dialog, '[data-screen="configure"]');
  const responseScreen = requireElement<HTMLElement>(dialog, '[data-screen="response"]');
  const configStatus = requireElement<HTMLElement>(dialog, "#ai-prompt-config-status");
  const responseStatus = requireElement<HTMLElement>(dialog, "#ai-prompt-response-status");
  const responseInput = requireElement<HTMLTextAreaElement>(dialog, "#ai-prompt-agent-response");
  const responseMode = requireElement<HTMLElement>(dialog, "#ai-prompt-response-mode");
  const copyButton = requireElement<HTMLButtonElement>(dialog, "#ai-prompt-copy");
  const copyAgainButton = requireElement<HTMLButtonElement>(dialog, "#ai-prompt-copy-again");
  const pasteButton = requireElement<HTMLButtonElement>(dialog, "#ai-prompt-paste");
  const applyButton = requireElement<HTMLButtonElement>(dialog, "#ai-prompt-apply");
  const backButton = requireElement<HTMLButtonElement>(dialog, "#ai-prompt-back");
  const stepConfigure = requireElement<HTMLElement>(dialog, '[data-step="configure"]');
  const stepResponse = requireElement<HTMLElement>(dialog, '[data-step="response"]');

  let activeContext: AiPromptContext | undefined;
  let opener: HTMLElement | undefined;
  let generatedPrompt = "";
  let operation: AiPromptOperation = "modify";
  let copying = false;

  function setStatus(element: HTMLElement, message: string, kind: "success" | "error" | "neutral" = "neutral"): void {
    element.textContent = message;
    element.className = "ai-prompt-status" + (kind === "neutral" ? "" : " is-" + kind);
  }

  function selectedValue<T extends string>(name: string, fallback: T): T {
    return (dialog.querySelector<HTMLInputElement>('input[name="' + name + '"]:checked')?.value as T | undefined) ?? fallback;
  }

  function setView(view: "configure" | "response"): void {
    const isResponse = view === "response";
    configScreen.hidden = isResponse;
    responseScreen.hidden = !isResponse;
    stepConfigure.classList.toggle("is-active", !isResponse);
    stepResponse.classList.toggle("is-active", isResponse);
    description.textContent = isResponse
      ? "Paste the response from your AI agent and apply it to the selected slide."
      : "Choose how the selected slide should be handled.";
    if (isResponse) responseInput.focus();
    else requestInput.focus();
  }

  function updateOperationUI(): void {
    operation = selectedValue<AiPromptOperation>("ai-operation", "modify");
    requestLabel.textContent = operation === "modify" ? "What should change?" : "What should this slide contain?";
    requestInput.placeholder = operation === "modify"
      ? "Describe the changes, what to keep and what to improve…"
      : "Describe the new message, content, audience and visual idea…";
    applyButton.textContent = operation === "modify" ? "Apply changes" : "Replace slide";
    responseMode.textContent = operation === "modify"
      ? "Applying changes to " + (activeContext?.slideTitle ?? "current slide")
      : "Rebuilding " + (activeContext?.slideTitle ?? "current slide");
    referenceDescription.textContent = activeContext?.styleReferences.length
      ? "Use nearby slides as references for the deck's theme and visual style."
      : "No other slides are available as style references.";
    referenceCheckbox.disabled = !activeContext?.styleReferences.length;
  }

  function updateCopyButton(): void {
    copyButton.disabled = copying || requestInput.value.trim().length === 0;
  }

  function updateApplyButton(): void {
    applyButton.disabled = responseInput.value.trim().length === 0 || copying;
  }

  async function copyPromptToClipboard(prompt: string): Promise<void> {
    if (window.isSecureContext && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(prompt);
        return;
      } catch {
        // Fall back to the in-dialog selection path below.
      }
    }

    const fallback = document.createElement("textarea");
    fallback.value = prompt;
    fallback.readOnly = true;
    fallback.setAttribute("aria-hidden", "true");
    fallback.style.cssText = "position:absolute;left:-10000px;top:0;opacity:0";
    dialog.append(fallback);

    try {
      fallback.select();
      if (!document.execCommand("copy")) {
        throw new Error("Clipboard access is unavailable. Select and copy the prompt manually.");
      }
    } finally {
      fallback.remove();
    }
  }

  async function handleConfigureSubmit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (copying || !activeContext) return;

    const request = requestInput.value.trim();
    if (!request) {
      setStatus(configStatus, "Describe what should change or be created first.", "error");
      requestInput.focus();
      updateCopyButton();
      return;
    }

    const options: AiPromptOptions = {
      operation,
      request,
      language: selectedValue<AiPromptOptions["language"]>("ai-language", "auto"),
      theme: selectedValue<AiPromptOptions["theme"]>("ai-theme", "match"),
      composition: selectedValue<AiPromptOptions["composition"]>("ai-composition", "auto"),
      motion: selectedValue<AiPromptOptions["motion"]>("ai-motion", "steps"),
      useDeckStyleReferences: referenceCheckbox.checked
    };

    try {
      generatedPrompt = buildAiPrompt(options, activeContext);
    } catch (error) {
      setStatus(configStatus, error instanceof Error ? error.message : String(error), "error");
      return;
    }

    copying = true;
    updateCopyButton();
    setStatus(configStatus, "Copying prompt…");

    try {
      await copyPromptToClipboard(generatedPrompt);
      responseInput.value = "";
      setStatus(responseStatus, "");
      updateApplyButton();
      setView("response");
    } catch (error) {
      setStatus(configStatus, error instanceof Error ? error.message : String(error), "error");
    } finally {
      copying = false;
      updateCopyButton();
    }
  }

  async function copyPromptAgain(): Promise<void> {
    if (!generatedPrompt || copying) return;
    copying = true;
    copyAgainButton.disabled = true;
    setStatus(responseStatus, "Copying prompt…");
    try {
      await copyPromptToClipboard(generatedPrompt);
      setStatus(responseStatus, "Prompt copied again.", "success");
    } catch (error) {
      setStatus(responseStatus, error instanceof Error ? error.message : String(error), "error");
    } finally {
      copying = false;
      copyAgainButton.disabled = false;
      updateApplyButton();
    }
  }

  async function pasteAgentResponse(): Promise<void> {
    if (!window.isSecureContext || !navigator.clipboard?.readText) {
      setStatus(responseStatus, "Clipboard reading is unavailable here. Use Ctrl+V or ⌘V in the field.", "error");
      responseInput.focus();
      return;
    }

    pasteButton.disabled = true;
    setStatus(responseStatus, "Reading clipboard…");
    try {
      const value = await navigator.clipboard.readText();
      if (!value.trim()) {
        setStatus(responseStatus, "The clipboard is empty.", "error");
      } else {
        responseInput.value = value;
        responseInput.dispatchEvent(new Event("input", { bubbles: true }));
        setStatus(responseStatus, "Clipboard content inserted.", "success");
      }
    } catch {
      setStatus(responseStatus, "Clipboard permission was denied. Use Ctrl+V or ⌘V in the field.", "error");
      responseInput.focus();
    } finally {
      pasteButton.disabled = false;
    }
  }

  function applyAgentResponse(): void {
    if (!activeContext || copying) return;

    let html: string;
    try {
      html = extractSingleHtmlDocument(responseInput.value);
    } catch (error) {
      setStatus(responseStatus, error instanceof Error ? error.message : String(error), "error");
      responseInput.focus();
      return;
    }

    const applyError = onApply(activeContext.slideId, html);
    if (applyError) {
      setStatus(responseStatus, applyError, "error");
    } else {
      dialog.close();
    }
  }

  form.addEventListener("submit", (event) => {
    if (!configScreen.hidden) {
      void handleConfigureSubmit(event);
      return;
    }
    event.preventDefault();
  });

  requestInput.addEventListener("input", updateCopyButton);
  responseInput.addEventListener("input", () => {
    setStatus(responseStatus, "");
    updateApplyButton();
  });

  dialog.querySelectorAll<HTMLInputElement>('input[name="ai-operation"]').forEach((input) => {
    input.addEventListener("change", updateOperationUI);
  });

  dialog.querySelectorAll<HTMLButtonElement>("[data-close]").forEach((button) => {
    button.addEventListener("click", () => dialog.close());
  });

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  copyAgainButton.addEventListener("click", () => void copyPromptAgain());
  pasteButton.addEventListener("click", () => void pasteAgentResponse());
  applyButton.addEventListener("click", applyAgentResponse);
  backButton.addEventListener("click", () => {
    setStatus(configStatus, "");
    setView("configure");
  });

  dialog.addEventListener("close", () => {
    setView("configure");
    responseInput.value = "";
    generatedPrompt = "";
    activeContext = undefined;
    opener?.focus();
    opener = undefined;
  });

  function open(context: AiPromptContext, trigger?: HTMLElement): void {
    activeContext = context;
    opener = trigger;
    requestInput.value = "";
    responseInput.value = "";
    generatedPrompt = "";
    setStatus(configStatus, "");
    setStatus(responseStatus, "");
    operation = selectedValue<AiPromptOperation>("ai-operation", "modify");
    contextLabel.textContent =
      context.slideTitle + " · Slide " + context.slidePosition + " of " + context.totalSlides +
      " · " + context.slideSize.width + " × " + context.slideSize.height;
    updateOperationUI();
    updateCopyButton();
    updateApplyButton();
    if (!dialog.open) dialog.showModal();
    setView("configure");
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

function requireElement<T extends Element>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error("Missing AI prompt dialog element: " + selector);
  return element;
}
