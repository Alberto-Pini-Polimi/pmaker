import {
  createDefaultPresentationSettings,
  type PresentationSettings,
  type SlideCounterOverlay,
  type SlideCounterOverlayStyle
} from "../../core/model/deck-manifest";

export interface PresentationSettingsSidebarActions {
  onChange(settings: PresentationSettings): void;
  onContentChange?(): void;
}

interface StylePreset {
  id: string;
  name: string;
  description: string;
  style: SlideCounterOverlayStyle;
}

const PRESETS: StylePreset[] = [
  {
    id: "minimal",
    name: "Minimal",
    description: "Large number, quiet total",
    style: {
      fontFamily: "system", fontSize: 26, fontWeight: 700, textAlign: "center",
      textColor: "#303640", backgroundColor: "#FFFFFF", backgroundOpacity: 0,
      borderColor: "#FFFFFF", borderWidth: 0, borderRadius: 0, padding: 0, shadow: false
    }
  },
  {
    id: "dark",
    name: "Dark pill",
    description: "A compact, high-contrast capsule",
    style: {
      fontFamily: "system", fontSize: 18, fontWeight: 600, textAlign: "center",
      textColor: "#F8FAFC", backgroundColor: "#171D28", backgroundOpacity: 0.94,
      borderColor: "#171D28", borderWidth: 0, borderRadius: 18, padding: 8, shadow: true
    }
  },
  {
    id: "paper",
    name: "Paper",
    description: "Light surface with a fine border",
    style: {
      fontFamily: "system", fontSize: 18, fontWeight: 600, textAlign: "center",
      textColor: "#252B34", backgroundColor: "#FAFBFC", backgroundOpacity: 0.97,
      borderColor: "#DCE1E8", borderWidth: 1, borderRadius: 8, padding: 8, shadow: false
    }
  }
];

const POSITIONS = [
  { id: "top-left", label: "Top left", row: 0, column: 0 },
  { id: "top-center", label: "Top center", row: 0, column: 1 },
  { id: "top-right", label: "Top right", row: 0, column: 2 },
  { id: "middle-left", label: "Middle left", row: 1, column: 0 },
  { id: "middle-right", label: "Middle right", row: 1, column: 2 },
  { id: "bottom-left", label: "Bottom left", row: 2, column: 0 },
  { id: "bottom-center", label: "Bottom center", row: 2, column: 1 },
  { id: "bottom-right", label: "Bottom right", row: 2, column: 2 }
] as const;

export interface PresentationSettingsSidebarHandle {
  destroy(): void;
}

