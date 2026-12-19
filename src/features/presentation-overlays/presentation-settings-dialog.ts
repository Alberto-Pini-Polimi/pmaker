import {
  createDefaultPresentationSettings,
  type PresentationSettings,
  type SlideCounterOverlay
} from "../../core/model/deck-manifest";

export interface PresentationSettingsDialogActions {
  onSave(settings: PresentationSettings): void;
  onEditPosition(settings: PresentationSettings): void;
}

export function openPresentationSettingsDialog(
  current: PresentationSettings,
  actions: PresentationSettingsDialogActions
): void {
  const settings = cloneSettings(current);
  let counter = settings.overlays.find(
    (overlay): overlay is SlideCounterOverlay => overlay.type === "slide-counter"
  );
  if (!counter) {
    const defaultCounter = createDefaultPresentationSettings().overlays[0];
    settings.overlays.push(defaultCounter);
    counter = defaultCounter;
  }

  const dialog = document.createElement("dialog");
  dialog.className = "presenter-dialog presentation-settings-dialog";
  dialog.innerHTML = `
    <form method="dialog" class="presenter-dialog-form presentation-settings-form">
      <header class="dialog-header">
        <div>
          <div class="eyebrow">PRESENTATION SETTINGS</div>
          <h2>Slide indicator</h2>
        </div>
        <button type="button" class="dialog-close" aria-label="Close">×</button>
      </header>
      <p class="dialog-description">
        Configure the document-level slide counter. Its position is shared by every slide
        and can be adjusted directly on the preview.
      </p>

      <label class="overlay-setting-toggle">
        <input id="overlay-enabled" type="checkbox">
        <span>
          <strong>Show slide indicator</strong>
          <small>Display the current slide number during preview and presentation.</small>
        </span>
      </label>

      <section class="overlay-settings-section">
        <h3>Content</h3>
        <div class="overlay-settings-grid">
          <label class="overlay-setting-field">
            <span>Format</span>
            <select id="overlay-format">
              <option value="current-total">03 / 18 · Current and total</option>
              <option value="current">03 · Current only</option>
            </select>
          </label>
          <label class="overlay-setting-field">
            <span>Alignment</span>
            <select id="overlay-align">
              <option value="left">Left</option>
              <option value="center">Center</option>
              <option value="right">Right</option>
            </select>
          </label>
        </div>
      </section>

      <section class="overlay-settings-section">
        <h3>Appearance</h3>
        <div class="overlay-settings-grid">
          <label class="overlay-setting-field">
            <span>Font size</span>
            <input id="overlay-font-size" type="number" min="6" max="128" step="1">
          </label>
          <label class="overlay-setting-field">
            <span>Font weight</span>
            <select id="overlay-font-weight">
              <option value="400">Regular</option>
              <option value="500">Medium</option>
              <option value="600">Semibold</option>
              <option value="700">Bold</option>
            </select>
          </label>
          <label class="overlay-setting-field">
            <span>Font family</span>
            <select id="overlay-font-family">
              <option value="system">System</option>
              <option value="serif">Serif</option>
              <option value="monospace">Monospace</option>
            </select>
          </label>
          <label class="overlay-setting-field">
            <span>Corner radius</span>
            <input id="overlay-radius" type="number" min="0" max="128" step="1">
          </label>
          <label class="overlay-setting-field">
            <span>Inner padding</span>
            <input id="overlay-padding" type="number" min="0" max="48" step="1">
          </label>
          <label class="overlay-setting-field">
            <span>Safe-area margin</span>
            <input id="overlay-safe-margin" type="number" min="0" max="256" step="1">
          </label>
          <label class="overlay-setting-field overlay-color-field">
            <span>Text color</span>
            <input id="overlay-text-color" type="color">
          </label>
          <label class="overlay-setting-field overlay-color-field">
            <span>Background</span>
            <input id="overlay-background" type="color">
          </label>
          <label class="overlay-setting-field overlay-color-field">
            <span>Border</span>
            <input id="overlay-border" type="color">
          </label>
          <label class="overlay-setting-field">
            <span>Border width</span>
            <input id="overlay-border-width" type="number" min="0" max="8" step="1">
          </label>
          <label class="overlay-setting-field overlay-range-field">
            <span>Background opacity <output id="overlay-opacity-value"></output></span>
            <input id="overlay-opacity" type="range" min="0" max="1" step="0.05">
          </label>
        </div>
        <label class="overlay-setting-toggle overlay-setting-shadow">
          <input id="overlay-shadow" type="checkbox">
          <span>
            <strong>Subtle shadow</strong>
            <small>Add depth when the indicator sits over busy slide backgrounds.</small>
          </span>
        </label>
      </section>

      <footer class="dialog-actions overlay-settings-actions">
        <button type="button" class="button button-secondary overlay-edit-position">Adjust position on slide</button>
        <span class="overlay-settings-spacer"></span>
        <button type="button" class="button button-secondary dialog-cancel">Cancel</button>
        <button type="submit" class="button button-primary">Save settings</button>
      </footer>
    </form>
  `;

  const form = dialog.querySelector<HTMLFormElement>("form")!;
  const closeButton = dialog.querySelector<HTMLButtonElement>(".dialog-close")!;
  const cancelButton = dialog.querySelector<HTMLButtonElement>(".dialog-cancel")!;
  const editButton = dialog.querySelector<HTMLButtonElement>(".overlay-edit-position")!;
  const field = <T extends HTMLElement>(id: string): T =>
    dialog.querySelector<T>(`#${id}`)!;

  const enabled = field<HTMLInputElement>("overlay-enabled");
  const format = field<HTMLSelectElement>("overlay-format");
  const align = field<HTMLSelectElement>("overlay-align");
  const fontSize = field<HTMLInputElement>("overlay-font-size");
  const fontWeight = field<HTMLSelectElement>("overlay-font-weight");
  const fontFamily = field<HTMLSelectElement>("overlay-font-family");
  const radius = field<HTMLInputElement>("overlay-radius");
  const padding = field<HTMLInputElement>("overlay-padding");
  const safeMargin = field<HTMLInputElement>("overlay-safe-margin");
  const textColor = field<HTMLInputElement>("overlay-text-color");
  const background = field<HTMLInputElement>("overlay-background");
  const border = field<HTMLInputElement>("overlay-border");
  const borderWidth = field<HTMLInputElement>("overlay-border-width");
  const opacity = field<HTMLInputElement>("overlay-opacity");
  const opacityValue = field<HTMLOutputElement>("overlay-opacity-value");
  const shadow = field<HTMLInputElement>("overlay-shadow");

  enabled.checked = counter.enabled;
  format.value = counter.format;
  align.value = counter.style.textAlign;
  fontSize.value = String(counter.style.fontSize);
  fontWeight.value = String(counter.style.fontWeight);
  fontFamily.value = counter.style.fontFamily;
  radius.value = String(counter.style.borderRadius);
  padding.value = String(counter.style.padding);
  safeMargin.value = String(counter.safeMargin);
  textColor.value = counter.style.textColor;
  background.value = counter.style.backgroundColor;
  border.value = counter.style.borderColor;
  borderWidth.value = String(counter.style.borderWidth);
  opacity.value = String(counter.style.backgroundOpacity);
  shadow.checked = counter.style.shadow;
  updateOpacityLabel();

  function updateOpacityLabel(): void {
    opacityValue.value = `${Math.round(Number(opacity.value) * 100)}%`;
    opacityValue.textContent = opacityValue.value;
  }

  function updateDraft(): void {
    counter!.enabled = enabled.checked;
    counter!.format = format.value === "current" ? "current" : "current-total";
    counter!.style.textAlign = align.value as SlideCounterOverlay["style"]["textAlign"];
    counter!.style.fontSize = clampNumber(fontSize.value, 6, 128, counter!.style.fontSize);
    counter!.style.fontWeight = Number(fontWeight.value) as SlideCounterOverlay["style"]["fontWeight"];
    counter!.style.fontFamily = fontFamily.value as SlideCounterOverlay["style"]["fontFamily"];
    counter!.style.borderRadius = clampNumber(radius.value, 0, 128, counter!.style.borderRadius);
    counter!.style.padding = clampNumber(padding.value, 0, 48, counter!.style.padding);
    counter!.safeMargin = clampNumber(safeMargin.value, 0, 256, counter!.safeMargin);
    counter!.style.textColor = textColor.value;
    counter!.style.backgroundColor = background.value;
    counter!.style.borderColor = border.value;
    counter!.style.borderWidth = clampNumber(borderWidth.value, 0, 8, counter!.style.borderWidth);
    counter!.style.backgroundOpacity = clampNumber(opacity.value, 0, 1, counter!.style.backgroundOpacity);
    counter!.style.shadow = shadow.checked;
  }

  opacity.addEventListener("input", updateOpacityLabel);
  closeButton.addEventListener("click", close);
  cancelButton.addEventListener("click", close);
  editButton.addEventListener("click", () => {
    updateDraft();
    actions.onEditPosition(settings);
    close();
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    updateDraft();
    actions.onSave(settings);
    close();
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) close();
  });

  function close(): void {
    dialog.close();
    dialog.remove();
  }

  document.body.append(dialog);
  dialog.showModal();
}

function cloneSettings(settings: PresentationSettings): PresentationSettings {
  return {
    overlays: settings.overlays.map((overlay) => ({
      ...overlay,
      bounds: { ...overlay.bounds },
      style: { ...overlay.style }
    }))
  };
}

function clampNumber(value: string, min: number, max: number, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : fallback;
}
