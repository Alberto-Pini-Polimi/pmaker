import type { DeckManifest } from "../../core/model/deck-manifest";
import { selectSlidesForExport, type ExportScope } from "../../core/use-cases/export-selection";
import { applyTranslations, i18nAttr, i18nText, t } from "../../i18n/i18n";

export type HtmlExportAction = "preview" | "export";

/**
 * Lets the person choose what goes into the exported HTML file: the whole
 * deck, one chapter or a range of slides. The dialog stays open after a
 * preview so the choice can be adjusted before exporting.
 */
export function openHtmlExportDialog(
  host: HTMLElement,
  manifest: DeckManifest,
  currentSlideNumber: number,
  onAction: (action: HtmlExportAction, scope: ExportScope, withNotes: boolean) => void,
  returnFocus?: HTMLElement
): void {
  host.querySelector("dialog.html-export-dialog")?.remove();

  const total = manifest.chapters.reduce((sum, chapter) => sum + chapter.slides.length, 0);
  const chapterOptions = manifest.chapters
    .filter((chapter) => chapter.slides.length > 0)
    .map((chapter) => `<option value="${escapeAttribute(chapter.id)}"></option>`)
    .join("");

  const dialog = document.createElement("dialog");
  dialog.className = "presenter-dialog html-export-dialog";
  dialog.setAttribute("aria-labelledby", "html-export-title");
  dialog.innerHTML = `
    <form method="dialog" class="presenter-dialog-form">
      <header class="dialog-header">
        <div>
          <div class="eyebrow" ${i18nText("SHARE")}></div>
          <h2 id="html-export-title" ${i18nText("Export as HTML")}></h2>
        </div>
        <button type="button" class="dialog-close" ${i18nAttr("aria-label", "Close")}>×</button>
      </header>
      <p class="dialog-description" ${i18nText("One single HTML file that anyone can open in a browser, without PMaker or internet: slides, images, steps and overlays included. Arrow keys, click or swipe to move, F for full screen.")}></p>
      <fieldset class="html-export-scope">
        <legend ${i18nText("What to export")}></legend>
        <label class="html-export-choice">
          <input type="radio" name="html-export-scope" value="all" checked>
          <span ${i18nText("The whole presentation")}></span>
        </label>
        <label class="html-export-choice">
          <input type="radio" name="html-export-scope" value="chapter" ${chapterOptions ? "" : "disabled"}>
          <span ${i18nText("One chapter")}></span>
          <select class="app-settings-select html-export-chapter" ${i18nAttr("aria-label", "Chapter")}>${chapterOptions}</select>
        </label>
        <label class="html-export-choice">
          <input type="radio" name="html-export-scope" value="range" ${total ? "" : "disabled"}>
          <span ${i18nText("Slides")}></span>
          <input class="html-export-number" type="number" name="html-export-from" min="1" max="${total}" value="${Math.max(1, currentSlideNumber)}" ${i18nAttr("aria-label", "First slide")}>
          <span ${i18nText("to")}></span>
          <input class="html-export-number" type="number" name="html-export-to" min="1" max="${total}" value="${total}" ${i18nAttr("aria-label", "Last slide")}>
        </label>
      </fieldset>
      <label class="html-export-choice html-export-notes">
        <input type="checkbox" name="html-export-notes">
        <span><strong ${i18nText("Include my speaker notes")}></strong>
        <small ${i18nText("Anyone who has the file can then read them, with the P key.")}></small></span>
      </label>
      <p class="html-export-summary" aria-live="polite"></p>
      <footer class="dialog-actions">
        <button type="button" class="button button-secondary html-export-preview" ${i18nAttr("title", "Open the exported file in a new tab, without saving it")} ${i18nText("Preview")}></button>
        <button type="submit" class="button button-primary html-export-submit" ${i18nText("Export HTML")}></button>
      </footer>
    </form>
  `;

  const form = dialog.querySelector<HTMLFormElement>("form")!;
  const chapterSelect = dialog.querySelector<HTMLSelectElement>(".html-export-chapter")!;
  const fromInput = dialog.querySelector<HTMLInputElement>('input[name="html-export-from"]')!;
  const toInput = dialog.querySelector<HTMLInputElement>('input[name="html-export-to"]')!;
  const summary = dialog.querySelector<HTMLElement>(".html-export-summary")!;
  const submitButton = dialog.querySelector<HTMLButtonElement>(".html-export-submit")!;
  const previewButton = dialog.querySelector<HTMLButtonElement>(".html-export-preview")!;
  const notesInput = dialog.querySelector<HTMLInputElement>('input[name="html-export-notes"]')!;
  let exportRequested = false;

  const chapters = manifest.chapters.filter((chapter) => chapter.slides.length > 0);
  chapterSelect.querySelectorAll("option").forEach((option, index) => {
    option.textContent = chapters[index]?.title ?? "";
  });

  const readScope = (): ExportScope => {
    const kind = dialog.querySelector<HTMLInputElement>('input[name="html-export-scope"]:checked')?.value;
    if (kind === "chapter") return { kind: "chapter", chapterId: chapterSelect.value };
    if (kind === "range") {
      return { kind: "range", from: Number(fromInput.value), to: Number(toInput.value) };
    }
    return { kind: "all" };
  };

  const selectScope = (kind: string): void => {
    const radio = dialog.querySelector<HTMLInputElement>(`input[name="html-export-scope"][value="${kind}"]`);
    if (radio && !radio.disabled) radio.checked = true;
    refresh();
  };

  const refresh = (): void => {
    const count = selectSlidesForExport(manifest, readScope()).length;
    summary.textContent = count === 1
      ? t("1 slide will be exported.")
      : t("{count} slides will be exported.", { count });
    submitButton.disabled = count === 0;
    previewButton.disabled = count === 0;
  };

  dialog.querySelectorAll('input[name="html-export-scope"]').forEach((input) => {
    input.addEventListener("change", refresh);
  });
  chapterSelect.addEventListener("change", () => selectScope("chapter"));
  chapterSelect.addEventListener("focus", () => selectScope("chapter"));
  for (const input of [fromInput, toInput]) {
    input.addEventListener("input", () => selectScope("range"));
    input.addEventListener("focus", () => selectScope("range"));
  }

  previewButton.addEventListener("click", () => onAction("preview", readScope(), notesInput.checked));
  form.addEventListener("submit", () => {
    exportRequested = true;
  });
  dialog.querySelector<HTMLButtonElement>(".dialog-close")!
    .addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    const scope = readScope();
    dialog.remove();
    if (exportRequested) onAction("export", scope, notesInput.checked);
    else returnFocus?.focus({ preventScroll: true });
  });

  applyTranslations(dialog);
  refresh();
  host.append(dialog);
  dialog.showModal();
  submitButton.focus();
}

function escapeAttribute(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}
