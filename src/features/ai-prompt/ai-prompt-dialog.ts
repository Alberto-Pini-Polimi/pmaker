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
        <div class="ai-prompt-heading">
          <p class="ai-prompt-eyebrow">PMaker · AI STUDIO</p>
          <h2 id="ai-prompt-title">Shape this slide</h2>
          <p class="ai-prompt-description" id="ai-prompt-description">Choose a mode and describe the result.</p>
        </div>
        <div class="ai-prompt-hero-art" aria-hidden="true">
          <svg viewBox="0 0 172 112" fill="none">
            <rect class="ai-art-frame" x="7" y="12" width="106" height="88" rx="13"/>
            <rect class="ai-art-card" x="18" y="23" width="84" height="66" rx="7"/>
            <rect class="ai-art-line" x="28" y="33" width="35" height="5" rx="2.5"/>
            <rect class="ai-art-accent" x="28" y="45" width="23" height="30" rx="4"/>
            <rect class="ai-art-line" x="57" y="46" width="34" height="4" rx="2"/>
            <rect class="ai-art-line" x="57" y="56" width="27" height="4" rx="2"/>
            <rect class="ai-art-line" x="57" y="66" width="31" height="4" rx="2"/>
            <path class="ai-art-path" d="M111 49h17m-6-6 6 6-6 6"/>
            <circle class="ai-art-orbit" cx="143" cy="31" r="20"/>
            <path class="ai-art-spark" d="m143 18 3.5 9.5L156 31l-9.5 3.5L143 44l-3.5-9.5L130 31l9.5-3.5L143 18Z"/>
            <rect class="ai-art-tag" x="119" y="72" width="45" height="22" rx="8"/>
            <path class="ai-art-tag-mark" d="M131 83h21m-5-5 5 5-5 5"/>
          </svg>
        </div>
        <button class="ai-prompt-close" type="button" data-close aria-label="Close dialog" title="Close">×</button>
      </header>

      <div class="ai-prompt-step-indicator" aria-label="Workflow steps">
        <span class="ai-prompt-step is-active" data-step="configure"><b>1</b> Prompt</span>
        <span class="ai-prompt-step-divider"></span>
        <span class="ai-prompt-step" data-step="response"><b>2</b> Response</span>
      </div>

      <section class="ai-prompt-screen ai-prompt-config-screen" data-screen="configure">
        <div class="ai-prompt-dialog-body">
          <p class="ai-prompt-context" id="ai-prompt-context"></p>

          <fieldset class="ai-prompt-operation">
            <legend>Choose a mode</legend>
            <div class="ai-prompt-operation-options">
              <label class="ai-prompt-operation-card">
                <input type="radio" name="ai-operation" value="modify" checked>
                <span class="ai-prompt-operation-art" aria-hidden="true">
                  <svg viewBox="0 0 40 40" fill="none">
                    <rect x="7" y="7" width="26" height="26" rx="6"/>
                    <path d="M13 15h13M13 20h8"/>
                    <path d="m22 27 7-7 3 3-7 7-4 1 1-4Z"/>
                  </svg>
                </span>
                <span class="ai-prompt-operation-card-content">
                  <span class="ai-prompt-operation-title">Edit in place</span>
                  <span class="ai-prompt-operation-description">Keep the slide. Make targeted changes.</span>
                </span>
                <span class="ai-prompt-operation-check" aria-hidden="true">✓</span>
              </label>
              <label class="ai-prompt-operation-card">
                <input type="radio" name="ai-operation" value="replace">
                <span class="ai-prompt-operation-art" aria-hidden="true">
                  <svg viewBox="0 0 40 40" fill="none">
                    <rect x="8" y="9" width="21" height="23" rx="5"/>
                    <path d="M14 15h9M14 20h7"/>
                    <path d="M25 7h3a4 4 0 0 1 4 4v3m-4-3 4 3 3-4"/>
                    <path d="M29 24h4m-2-2v4"/>
                  </svg>
                </span>
                <span class="ai-prompt-operation-card-content">
                  <span class="ai-prompt-operation-title">Rebuild from scratch</span>
                  <span class="ai-prompt-operation-description">Create a new composition in the deck's style.</span>
                </span>
                <span class="ai-prompt-operation-check" aria-hidden="true">✓</span>
              </label>
            </div>
          </fieldset>

          <label class="ai-prompt-field ai-prompt-request-field" for="ai-prompt-request">
            <span id="ai-prompt-request-label">Change request</span>
            <textarea id="ai-prompt-request" rows="4" maxlength="8000" required
              placeholder="List the changes you want…"></textarea>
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
              <small id="ai-prompt-reference-description">Borrow the deck's visual style.</small>
            </span>
          </label>
          <p class="ai-prompt-privacy">Nothing changes until you apply.</p>
        </div>

        <footer class="ai-prompt-dialog-footer">
          <p id="ai-prompt-config-status" class="ai-prompt-status" role="status" aria-live="polite"></p>
          <div class="ai-prompt-actions">
            <button class="ai-prompt-button ai-prompt-button-secondary" type="button" data-close>Cancel</button>
            <button class="ai-prompt-button ai-prompt-button-primary" id="ai-prompt-copy" type="submit">Copy prompt</button>
          </div>
        </footer>
      </section>

      <section class="ai-prompt-screen ai-prompt-response-screen" data-screen="response" hidden>
        <div class="ai-prompt-dialog-body">
          <div class="ai-prompt-response-intro">
            <span class="ai-prompt-response-icon" aria-hidden="true">
              <svg viewBox="0 0 40 40" fill="none">
                <rect x="8" y="5" width="20" height="27" rx="4"/>
                <path d="M13 13h10M13 19h8"/>
                <path d="m22 27 4 4 8-10"/>
              </svg>
            </span>
            <div><h3>Prompt ready</h3><p>Send it to your agent, then paste the HTML reply here.</p></div>
          </div>
          <div class="ai-prompt-response-meta">
            <span id="ai-prompt-response-mode"></span>
            <button class="ai-prompt-text-button" type="button" id="ai-prompt-copy-again">Copy prompt</button>
          </div>
          <label class="ai-prompt-field ai-prompt-agent-field" for="ai-prompt-agent-response">
            <span>Complete HTML response</span>
            <textarea id="ai-prompt-agent-response" rows="14" maxlength="1000000" spellcheck="false"
              placeholder="Paste complete HTML here…"></textarea>
          </label>
          <p class="ai-prompt-agent-hint">One complete slide document · up to 1 MB</p>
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
      ? "Paste your agent's HTML reply."
      : "Choose a mode and describe the slide.";
    if (isResponse) responseInput.focus();
    else requestInput.focus();
  }

  function updateOperationUI(): void {
    operation = selectedValue<AiPromptOperation>("ai-operation", "modify");
    requestLabel.textContent = operation === "modify" ? "What should change?" : "New slide brief";
    requestInput.placeholder = operation === "modify"
      ? "Describe the changes, what to keep and what to improve…"
      : "Describe the new slide…";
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
