import type { Presenter } from "../../core/model/deck-manifest";
import { applyTranslations, i18nAttr, i18nText, t } from "../../i18n/i18n";

export function openPresenterManager(
  presenters: Presenter[],
  onSave: (presenters: Presenter[]) => void
): void {
  const dialog = document.createElement("dialog");
  dialog.className = "presenter-dialog";
  dialog.innerHTML = `
    <form method="dialog" class="presenter-dialog-form">
      <header class="dialog-header">
        <div>
          <div class="eyebrow" ${i18nText("DECK SETTINGS")}></div>
          <h2 ${i18nText("Presenters")}></h2>
        </div>
        <button type="button" class="dialog-close" ${i18nAttr("aria-label", "Close")}>×</button>
      </header>
      <p class="dialog-description" ${i18nText("Manage the people presenting this deck. Assign them to individual slides or apply a default to an entire chapter.")}></p>
      <div class="presenter-manager-list"></div>
      <button type="button" class="dialog-add-presenter" ${i18nText("+ Add presenter")}></button>
      <footer class="dialog-actions">
        <button type="button" class="button button-secondary dialog-cancel" ${i18nText("Cancel")}></button>
        <button type="submit" class="button button-primary" ${i18nText("Save presenters")}></button>
      </footer>
    </form>
  `;

  applyTranslations(dialog);
  const form = dialog.querySelector<HTMLFormElement>("form")!;
  const list = dialog.querySelector<HTMLElement>(".presenter-manager-list")!;
  const addButton = dialog.querySelector<HTMLButtonElement>(".dialog-add-presenter")!;
  const closeButton = dialog.querySelector<HTMLButtonElement>(".dialog-close")!;
  const cancelButton = dialog.querySelector<HTMLButtonElement>(".dialog-cancel")!;
  const working = presenters.map((presenter) => ({ ...presenter }));

  const render = (): void => {
    list.replaceChildren();

    if (working.length === 0) {
      const empty = document.createElement("p");
      empty.className = "dialog-empty";
      empty.textContent = t("No presenters yet. Add the first one.");
      list.append(empty);
    }

    working.forEach((presenter, index) => {
      const row = document.createElement("div");
      row.className = "presenter-editor-row";

      const color = document.createElement("input");
      color.type = "color";
      color.value = presenter.color;
      color.title = t("Presenter color");
      color.addEventListener("input", () => {
        presenter.color = color.value;
      });

      const name = document.createElement("input");
      name.type = "text";
      name.className = "dialog-name-input";
      name.placeholder = t("Presenter name");
      name.value = presenter.name;
      name.maxLength = 60;
      name.addEventListener("input", () => {
        presenter.name = name.value;
      });

      const icon = document.createElement("input");
      icon.type = "text";
      icon.className = "dialog-icon-input";
      icon.placeholder = t("Icon");
      icon.title = t("Optional emoji or short icon");
      icon.value = presenter.icon ?? "";
      icon.maxLength = 4;
      icon.addEventListener("input", () => {
        presenter.icon = icon.value || undefined;
      });

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "row-icon-button danger-action";
      remove.textContent = "×";
      remove.title = t("Remove presenter");
      remove.addEventListener("click", () => {
        working.splice(index, 1);
        render();
      });

      row.append(color, name, icon, remove);
      list.append(row);
    });
  };

  const close = (): void => {
    dialog.close();
    dialog.remove();
  };

  addButton.addEventListener("click", () => {
    working.push({
      id: `presenter-${crypto.randomUUID()}`,
      name: "",
      color: "#635bdb"
    });
    render();
    list.querySelector<HTMLInputElement>(".presenter-editor-row:last-child .dialog-name-input")?.focus();
  });

  closeButton.addEventListener("click", close);
  cancelButton.addEventListener("click", close);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const cleaned = working
      .map((presenter) => ({ ...presenter, name: presenter.name.trim() }))
      .filter((presenter) => presenter.name.length > 0);

    const ids = new Set(cleaned.map((presenter) => presenter.id));
    if (ids.size !== cleaned.length) return;

    onSave(cleaned);
    close();
  });

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) close();
  });

  document.body.append(dialog);
  render();
  dialog.showModal();
}
