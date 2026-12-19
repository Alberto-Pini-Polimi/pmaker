import {
  createDefaultPresentationSettings,
  type PresentationSettings,
  type SlideCounterOverlay,
  type SlideCounterOverlayStyle
} from "../../core/model/deck-manifest";

export interface PresentationSettingsSidebarActions {
  onChange(settings: PresentationSettings): void;
  onEditPosition(settings: PresentationSettings): void;
  onClose(): void;
}

interface StylePreset {
  id: string;
  name: string;
  description: string;
  style: SlideCounterOverlayStyle;
}

const PRESETS: StylePreset[] = [
  {
    id: "dark",
    name: "Dark pill",
    description: "High contrast, compact",
    style: {
      fontFamily: "system", fontSize: 16, fontWeight: 600, textAlign: "center",
      textColor: "#FFFFFF", backgroundColor: "#202020", backgroundOpacity: 0.84,
      borderColor: "#202020", borderWidth: 0, borderRadius: 16, padding: 8, shadow: true
    }
  },
  {
    id: "light",
    name: "Paper",
    description: "Clean and understated",
    style: {
      fontFamily: "system", fontSize: 15, fontWeight: 600, textAlign: "center",
      textColor: "#252833", backgroundColor: "#FFFFFF", backgroundOpacity: 0.94,
      borderColor: "#DDE1E8", borderWidth: 1, borderRadius: 8, padding: 8, shadow: false
    }
  },
  {
    id: "glass",
    name: "Glass",
    description: "Soft translucent surface",
    style: {
      fontFamily: "system", fontSize: 15, fontWeight: 600, textAlign: "center",
      textColor: "#FFFFFF", backgroundColor: "#18202C", backgroundOpacity: 0.48,
      borderColor: "#FFFFFF", borderWidth: 1, borderRadius: 12, padding: 8, shadow: true
    }
  },
  {
    id: "outline",
    name: "Outline",
    description: "No filled background",
    style: {
      fontFamily: "system", fontSize: 15, fontWeight: 650 as 600, textAlign: "center",
      textColor: "#202020", backgroundColor: "#FFFFFF", backgroundOpacity: 0,
      borderColor: "#202020", borderWidth: 1.5, borderRadius: 8, padding: 8, shadow: false
    }
  },
  {
    id: "accent",
    name: "Accent",
    description: "A bold color marker",
    style: {
      fontFamily: "system", fontSize: 15, fontWeight: 700, textAlign: "center",
      textColor: "#FFFFFF", backgroundColor: "#0F7A55", backgroundOpacity: 1,
      borderColor: "#0F7A55", borderWidth: 0, borderRadius: 8, padding: 9, shadow: false
    }
  }
];