export function mountPresentationSettingsSidebar(
  container: HTMLElement,
  current: PresentationSettings,
  actions: PresentationSettingsSidebarActions
): PresentationSettingsSidebarHandle {
  const settings = cloneSettings(current);
  let counter = settings.overlays.find(
    (overlay): overlay is SlideCounterOverlay => overlay.type === "slide-counter"
  );
  if (!counter) {
    counter = createDefaultPresentationSettings().overlays[0] as SlideCounterOverlay;
    settings.overlays.push(counter);
  }

  container.innerHTML = [
    '<div class="presentation-settings-intro">',
    '  <span class="settings-eyebrow">DOCUMENT UI</span>',
    '  <h2>Slide indicator</h2>',
    '  <p>A small detail shared by every slide.</p>',
    '</div>',
    '<section class="settings-section settings-counter-section">',
    '  <label class="settings-switch-row"><span>Show slide indicator</span><input id="overlay-enabled" type="checkbox"><i aria-hidden="true"></i></label>',
    '</section>',
    '<div class="settings-counter-options" id="overlay-settings-options">',
    '  <section class="settings-section settings-format-section">',
    '    <div class="settings-section-heading"><div><h3>Number format</h3><p>Show the current slide, with or without the total</p></div></div>',
    '    <div class="settings-format-picker" id="overlay-format-picker" role="group" aria-label="Number format">',
    '      <button type="button" class="settings-format-option" data-format="current" aria-label="Current slide only" title="Current slide only"><span class="format-icon format-current-only"><b>03</b></span></button>',
    '      <button type="button" class="settings-format-option" data-format="current-total" aria-label="Current slide and total" title="Current slide and total"><span class="format-icon format-current-total"><b>03</b><i>/ 18</i></span></button>',
    '    </div>',
    '  </section>',
    '  <section class="settings-section">',
    '    <div class="settings-section-heading"><div><h3>Style</h3><p>Choose a starting point</p></div></div>',
    '    <div class="overlay-preset-grid" id="overlay-preset-grid"></div>',
    '  </section>',
    '  <section class="settings-section">',
    '    <div class="settings-section-heading"><div><h3>Position</h3><p>Choose an anchor or drag it on the slide</p></div></div>',
    '    <div class="overlay-position-grid" id="overlay-position-grid" role="group" aria-label="Predefined indicator positions"></div>',
    '  </section>',
    '  <section class="settings-section settings-appearance-section">',
    '    <div class="settings-section-heading"><div><h3>Appearance</h3><p>Fine-tune the selected style</p></div></div>',
    '    <button type="button" class="appearance-editor-trigger" id="overlay-open-appearance" aria-expanded="false">',
    '      <span class="appearance-trigger-preview" id="appearance-trigger-preview"></span>',
    '      <span class="appearance-trigger-copy"><strong>Customize style</strong><small>Colors, typography, surface and shape</small></span>',
    '      <span class="appearance-trigger-chevron" aria-hidden="true">⌄</span>',
    '    </button>',
    '    <label class="settings-field settings-safe-margin"><span>Reserved space around indicator</span><div class="settings-number-unit"><input id="overlay-safe-margin" type="number" min="0" max="256" step="1"><span>px</span></div></label>',
    '  </section>',
    '</div>'
  ].join("");

  const editor = document.createElement("section");
  editor.className = "overlay-appearance-popover";
  editor.hidden = true;
  editor.setAttribute("aria-label", "Customize slide indicator appearance");
  editor.innerHTML = [
    '<header class="appearance-popover-header"><div><span class="settings-eyebrow">STYLE EDITOR</span><h3>Customize appearance</h3></div><button type="button" class="appearance-popover-close" aria-label="Close appearance editor">×</button></header>',
    '<div class="appearance-popover-preview"><span id="appearance-live-preview"></span></div>',
    '<div class="appearance-editor-fields">',
    '  <label class="appearance-control"><span>Text color</span><input id="appearance-text-color" type="color"></label>',
    '  <label class="appearance-control"><span>Surface color</span><input id="appearance-background" type="color"></label>',
    '  <label class="appearance-control"><span>Border color</span><input id="appearance-border" type="color"></label>',
    '  <label class="appearance-control"><span>Font</span><select id="appearance-font"><option value="system">System</option><option value="serif">Serif</option><option value="monospace">Monospace</option></select></label>',
    '  <label class="appearance-control"><span>Text size (px)</span><input id="appearance-size" type="number" min="8" max="36" step="1"></label>',
    '  <label class="appearance-control"><span>Weight</span><select id="appearance-weight"><option value="400">Regular</option><option value="500">Medium</option><option value="600">Semibold</option><option value="700">Bold</option></select></label>',
    '  <label class="appearance-control"><span>Surface opacity (%)</span><input id="appearance-opacity" type="number" min="0" max="100" step="5"></label>',
    '  <label class="appearance-control"><span>Corner radius (px)</span><input id="appearance-radius" type="number" min="0" max="28" step="1"></label>',
    '  <label class="appearance-control"><span>Inner padding (px)</span><input id="appearance-padding" type="number" min="0" max="20" step="1"></label>',
    '  <label class="appearance-control"><span>Border width (px)</span><input id="appearance-border-width" type="number" min="0" max="8" step="0.5"></label>',
    '  <label class="appearance-shadow-toggle"><input id="appearance-shadow" type="checkbox"><span>Soft shadow</span></label>',
    '</div>'
  ].join("");

  const get = <T extends HTMLElement>(selector: string): T => {
    const element = container.querySelector<T>(selector);
    if (!element) throw new Error("Missing presentation setting control: " + selector);
    return element;
  };

  const enabled = get<HTMLInputElement>("#overlay-enabled");
  const options = get<HTMLDivElement>("#overlay-settings-options");
  const safeMargin = get<HTMLInputElement>("#overlay-safe-margin");
  const presetGrid = get<HTMLElement>("#overlay-preset-grid");
  const positionGrid = get<HTMLElement>("#overlay-position-grid");
  const formatPicker = get<HTMLElement>("#overlay-format-picker");
  const triggerPreview = get<HTMLElement>("#appearance-trigger-preview");
  const appearanceButton = get<HTMLButtonElement>("#overlay-open-appearance");
  const editorClose = editor.querySelector<HTMLButtonElement>(".appearance-popover-close")!;
  appearanceButton.insertAdjacentElement("afterend", editor);

  enabled.checked = counter.enabled;
  options.hidden = !counter.enabled;
  safeMargin.value = String(counter.safeMargin);

  PRESETS.forEach((preset) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "overlay-preset-card";
    button.dataset.preset = preset.id;
    button.innerHTML = '<span class="overlay-preset-sample"></span><span class="overlay-preset-copy"><strong>' +
      preset.name + '</strong><small>' + preset.description + '</small></span>';
    const sample = button.querySelector<HTMLElement>(".overlay-preset-sample")!;
    renderCounterPreview(sample, "current-total");
    applyPreviewStyle(sample, preset.style);
    button.addEventListener("click", () => {
      counter!.style = { ...preset.style };
      renderPresetSelection();
      updateAppearancePreview();
      if (!editor.hidden) updateEditorControls();
      notify();
    });
    presetGrid.append(button);
  });

  POSITIONS.forEach((position) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "overlay-position-option";
    button.dataset.position = position.id;
    button.style.gridColumn = String(position.column + 1);
    button.style.gridRow = String(position.row + 1);
    button.title = position.label;
    button.setAttribute("aria-label", position.label);
    button.innerHTML = '<span class="position-map"><i></i></span>';
    button.addEventListener("click", () => {
      const marginX = 0.035;
      const marginY = 0.04;
      const maxX = Math.max(0, 1 - counter!.bounds.width);
      const maxY = Math.max(0, 1 - counter!.bounds.height);
      const x = position.column === 0
        ? marginX
        : position.column === 1
          ? (1 - counter!.bounds.width) / 2
          : 1 - counter!.bounds.width - marginX;
      const y = position.row === 0
        ? marginY
        : position.row === 1
          ? (1 - counter!.bounds.height) / 2
          : 1 - counter!.bounds.height - marginY;
      counter!.bounds.x = Math.min(maxX, Math.max(0, x));
      counter!.bounds.y = Math.min(maxY, Math.max(0, y));
      renderPositionSelection();
      notify();
    });
    positionGrid.append(button);
  });

  const appearance = {
    textColor: editor.querySelector<HTMLInputElement>("#appearance-text-color")!,
    background: editor.querySelector<HTMLInputElement>("#appearance-background")!,
    border: editor.querySelector<HTMLInputElement>("#appearance-border")!,
    font: editor.querySelector<HTMLSelectElement>("#appearance-font")!,
    size: editor.querySelector<HTMLInputElement>("#appearance-size")!,
    opacity: editor.querySelector<HTMLInputElement>("#appearance-opacity")!,
    radius: editor.querySelector<HTMLInputElement>("#appearance-radius")!,
    padding: editor.querySelector<HTMLInputElement>("#appearance-padding")!,
    weight: editor.querySelector<HTMLSelectElement>("#appearance-weight")!,
    borderWidth: editor.querySelector<HTMLInputElement>("#appearance-border-width")!,
    shadow: editor.querySelector<HTMLInputElement>("#appearance-shadow")!
  };

  function updateEditorControls(): void {
    appearance.textColor.value = counter!.style.textColor;
    appearance.background.value = counter!.style.backgroundColor;
    appearance.border.value = counter!.style.borderColor;
    appearance.font.value = counter!.style.fontFamily;
    appearance.size.value = String(counter!.style.fontSize);
    appearance.opacity.value = String(Math.round(counter!.style.backgroundOpacity * 100));
    appearance.radius.value = String(counter!.style.borderRadius);
    appearance.padding.value = String(counter!.style.padding);
    appearance.weight.value = String(counter!.style.fontWeight);
    appearance.borderWidth.value = String(counter!.style.borderWidth);
    appearance.shadow.checked = counter!.style.shadow;
  }

  function updateAppearancePreview(): void {
    renderCounterPreview(triggerPreview, counter!.format);
    applyPreviewStyle(triggerPreview, counter!.style);
    const livePreview = editor.querySelector<HTMLElement>("#appearance-live-preview")!;
    renderCounterPreview(livePreview, counter!.format);
    applyPreviewStyle(livePreview, counter!.style);
  }

  function renderPresetSelection(): void {
    presetGrid.querySelectorAll<HTMLButtonElement>(".overlay-preset-card").forEach((button) => {
      const preset = PRESETS.find((item) => item.id === button.dataset.preset);
      button.classList.toggle("is-selected", Boolean(preset && stylesEqual(counter!.style, preset.style)));
    });
  }

  function renderFormatSelection(): void {
    formatPicker.querySelectorAll<HTMLButtonElement>("[data-format]").forEach((button) => {
      const selected = button.dataset.format === counter!.format;
      button.classList.toggle("is-selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
  }

  function renderPositionSelection(): void {
    const marginX = 0.035;
    const marginY = 0.04;
    const anchors = POSITIONS.map((position) => {
      const x = position.column === 0 ? marginX
        : position.column === 1 ? (1 - counter!.bounds.width) / 2
          : 1 - counter!.bounds.width - marginX;
      const y = position.row === 0 ? marginY
        : position.row === 1 ? (1 - counter!.bounds.height) / 2
          : 1 - counter!.bounds.height - marginY;
      return { id: position.id, x: Math.max(0, x), y: Math.max(0, y) };
    });
    const nearest = anchors.reduce((best, item) => {
      const distance = Math.hypot(item.x - counter!.bounds.x, item.y - counter!.bounds.y);
      return distance < best.distance ? { id: item.id, distance } : best;
    }, { id: "", distance: Number.POSITIVE_INFINITY });
    positionGrid.querySelectorAll<HTMLButtonElement>(".overlay-position-option").forEach((button) => {
      button.classList.toggle("is-selected", button.dataset.position === nearest.id && nearest.distance < 0.025);
    });
  }

  function notify(): void {
    renderPositionSelection();
    renderPresetSelection();
    renderFormatSelection();
    updateAppearancePreview();
    actions.onChange(cloneSettings(settings));
  }

  function numberValue(input: HTMLInputElement, min: number, max: number, fallback: number): number {
    if (input.value.trim() === "") return fallback;
    const parsed = Number(input.value);
    return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : fallback;
  }

  function readAppearanceControls(): void {
    counter!.style.textColor = appearance.textColor.value;
    counter!.style.backgroundColor = appearance.background.value;
    counter!.style.borderColor = appearance.border.value;
    counter!.style.fontFamily = appearance.font.value as SlideCounterOverlayStyle["fontFamily"];
    counter!.style.fontSize = numberValue(appearance.size, 8, 36, counter!.style.fontSize);
    counter!.style.backgroundOpacity = numberValue(appearance.opacity, 0, 100,
      Math.round(counter!.style.backgroundOpacity * 100)) / 100;
    counter!.style.borderRadius = numberValue(appearance.radius, 0, 28, counter!.style.borderRadius);
    counter!.style.padding = numberValue(appearance.padding, 0, 20, counter!.style.padding);
    counter!.style.fontWeight = Number(appearance.weight.value) as SlideCounterOverlayStyle["fontWeight"];
    counter!.style.borderWidth = numberValue(appearance.borderWidth, 0, 8, counter!.style.borderWidth);
    counter!.style.shadow = appearance.shadow.checked;
    notify();
  }

  enabled.addEventListener("change", () => {
    counter!.enabled = enabled.checked;
    options.hidden = !counter!.enabled;
    if (!counter!.enabled) closeAppearanceEditor();
    actions.onContentChange?.();
    notify();
  });

  formatPicker.querySelectorAll<HTMLButtonElement>("[data-format]").forEach((button) => {
    button.addEventListener("click", () => {
      counter!.format = button.dataset.format === "current" ? "current" : "current-total";
      notify();
    });
  });

  safeMargin.addEventListener("change", () => {
    counter!.safeMargin = clampNumber(safeMargin.value, 0, 256, counter!.safeMargin);
    safeMargin.value = String(counter!.safeMargin);
    notify();
  });

  Object.values(appearance).forEach((control) => {
    control.addEventListener("input", readAppearanceControls);
    control.addEventListener("change", () => {
      readAppearanceControls();
      updateEditorControls();
    });
  });

  appearanceButton.addEventListener("click", () => {
    if (editor.hidden) updateEditorControls();
    editor.hidden = !editor.hidden;
    appearanceButton.setAttribute("aria-expanded", String(!editor.hidden));
    appearanceButton.querySelector<HTMLElement>(".appearance-trigger-chevron")!.textContent =
      editor.hidden ? "⌄" : "⌃";
    actions.onContentChange?.();
    if (!editor.hidden) editor.scrollIntoView({ block: "nearest", behavior: "smooth" });
  });
  editorClose.addEventListener("click", closeAppearanceEditor);

  function closeAppearanceEditor(): void {
    editor.hidden = true;
    appearanceButton.setAttribute("aria-expanded", "false");
    appearanceButton.querySelector<HTMLElement>(".appearance-trigger-chevron")!.textContent = "⌄";
    actions.onContentChange?.();
  }

  function destroy(): void {
    container.replaceChildren();
  }

  renderPresetSelection();
  renderFormatSelection();
  renderPositionSelection();
  updateAppearancePreview();

  return { destroy };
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

function renderCounterPreview(element: HTMLElement, format: SlideCounterOverlay["format"]): void {
  element.replaceChildren();
  element.setAttribute("aria-hidden", "true");
  const current = document.createElement("span");
  current.className = "slide-counter-current";
  current.textContent = "03";
  element.append(current);
  if (format === "current-total") {
    const separator = document.createElement("span");
    separator.className = "slide-counter-separator";
    separator.textContent = "/";
    const total = document.createElement("span");
    total.className = "slide-counter-total";
    total.textContent = "18";
    element.append(separator, total);
  }
}

function applyPreviewStyle(element: HTMLElement, style: SlideCounterOverlayStyle): void {
  element.style.color = style.textColor;
  element.style.backgroundColor = "rgba(" + hexToRgb(style.backgroundColor) + ", " + style.backgroundOpacity + ")";
  element.style.fontFamily = style.fontFamily === "serif"
    ? "Georgia, serif"
    : style.fontFamily === "monospace"
      ? "ui-monospace, SFMono-Regular, Menlo, monospace"
      : "Inter, ui-sans-serif, system-ui, sans-serif";
  element.style.fontSize = Math.min(22, style.fontSize) + "px";
  element.style.fontWeight = String(style.fontWeight);
  element.style.padding = style.padding + "px";
  element.style.border = style.borderWidth + "px solid " + style.borderColor;
  element.style.borderRadius = style.borderRadius + "px";
  element.style.boxShadow = style.shadow ? "0 3px 10px rgba(0,0,0,.2)" : "none";
}

function hexToRgb(hex: string): string {
  const value = hex.replace("#", "");
  return [
    Number.parseInt(value.slice(0, 2), 16),
    Number.parseInt(value.slice(2, 4), 16),
    Number.parseInt(value.slice(4, 6), 16)
  ].join(", ");
}

function stylesEqual(left: SlideCounterOverlayStyle, right: SlideCounterOverlayStyle): boolean {
  return Object.keys(left).every((key) =>
    left[key as keyof SlideCounterOverlayStyle] === right[key as keyof SlideCounterOverlayStyle]
  );
}

function clampNumber(value: string, min: number, max: number, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : fallback;
}
