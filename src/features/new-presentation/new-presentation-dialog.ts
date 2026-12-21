import { applyTranslations, i18nAttr, i18nText } from "../../i18n/i18n";

/**
 * Asks for the title of a blank presentation. The title is optional: it can
 * be changed later from the header, so starting from scratch stays one click
 * plus Enter.
 */
export function openNewPresentationDialog(
  host: HTMLElement,
  onCreate: (title: string) => void,
  returnFocus?: HTMLElement
): void {
  host.querySelector("dialog.new-presentation-dialog")?.remove();

  const dialog = document.createElement("dialog");
  dialog.className = "presenter-dialog new-presentation-dialog";
  dialog.setAttribute("aria-labelledby", "new-presentation-title");
  dialog.innerHTML = `
    <form method="dialog" class="presenter-dialog-form">
      <header class="dialog-header">
        <div>
          <div class="eyebrow" ${i18nText("FROM SCRATCH")}></div>
          <h2 id="new-presentation-title" ${i18nText("New presentation")}></h2>
        </div>
        <button type="button" class="dialog-close" ${i18nAttr("aria-label", "Close")}>×</button>
      </header>
      <p class="dialog-description" ${i18nText("PMaker creates a first chapter with one slide. Build the structure first, then the content of each slide, and finish with the design.")}></p>
      <label class="new-presentation-field" for="new-presentation-name">
        <span ${i18nText("Presentation title")}></span>
        <input id="new-presentation-name" class="dialog-name-input" type="text" maxlength="120" autocomplete="off" ${i18nAttr("placeholder", "Untitled presentation")}>
      </label>
      <footer class="dialog-actions">
        <button type="button" class="button button-secondary dialog-cancel" ${i18nText("Cancel")}></button>
        <button type="submit" class="button button-primary" value="create" ${i18nText("Create presentation")}></button>
      </footer>
    </form>
  `;

  const form = dialog.querySelector<HTMLFormElement>("form")!;
  const input = dialog.querySelector<HTMLInputElement>("#new-presentation-name")!;
  let created = false;

  form.addEventListener("submit", () => {
    created = true;
  });
  dialog.querySelector<HTMLButtonElement>(".dialog-close")!
    .addEventListener("click", () => dialog.close());
  dialog.querySelector<HTMLButtonElement>(".dialog-cancel")!
    .addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    dialog.remove();
    if (created) onCreate(input.value.trim());
    else returnFocus?.focus({ preventScroll: true });
  });

  applyTranslations(dialog);
  host.append(dialog);
  dialog.showModal();
  input.focus();
}