const POSITIONS = [
  { id: "top-left", label: "Top left", row: 0, column: 0 },
  { id: "top-center", label: "Top center", row: 0, column: 1 },
  { id: "top-right", label: "Top right", row: 0, column: 2 },
  { id: "middle-left", label: "Middle left", row: 1, column: 0 },
  { id: "center", label: "Center", row: 1, column: 1 },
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
    '  <h2>Presentation</h2>',
    '  <p>Elements shared by every slide.</p>',
    '</div>',
    '<section class="settings-section settings-counter-section">',
    '  <div class="settings-section-heading"><div><h3>Slide indicator</h3><p>Automatically follows slide order</p></div></div>',
    '  <label class="settings-switch-row"><span>Show indicator</span><input id="overlay-enabled" type="checkbox"><i aria-hidden="true"></i></label>',
    '  <label class="settings-field"><span>Number format</span><select id="overlay-format"><option value="current-total">03 / 18 · Current and total</option><option value="current">03 · Current only</option></select></label>',
    '</section>',
    '<section class="settings-section">',
    '  <div class="settings-section-heading"><div><h3>Style presets</h3><p>Start with a visual direction</p></div></div>',
    '  <div class="overlay-preset-grid" id="overlay-preset-grid"></div>',
    '</section>',
    '<section class="settings-section">',
    '  <div class="settings-section-heading"><div><h3>Position</h3><p>Choose an anchor or drag on the slide</p></div></div>',
    '  <div class="overlay-position-grid" id="overlay-position-grid" role="group" aria-label="Predefined overlay positions"></div>',
    '  <button type="button" class="settings-action-link" id="overlay-edit-position-link"><span class="settings-action-icon">↗</span> Fine-tune on the slide</button>',
    '</section>',
    '<section class="settings-section settings-appearance-section">',
    '  <div class="settings-section-heading"><div><h3>Appearance</h3><p>Customize the selected preset</p></div></div>',
    '  <button type="button" class="appearance-editor-trigger" id="overlay-open-appearance">',
    '    <span class="appearance-trigger-preview" id="appearance-trigger-preview">03 / 18</span>',
    '    <span class="appearance-trigger-copy"><strong>Customize appearance</strong><small>Colors, typography, surface and shape</small></span>',
    '    <span class="appearance-trigger-chevron">↗</span>',
    '  </button>',
    '  <label class="settings-field settings-safe-margin"><span>Reserved space around indicator</span><div class="settings-number-unit"><input id="overlay-safe-margin" type="number" min="0" max="256" step="1"><span>px</span></div></label>',
    '</section>'
  ].join("");

  const popover = document.createElement("section");
  popover.className = "overlay-appearance-popover";
  popover.hidden = true;
  popover.setAttribute("aria-label", "Customize slide indicator appearance");
  popover.innerHTML = [
    '<header class="appearance-popover-header"><div><span class="settings-eyebrow">STYLE EDITOR</span><h3>Indicator appearance</h3></div><button type="button" class="appearance-popover-close" aria-label="Close appearance editor">×</button></header>',
    '<div class="appearance-popover-preview"><span id="appearance-live-preview">03 / 18</span></div>',
    '<div class="appearance-editor-fields">',
    '  <label class="appearance-control"><span>Text color</span><input id="appearance-text-color" type="color"></label>',
    '  <label class="appearance-control"><span>Surface</span><input id="appearance-background" type="color"></label>',
    '  <label class="appearance-control"><span>Border</span><input id="appearance-border" type="color"></label>',
    '  <label class="appearance-control"><span>Font</span><select id="appearance-font"><option value="system">System</option><option value="serif">Serif</option><option value="monospace">Monospace</option></select></label>',
    '  <label class="appearance-control appearance-range"><span>Size <output id="appearance-size-value"></output></span><input id="appearance-size" type="range" min="8" max="36" step="1"></label>',
    '  <label class="appearance-control appearance-range"><span>Surface opacity <output id="appearance-opacity-value"></output></span><input id="appearance-opacity" type="range" min="0" max="1" step="0.05"></label>',
    '  <label class="appearance-control appearance-range"><span>Corner radius <output id="appearance-radius-value"></output></span><input id="appearance-radius" type="range" min="0" max="28" step="1"></label>',
    '  <label class="appearance-control appearance-range"><span>Inner padding <output id="appearance-padding-value"></output></span><input id="appearance-padding" type="range" min="0" max="20" step="1"></label>',
    '  <label class="appearance-control"><span>Weight</span><select id="appearance-weight"><option value="400">Regular</option><option value="500">Medium</option><option value="600">Semibold</option><option value="700">Bold</option></select></label>',
    '  <label class="appearance-control"><span>Border width</span><input id="appearance-border-width" type="number" min="0" max="8" step="0.5"></label>',
    '  <label class="appearance-shadow-toggle"><input id="appearance-shadow" type="checkbox"><span>Soft shadow</span></label>',
    '</div>'
  ].join("");
  container.append(popover);

  const get = <T extends HTMLElement>(selector: string): T => {
    const element = container.querySelector<T>(selector);
    if (!element) throw new Error("Missing presentation setting control: " + selector);
    return element;
  };

  const enabled = get<HTMLInputElement>("#overlay-enabled");
  const format = get<HTMLSelectElement>("#overlay-format");
  const safeMargin = get<HTMLInputElement>("#overlay-safe-margin");
  const presetGrid = get<HTMLElement>("#overlay-preset-grid");
  const positionGrid = get<HTMLElement>("#overlay-position-grid");
  const triggerPreview = get<HTMLElement>("#appearance-trigger-preview");
  const editPositionButton = get<HTMLButtonElement>("#overlay-edit-position-link");
  const appearanceButton = get<HTMLButtonElement>("#overlay-open-appearance");
  const appearanceClose = popover.querySelector<HTMLButtonElement>(".appearance-popover-close")!;

  enabled.checked = counter.enabled;
  format.value = counter.format;
  safeMargin.value = String(counter.safeMargin);

  PRESETS.forEach((preset) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "overlay-preset-card";
    button.dataset.preset = preset.id;
    button.innerHTML = '<span class="overlay-preset-sample"></span><strong>' +
      preset.name + '</strong><small>' + preset.description + '</small>';
    const sample = button.querySelector<HTMLElement>(".overlay-preset-sample")!;
    applyPreviewStyle(sample, preset.style);
    sample.textContent = "03 / 18";
    button.addEventListener("click", () => {
      counter!.style = { ...preset.style };
      renderPresetSelection();
      updateAppearancePreview();
      notify();
    });
    presetGrid.append(button);
  });

  POSITIONS.forEach((position) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "overlay-position-option";
    button.dataset.position = position.id;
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
    textColor: popover.querySelector<HTMLInputElement>("#appearance-text-color")!,
    background: popover.querySelector<HTMLInputElement>("#appearance-background")!,
    border: popover.querySelector<HTMLInputElement>("#appearance-border")!,
    font: popover.querySelector<HTMLSelectElement>("#appearance-font")!,
    size: popover.querySelector<HTMLInputElement>("#appearance-size")!,
    opacity: popover.querySelector<HTMLInputElement>("#appearance-opacity")!,
    radius: popover.querySelector<HTMLInputElement>("#appearance-radius")!,
    padding: popover.querySelector<HTMLInputElement>("#appearance-padding")!,
    weight: popover.querySelector<HTMLSelectElement>("#appearance-weight")!,
    borderWidth: popover.querySelector<HTMLInputElement>("#appearance-border-width")!,
    shadow: popover.querySelector<HTMLInputElement>("#appearance-shadow")!
  };

  function updatePopoverControls(): void {
    appearance.textColor.value = counter!.style.textColor;
    appearance.background.value = counter!.style.backgroundColor;
    appearance.border.value = counter!.style.borderColor;
    appearance.font.value = counter!.style.fontFamily;
    appearance.size.value = String(counter!.style.fontSize);
    appearance.opacity.value = String(counter!.style.backgroundOpacity);
    appearance.radius.value = String(counter!.style.borderRadius);
    appearance.padding.value = String(counter!.style.padding);
    appearance.weight.value = String(counter!.style.fontWeight);
    appearance.borderWidth.value = String(counter!.style.borderWidth);
    appearance.shadow.checked = counter!.style.shadow;
    updateRangeLabels();
  }

  function updateRangeLabels(): void {
    get<HTMLOutputElement>("#appearance-size-value").textContent = counter!.style.fontSize + " px";
    get<HTMLOutputElement>("#appearance-opacity-value").textContent =
      Math.round(counter!.style.backgroundOpacity * 100) + "%";
    get<HTMLOutputElement>("#appearance-radius-value").textContent = counter!.style.borderRadius + " px";
    get<HTMLOutputElement>("#appearance-padding-value").textContent = counter!.style.padding + " px";
  }

  function updateAppearancePreview(): void {
    const text = counter!.format === "current" ? "03" : "03 / 18";
    triggerPreview.textContent = text;
    applyPreviewStyle(triggerPreview, counter!.style);
    const livePreview = popover.querySelector<HTMLElement>("#appearance-live-preview")!;
    livePreview.textContent = text;
    applyPreviewStyle(livePreview, counter!.style);
  }

  function renderPresetSelection(): void {
    presetGrid.querySelectorAll<HTMLButtonElement>(".overlay-preset-card").forEach((button) => {
      const preset = PRESETS.find((item) => item.id === button.dataset.preset);
      button.classList.toggle("is-selected", Boolean(preset && stylesEqual(counter!.style, preset.style)));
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
    updateAppearancePreview();
    actions.onChange(cloneSettings(settings));
  }

  function readAppearanceControls(): void {
    counter!.style.textColor = appearance.textColor.value;
    counter!.style.backgroundColor = appearance.background.value;
    counter!.style.borderColor = appearance.border.value;
    counter!.style.fontFamily = appearance.font.value as SlideCounterOverlayStyle["fontFamily"];
    counter!.style.fontSize = clampNumber(appearance.size.value, 8, 36, counter!.style.fontSize);
    counter!.style.backgroundOpacity = clampNumber(appearance.opacity.value, 0, 1, counter!.style.backgroundOpacity);
    counter!.style.borderRadius = clampNumber(appearance.radius.value, 0, 28, counter!.style.borderRadius);
    counter!.style.padding = clampNumber(appearance.padding.value, 0, 20, counter!.style.padding);
    counter!.style.fontWeight = Number(appearance.weight.value) as SlideCounterOverlayStyle["fontWeight"];
    counter!.style.borderWidth = clampNumber(appearance.borderWidth.value, 0, 8, counter!.style.borderWidth);
    counter!.style.shadow = appearance.shadow.checked;
    updateRangeLabels();
    notify();
  }

  enabled.addEventListener("change", () => {
    counter!.enabled = enabled.checked;
    notify();
  });
  format.addEventListener("change", () => {
    counter!.format = format.value === "current" ? "current" : "current-total";
    updateAppearancePreview();
    notify();
  });
  safeMargin.addEventListener("change", () => {
    counter!.safeMargin = clampNumber(safeMargin.value, 0, 256, counter!.safeMargin);
    safeMargin.value = String(counter!.safeMargin);
    notify();
  });

  Object.values(appearance).forEach((control) => {
    control.addEventListener("input", readAppearanceControls);
    control.addEventListener("change", readAppearanceControls);
  });

  appearanceButton.addEventListener("click", () => {
    updatePopoverControls();
    popover.hidden = false;
    appearanceButton.setAttribute("aria-expanded", "true");
  });
  appearanceClose.addEventListener("click", closeAppearanceEditor);
  editPositionButton.addEventListener("click", () => {
    closeAppearanceEditor();
    actions.onEditPosition(cloneSettings(settings));
  });
  get<HTMLButtonElement>(".presentation-settings-close").addEventListener("click", actions.onClose);

  function closeAppearanceEditor(): void {
    popover.hidden = true;
    appearanceButton.setAttribute("aria-expanded", "false");
  }

  function destroy(): void {
    container.replaceChildren();
  }

  renderPresetSelection();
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

function applyPreviewStyle(element: HTMLElement, style: SlideCounterOverlayStyle): void {
  element.style.color = style.textColor;
  element.style.backgroundColor = "rgba(" + hexToRgb(style.backgroundColor) + ", " + style.backgroundOpacity + ")";
  element.style.fontFamily = style.fontFamily === "serif"
    ? "Georgia, serif"
    : style.fontFamily === "monospace"
      ? "ui-monospace, SFMono-Regular, Menlo, monospace"
      : "Inter, ui-sans-serif, system-ui, sans-serif";
  element.style.fontSize = Math.min(16, style.fontSize) + "px";
  element.style.fontWeight = String(style.fontWeight);
  element.style.padding = Math.min(7, style.padding) + "px 10px";
  element.style.border = style.borderWidth + "px solid " + style.borderColor;
  element.style.borderRadius = Math.min(16, style.borderRadius) + "px";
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
