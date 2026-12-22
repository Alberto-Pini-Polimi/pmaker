import { applyTranslations, i18nAttr, i18nText, t } from "../../i18n/i18n";
import {
  CLAUDE_MODELS,
  SUBSCRIPTION_AVAILABLE,
  type AiConnection,
  type AiConnectionMode,
  type AiConnectionSettings
} from "./ai-connection";

/** Human text for the connection state, shared with the header pill. */
export function describeAiConnection(connection: AiConnection): string {
  const { state, detail, mode } = connection.getState();
  if (state === "off") return t("Not connected: the AI prompt is copied and pasted.");
  if (state === "checking") return t("Checking the connection…");
  if (state === "connected") {
    return mode === "subscription"
      ? t("Connected to your Claude subscription through Claude Code{version}.", { version: detail ? ` (${detail})` : "" })
      : t("Connected to the Claude API with your key.");
  }
  switch (detail) {
    case "bridge-missing": return t("The local connection is not running. Start PMaker with npm run dev on this computer.");
    case "claude-missing": return t("Claude Code was not found on this computer. Install it, sign in once, then test again.");
    case "path-invalid": return t("This path does not point to the claude program.");
    case "key-missing": return t("Enter your API key.");
    case "key-invalid": return t("The API key was refused.");
    case "model-missing": return t("This model is not available with this key.");
    default: return t("Claude could not be reached. Check your connection and try again.");
  }
}

/**
 * Small dialog behind the "Connect Claude" pill: subscription through
 * Claude Code on this computer, or an API key, or no connection.
 */
