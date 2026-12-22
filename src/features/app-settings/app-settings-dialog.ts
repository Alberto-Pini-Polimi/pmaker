import {
  SUPPORTED_LANGUAGES,
  applyTranslations,
  getLanguage,
  i18nAttr,
  i18nText,
  setLanguage,
  type Language
} from "../../i18n/i18n";
import { i18nCredits } from "./credits";
import type { AppearanceController, ThemePreference } from "./appearance";

/**
 * Application settings: preferences of the person using PMaker (language,
 * appearance). They are stored in the browser, not in the .pmaker document.
 * When a presentation is open, its own language is shown in a separate
 * section and saved in the document.
 * Document-level options such as overlays live in their own sidebar.
 */
export interface PresentationLanguageSetting {
  /** Current presentation language, undefined when not chosen. */
  language?: string;
  onChange(language: string | undefined): void;
}

export function openAppSettingsDialog(
  host: HTMLElement,
  appearance: AppearanceController,
  returnFocus?: HTMLElement,
  presentation?: PresentationLanguageSetting
): void {
  host.querySelector("dialog.app-settings-dialog")?.remove();

  const dialog = document.createElement("dialog");
  dialog.className = "presenter-dialog app-settings-dialog";
  dialog.setAttribute("aria-labelledby", "app-settings-title");

  const languageOptions = SUPPORTED_LANGUAGES
    .map((language) => `<option value="${language.id}" lang="${language.id}">${language.label}</option>`)
    .join("");

  const themes: Array<{ id: ThemePreference; key: "Light" | "Dark" | "System" }> = [
    { id: "light", key: "Light" },
    { id: "dark", key: "Dark" },
    { id: "system", key: "System" }
  ];
  const themeOptions = themes.map((theme) => `
    <label class="app-settings-choice">
      <input type="radio" name="app-theme" value="${theme.id}">
      <span ${i18nText(theme.key)}></span>
    </label>`).join("");

  dialog.innerHTML = `
    <form method="dialog" class="presenter-dialog-form">
      <header class="dialog-header">
        <div>
          <div class="eyebrow" ${i18nText("PMAKER")}></div>
          <h2 id="app-settings-title" ${i18nText("Settings")}></h2>
        </div>
        <button type="button" class="dialog-close" ${i18nAttr("aria-label", "Close")}>×</button>
      </header>
      <p class="dialog-description" ${i18nText("These preferences apply to the application on this computer. They are not saved in your presentations.")}></p>
      <div class="app-settings-list">
        <label class="app-settings-row" for="app-settings-language">
          <span class="app-settings-copy">
            <strong ${i18nText("Language")}></strong>
            <small ${i18nText("Language of the PMaker interface.")}></small>
          </span>
          <select id="app-settings-language" class="app-settings-select">${languageOptions}</select>
        </label>
        <div class="app-settings-row" role="radiogroup" aria-labelledby="app-settings-theme-label">
          <span class="app-settings-copy">
            <strong id="app-settings-theme-label" ${i18nText("Appearance")}></strong>
            <small ${i18nText("Light or dark mode. System follows your computer.")}></small>
          </span>
          <div class="app-settings-segmented">${themeOptions}</div>
        </div>
      </div>
      ${presentation ? `
      <h3 class="app-settings-section" ${i18nText("This presentation")}></h3>
      <div class="app-settings-list">
        <label class="app-settings-row" for="app-settings-deck-language">
          <span class="app-settings-copy">
            <strong ${i18nText("Presentation language")}></strong>
            <small ${i18nText("Language of the slides, used by the AI and the HTML export. Saved in the .pmaker file, independent from the interface language.")}></small>
          </span>
          <select id="app-settings-deck-language" class="app-settings-select">
            <option value="" ${i18nText("Not set")}></option>
            ${languageOptions}
          </select>
        </label>
      </div>` : ""}
      <p class="app-credits">PMaker — ${i18nCredits()}</p>
      <footer class="dialog-actions">
        <button type="submit" class="button button-primary" ${i18nText("Done")}></button>
      </footer>
    </form>
  `;

  const languageSelect = dialog.querySelector<HTMLSelectElement>("#app-settings-language")!;
  languageSelect.value = getLanguage();
  languageSelect.addEventListener("change", () => {
    setLanguage(languageSelect.value as Language);
    applyTranslations(dialog);
  });

  const deckLanguageSelect = dialog.querySelector<HTMLSelectElement>("#app-settings-deck-language");
  if (deckLanguageSelect && presentation) {
    const current = (presentation.language ?? "").slice(0, 2).toLowerCase();
    if (current && !SUPPORTED_LANGUAGES.some((language) => language.id === current)) {
      const option = document.createElement("option");
      option.value = presentation.language!;
      option.textContent = presentation.language!;
      deckLanguageSelect.append(option);
      deckLanguageSelect.value = presentation.language!;
    } else {
      deckLanguageSelect.value = current;
    }
    deckLanguageSelect.addEventListener("change", () => {
      presentation.onChange(deckLanguageSelect.value || undefined);
    });
  }

  dialog.querySelectorAll<HTMLInputElement>('input[name="app-theme"]').forEach((input) => {
    input.checked = input.value === appearance.getPreference();
    input.addEventListener("change", () => {
      if (input.checked) appearance.setPreference(input.value as ThemePreference);
    });
  });

  dialog.querySelector<HTMLButtonElement>(".dialog-close")!
    .addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    dialog.remove();
    returnFocus?.focus({ preventScroll: true });
  });

  applyTranslations(dialog);
  host.append(dialog);
  dialog.showModal();
  languageSelect.focus();
}