export function openAiConnectDialog(host: HTMLElement, connection: AiConnection, returnFocus?: HTMLElement): void {
  host.querySelector("dialog.ai-connect-dialog")?.remove();
  const settings = connection.getSettings();

  const dialog = document.createElement("dialog");
  dialog.className = "presenter-dialog ai-connect-dialog";
  dialog.setAttribute("aria-labelledby", "ai-connect-title");
  dialog.innerHTML = `
    <form method="dialog" class="presenter-dialog-form">
      <header class="dialog-header">
        <div>
          <div class="eyebrow" ${i18nText("AI")}></div>
          <h2 id="ai-connect-title" ${i18nText("Connect Claude")}></h2>
        </div>
        <button type="button" class="dialog-close" ${i18nAttr("aria-label", "Close")}>×</button>
      </header>
      <p class="dialog-description" ${i18nText("Generate and modify slides in one click, without copying and pasting. Copy and paste stays available.")}></p>
      <div class="ai-connect-modes" role="radiogroup">
        ${SUBSCRIPTION_AVAILABLE ? `<label class="html-export-choice ai-connect-choice">
          <input type="radio" name="ai-connect-mode" value="subscription">
          <span><strong ${i18nText("My Claude subscription")}></strong>
          <small ${i18nText("Through Claude Code on this computer. No API key, uses your plan's limits.")}></small></span>
        </label>` : ""}
        <label class="html-export-choice ai-connect-choice">
          <input type="radio" name="ai-connect-mode" value="api-key">
          <span><strong ${i18nText("API key")}></strong>
          <small ${i18nText("Paid per use on platform.claude.com. The key goes only to Anthropic.")}></small></span>
        </label>
        <label class="html-export-choice ai-connect-choice">
          <input type="radio" name="ai-connect-mode" value="off">
          <span><strong ${i18nText("No connection")}></strong>
          <small ${i18nText("Copy the prompt to the AI of your choice and paste its answer.")}></small></span>
        </label>
      </div>
      <div class="ai-connect-fields" data-for="subscription">
        <label class="new-presentation-field">
          <span ${i18nText("Path to Claude Code (optional)")}></span>
          <input class="dialog-name-input" name="ai-claude-path" type="text" autocomplete="off" spellcheck="false" ${i18nAttr("placeholder", "Found automatically")}>
        </label>
      </div>
      <div class="ai-connect-fields" data-for="api-key">
        <label class="new-presentation-field">
          <span ${i18nText("Anthropic API key")}></span>
          <input class="dialog-name-input" name="ai-api-key" type="password" autocomplete="off" spellcheck="false" placeholder="sk-ant-…">
        </label>
        <label class="ai-connect-remember">
          <input type="checkbox" name="ai-remember-key">
          <span ${i18nText("Remember the key on this computer")}></span>
        </label>
      </div>
      <div class="ai-connect-fields ai-connect-model" data-for="model">
        <label class="new-presentation-field">
          <span ${i18nText("Model")}></span>
          <select class="app-settings-select" name="ai-model">
            ${CLAUDE_MODELS.map((model) => `<option value="${model.id}">${model.label}</option>`).join("")}
          </select>
        </label>
      </div>
      <p class="ai-connect-status" role="status" aria-live="polite"></p>
      <footer class="dialog-actions">
        <button type="button" class="button button-secondary ai-connect-test" ${i18nText("Test connection")}></button>
        <button type="submit" class="button button-primary" ${i18nText("Done")}></button>
      </footer>
    </form>
  `;

  const form = dialog.querySelector<HTMLFormElement>("form")!;
  const pathInput = form.elements.namedItem("ai-claude-path") as HTMLInputElement;
  const keyInput = form.elements.namedItem("ai-api-key") as HTMLInputElement;
  const rememberInput = form.elements.namedItem("ai-remember-key") as HTMLInputElement;
  const modelSelect = form.elements.namedItem("ai-model") as HTMLSelectElement;
  const status = dialog.querySelector<HTMLElement>(".ai-connect-status")!;
  const testButton = dialog.querySelector<HTMLButtonElement>(".ai-connect-test")!;

  pathInput.value = settings.claudePath;
  keyInput.placeholder = connection.hasApiKey() ? t("Key saved for this session · type to replace") : "sk-ant-…";
  rememberInput.checked = settings.rememberKey;
  modelSelect.value = settings.model;
  dialog.querySelectorAll<HTMLInputElement>('input[name="ai-connect-mode"]').forEach((input) => {
    input.checked = input.value === settings.mode;
  });

  const readMode = (): AiConnectionMode =>
    (dialog.querySelector<HTMLInputElement>('input[name="ai-connect-mode"]:checked')?.value as AiConnectionMode | undefined) ?? "off";

  const syncFields = (): void => {
    const mode = readMode();
    dialog.querySelectorAll<HTMLElement>(".ai-connect-fields").forEach((element) => {
      const target = element.dataset.for;
      element.hidden = target === "model" ? mode === "off" : target !== mode;
    });
  };

  const commit = (): void => {
    const next: AiConnectionSettings = {
      ...settings,
      mode: readMode(),
      model: modelSelect.value,
      claudePath: pathInput.value.trim(),
      rememberKey: rememberInput.checked
    };
    connection.update(next, keyInput.value ? keyInput.value : undefined);
  };

  const unsubscribe = connection.onChange(() => {
    status.textContent = describeAiConnection(connection);
    status.dataset.state = connection.getState().state;
  });

  dialog.querySelectorAll('input[name="ai-connect-mode"]').forEach((input) => input.addEventListener("change", () => {
    syncFields();
    status.textContent = "";
  }));
  testButton.addEventListener("click", () => {
    commit();
    void connection.check();
  });
  form.addEventListener("submit", () => {
    commit();
    void connection.check();
  });
  dialog.querySelector<HTMLButtonElement>(".dialog-close")!.addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    unsubscribe();
    dialog.remove();
    returnFocus?.focus({ preventScroll: true });
  });

  applyTranslations(dialog);
  syncFields();
  const current = connection.getState();
  if (current.state !== "off") {
    status.textContent = describeAiConnection(connection);
    status.dataset.state = current.state;
  }
  host.append(dialog);
  dialog.showModal();
}
