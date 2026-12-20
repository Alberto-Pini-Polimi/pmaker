import {
  createDefaultPresentationSettings,
  type HeaderFooterOverlay,
  type PresentationOverlay,
  type PresentationSettings,
  type SlideCounterOverlay,
  type SlideCounterOverlayStyle
} from "../../core/model/deck-manifest";

export interface PresentationSettingsSidebarActions {
  palette?: DocumentOverlayPalette;
  onChange(settings: PresentationSettings): void;
  onContentChange?(): void;
  getLogoAssets?(): string[];
  onAddLogo?(file: File): Promise<string>;
}

interface StylePreset {
  id: string;
  name: string;
  description: string;
  style: SlideCounterOverlayStyle;
}

export interface DocumentOverlayPalette {
  background: string;
  foreground: string;
  surface: string;
  accent: string;
  accent2: string;
  accent3: string;
}

const FALLBACK_PALETTE: DocumentOverlayPalette = {
  background: "#F8F7F4", foreground: "#16202E", surface: "#FFFFFF",
  accent: "#1E3A8A", accent2: "#D9534F", accent3: "#D97706"
};

function createStylePresets(palette: DocumentOverlayPalette): StylePreset[] {
  return [
    {
      id: "outline", name: "Outline", description: "Transparent with a fine accent border",
      style: {
        fontFamily: "system", fontSize: 18, fontWeight: 600, textAlign: "left",
        textColor: palette.foreground, backgroundColor: palette.surface,
        backgroundOpacity: 0, borderColor: palette.accent, borderWidth: 1,
        borderRadius: 8, padding: 12, shadow: false
      }
    },
    {
      id: "rounded", name: "Rounded", description: "Soft surface with generous corners",
      style: {
        fontFamily: "system", fontSize: 18, fontWeight: 600, textAlign: "left",
        textColor: palette.foreground, backgroundColor: palette.surface,
        backgroundOpacity: 0.96, borderColor: palette.surface, borderWidth: 0,
        borderRadius: 24, padding: 14, shadow: false
      }
    },
    {
      id: "square", name: "Square", description: "Crisp, squared-off block",
      style: {
        fontFamily: "system", fontSize: 18, fontWeight: 600, textAlign: "left",
        textColor: palette.foreground, backgroundColor: palette.surface,
        backgroundOpacity: 1, borderColor: palette.foreground, borderWidth: 1,
        borderRadius: 0, padding: 14, shadow: false
      }
    }
  ];
}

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

export interface PresentationSettingsSidebarHandle { destroy(): void; }

export function mountPresentationSettingsSidebar(
  container: HTMLElement,
  current: PresentationSettings,
  slideSize: { width: number; height: number },
  actions: PresentationSettingsSidebarActions
): PresentationSettingsSidebarHandle {
  const settings = cloneSettings(current);
  const palette = actions.palette ?? FALLBACK_PALETTE;
  const presets = createStylePresets(palette);
  const defaults = createDefaultPresentationSettings();
  for (const fallback of defaults.overlays) {
    if (!settings.overlays.some((overlay) => overlay.type === fallback.type)) {
      settings.overlays.push(cloneOverlay(fallback));
    }
  }

  const counter = settings.overlays.find(
    (overlay): overlay is SlideCounterOverlay => overlay.type === "slide-counter"
  )!;
  const header = settings.overlays.find(
    (overlay): overlay is HeaderFooterOverlay => overlay.type === "header"
  )!;
  const footer = settings.overlays.find(
    (overlay): overlay is HeaderFooterOverlay => overlay.type === "footer"
  )!;

  container.innerHTML = [
    '<div class="presentation-settings-intro"><span class="settings-eyebrow">DOCUMENT UI</span><h2>Overlays</h2><p>Shared elements rendered above every slide.</p></div>',

    '<section class="overlay-accordion">',
    '<button type="button" class="overlay-accordion-trigger" id="counter-accordion-trigger" aria-expanded="false" aria-controls="counter-accordion-content"><span><strong>Slide counter</strong><small id="counter-status">Enabled</small></span><i aria-hidden="true">⌄</i></button>',
    '<div class="overlay-accordion-content" id="counter-accordion-content" hidden>',
    '<label class="settings-switch-row"><span>Show slide counter</span><input id="overlay-enabled" type="checkbox"><i aria-hidden="true"></i></label>',
    '<div class="settings-counter-options" id="overlay-settings-options">',
    '<section class="settings-section"><div class="settings-section-heading"><div><h3>Number format</h3><p>Current slide only, or current and total</p></div></div><div class="settings-format-picker" id="overlay-format-picker" role="group" aria-label="Number format">',
    '<button type="button" class="settings-format-option" data-format="current" aria-label="Current slide only" title="Current slide only"><span class="format-icon"><b>03</b></span></button>',
    '<button type="button" class="settings-format-option" data-format="current-total" aria-label="Current slide and total" title="Current slide and total"><span class="format-icon"><b>03</b><i>/ 18</i></span></button></div></section>',
    '<section class="settings-section"><div class="settings-section-heading"><div><h3>Style</h3><p>Choose a starting point</p></div></div><div class="overlay-style-preset-grid" id="overlay-preset-grid"></div></section>',
    '<section class="settings-section"><div class="settings-section-heading"><div><h3>Position</h3><p>Choose an anchor or drag it on the slide</p></div></div><div class="overlay-position-grid" id="overlay-position-grid" role="group" aria-label="Predefined counter positions"></div></section>',
    '<section class="settings-section settings-appearance-section"><div class="settings-section-heading"><div><h3>Appearance</h3><p>Fine-tune the counter</p></div></div><div id="counter-customize-slot"></div><label class="settings-field settings-safe-margin"><span>Reserved space around counter</span><div class="settings-number-unit"><input id="overlay-safe-margin" type="number" min="0" max="256" step="1"><span>px</span></div></label></section>',
    '</div></div></section>',

    '<section class="overlay-accordion">',
    '<button type="button" class="overlay-accordion-trigger" id="header-accordion-trigger" aria-expanded="false" aria-controls="header-accordion-content"><span><strong>Header</strong><small id="header-status">Disabled</small></span><i aria-hidden="true">⌄</i></button>',
    '<div class="overlay-accordion-content" id="header-accordion-content" hidden>',
    '<label class="settings-switch-row"><span>Show header</span><input id="header-enabled" type="checkbox"><i aria-hidden="true"></i></label>',
    '<div class="header-footer-options" id="header-options">',
    '<section class="settings-section"><label class="settings-field"><span>Text</span><input id="header-text" type="text" maxlength="1000" placeholder="Header text"></label>',
    '<div class="settings-logo-row"><label class="settings-field"><span>Logo asset</span><select id="header-logo"><option value="">No logo</option></select></label><div class="settings-logo-actions"><button type="button" class="button button-secondary settings-upload-logo" id="header-upload-logo">Add logo</button><input id="header-logo-file" type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,image/avif" hidden></div></div>',
    '<span class="settings-logo-status" id="header-logo-status">Optional image stored in this presentation.</span>',
    '<label class="settings-field"><span>Logo size</span><div class="settings-number-unit"><input id="header-logo-size" type="number" min="12" max="256" step="1"><span>px</span></div></label>',
    '<label class="settings-switch-row settings-logo-swap"><span>Place logo on the right</span><input id="header-logo-right" type="checkbox"><i aria-hidden="true"></i></label>',
    '<label class="settings-field settings-justify-field"><span>Content alignment <output id="header-justify-value">Center</output></span><input id="header-justify" type="range" min="0" max="100" step="1"></label></section>',
    '<section class="settings-section"><div class="settings-section-heading"><div><h3>Dimensions</h3><p>Width and height in slide pixels</p></div></div><div class="overlay-dimensions-grid"><label class="settings-field"><span>Width</span><div class="settings-number-unit"><input id="header-width" type="number" min="80" step="1"><span>px</span></div></label><label class="settings-field"><span>Height</span><div class="settings-number-unit"><input id="header-height" type="number" min="32" step="1"><span>px</span></div></label></div></section>',
    '<section class="settings-section"><div class="settings-section-heading"><div><h3>Style</h3><p>Typography, colors and surface</p></div></div><div class="overlay-style-preset-grid" id="header-style-presets"></div><div id="header-customize-slot"></div></section>',
    '</div></div></section>',

    '<section class="overlay-accordion">',
    '<button type="button" class="overlay-accordion-trigger" id="footer-accordion-trigger" aria-expanded="false" aria-controls="footer-accordion-content"><span><strong>Footer</strong><small id="footer-status">Disabled</small></span><i aria-hidden="true">⌄</i></button>',
    '<div class="overlay-accordion-content" id="footer-accordion-content" hidden>',
    '<label class="settings-switch-row"><span>Show footer</span><input id="footer-enabled" type="checkbox"><i aria-hidden="true"></i></label>',
    '<div class="header-footer-options" id="footer-options">',
    '<section class="settings-section"><label class="settings-field"><span>Text</span><input id="footer-text" type="text" maxlength="1000" placeholder="Footer text"></label>',
    '<div class="settings-logo-row"><label class="settings-field"><span>Logo asset</span><select id="footer-logo"><option value="">No logo</option></select></label><div class="settings-logo-actions"><button type="button" class="button button-secondary settings-upload-logo" id="footer-upload-logo">Add logo</button><input id="footer-logo-file" type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,image/avif" hidden></div></div>',
    '<span class="settings-logo-status" id="footer-logo-status">Optional image stored in this presentation.</span>',
    '<label class="settings-field"><span>Logo size</span><div class="settings-number-unit"><input id="footer-logo-size" type="number" min="12" max="256" step="1"><span>px</span></div></label>',
    '<label class="settings-switch-row settings-logo-swap"><span>Place logo on the right</span><input id="footer-logo-right" type="checkbox"><i aria-hidden="true"></i></label>',
    '<label class="settings-field settings-justify-field"><span>Content alignment <output id="footer-justify-value">Center</output></span><input id="footer-justify" type="range" min="0" max="100" step="1"></label></section>',
    '<section class="settings-section"><div class="settings-section-heading"><div><h3>Dimensions</h3><p>Width and height in slide pixels</p></div></div><div class="overlay-dimensions-grid"><label class="settings-field"><span>Width</span><div class="settings-number-unit"><input id="footer-width" type="number" min="80" step="1"><span>px</span></div></label><label class="settings-field"><span>Height</span><div class="settings-number-unit"><input id="footer-height" type="number" min="32" step="1"><span>px</span></div></label></div></section>',
    '<section class="settings-section"><div class="settings-section-heading"><div><h3>Style</h3><p>Typography, colors and surface</p></div></div><div class="overlay-style-preset-grid" id="footer-style-presets"></div><div id="footer-customize-slot"></div></section>',
    '</div></div></section>'
  ].join("");

  const get = <T extends HTMLElement>(selector: string): T => {
    const element = container.querySelector<T>(selector);
    if (!element) throw new Error("Missing presentation setting control: " + selector);
    return element;
  };

  function bindAccordion(triggerId: string, panelId: string): void {
    const trigger = get<HTMLButtonElement>("#" + triggerId);
    const panel = get<HTMLElement>("#" + panelId);
    trigger.addEventListener("click", () => {
      panel.hidden = !panel.hidden;
      trigger.setAttribute("aria-expanded", String(!panel.hidden));
      actions.onContentChange?.();
    });
  }
  bindAccordion("counter-accordion-trigger", "counter-accordion-content");
  bindAccordion("header-accordion-trigger", "header-accordion-content");
  bindAccordion("footer-accordion-trigger", "footer-accordion-content");

  const counterEnabled = get<HTMLInputElement>("#overlay-enabled");
  const counterOptions = get<HTMLDivElement>("#overlay-settings-options");
  const counterSafeMargin = get<HTMLInputElement>("#overlay-safe-margin");
  const counterPresetGrid = get<HTMLElement>("#overlay-preset-grid");
  const counterPositionGrid = get<HTMLElement>("#overlay-position-grid");
  const counterFormatPicker = get<HTMLElement>("#overlay-format-picker");
  const counterStatus = get<HTMLElement>("#counter-status");
  counterEnabled.checked = counter.enabled;
  counterOptions.hidden = !counter.enabled;
  counterSafeMargin.value = String(counter.safeMargin);

  mountPositionGrid(counterPositionGrid, counter.bounds, renderCounterPosition);
  const counterStyleEditor = mountStyleEditor(
    get("#counter-customize-slot"), counter.style, notify
  );
  mountStylePresets(
    counterPresetGrid, counter.style, palette, notify, "counter",
    () => counterStyleEditor.update()
  );

  mountHeaderFooterEditor(header, "header", notify);
  mountHeaderFooterEditor(footer, "footer", notify);

  function renderPresetSelection(): void {
    counterPresetGrid.querySelectorAll<HTMLButtonElement>(".overlay-style-preset-card").forEach((button) => {
      const preset = presets.find((item) => item.id === button.dataset.preset);
      button.classList.toggle("is-selected", Boolean(preset && stylesEqual(counter.style, preset.style)));
    });
  }
  function renderCounterFormat(): void {
    counterFormatPicker.querySelectorAll<HTMLButtonElement>("[data-format]").forEach((button) => {
      const selected = button.dataset.format === counter.format;
      button.classList.toggle("is-selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
  }
  function renderCounterPosition(): void {
    renderPositionSelection(counterPositionGrid, counter.bounds);
  }
  function renderStatuses(): void {
    counterStatus.textContent = counter.enabled ? "Enabled" : "Disabled";
    get("#header-status").textContent = header.enabled ? "Enabled" : "Disabled";
    get("#footer-status").textContent = footer.enabled ? "Enabled" : "Disabled";
    counterStatus.classList.toggle("is-enabled", counter.enabled);
    get("#header-status").classList.toggle("is-enabled", header.enabled);
    get("#footer-status").classList.toggle("is-enabled", footer.enabled);
  }
  function notify(): void {
    renderStatuses();
    renderPresetSelection();
    renderCounterFormat();
    renderCounterPosition();
    actions.onChange(cloneSettings(settings));
  }

  counterEnabled.addEventListener("change", () => {
    counter.enabled = counterEnabled.checked;
    counterOptions.hidden = !counter.enabled;
    notify();
    actions.onContentChange?.();
  });
  counterFormatPicker.querySelectorAll<HTMLButtonElement>("[data-format]").forEach((button) => {
    button.addEventListener("click", () => {
      counter.format = button.dataset.format === "current" ? "current" : "current-total";
      notify();
    });
  });
  counterSafeMargin.addEventListener("change", () => {
    counter.safeMargin = clampNumber(counterSafeMargin.value, 0, 256, counter.safeMargin);
    counterSafeMargin.value = String(counter.safeMargin);
    notify();
  });

  function mountHeaderFooterEditor(overlay: HeaderFooterOverlay, prefix: "header" | "footer", changed: () => void) {
    const enabled = get<HTMLInputElement>("#" + prefix + "-enabled");
    const options = get<HTMLElement>("#" + prefix + "-options");
    const text = get<HTMLInputElement>("#" + prefix + "-text");
    const logo = get<HTMLSelectElement>("#" + prefix + "-logo");
    const logoSize = get<HTMLInputElement>("#" + prefix + "-logo-size");
    const logoOnRight = get<HTMLInputElement>("#" + prefix + "-logo-right");
    const justify = get<HTMLInputElement>("#" + prefix + "-justify");
    const justifyValue = get<HTMLOutputElement>("#" + prefix + "-justify-value");
    const width = get<HTMLInputElement>("#" + prefix + "-width");
    const height = get<HTMLInputElement>("#" + prefix + "-height");
    const uploadButton = get<HTMLButtonElement>("#" + prefix + "-upload-logo");
    const fileInput = get<HTMLInputElement>("#" + prefix + "-logo-file");
    const logoStatus = get<HTMLElement>("#" + prefix + "-logo-status");
    const status = get<HTMLElement>("#" + prefix + "-status");

    enabled.checked = overlay.enabled;
    options.hidden = !overlay.enabled;
    text.value = overlay.text;
    logoSize.value = String(overlay.logoSize);
    if (overlay.logoOnRight === undefined) overlay.logoOnRight = overlay.layout === "logo-right";
    if (overlay.justify === undefined) overlay.justify = 50;
    delete overlay.layout;
    logoOnRight.checked = overlay.logoOnRight;
    justify.value = String(overlay.justify);

    function refreshLogoOptions(): void {
      const selected = overlay.logo ?? "";
      const paths = new Set(actions.getLogoAssets?.() ?? []);
      if (overlay.logo) paths.add(overlay.logo);
      logo.replaceChildren();
      const noLogo = document.createElement("option");
      noLogo.value = "";
      noLogo.textContent = "No logo";
      logo.append(noLogo);
      for (const path of paths) {
        const option = document.createElement("option");
        option.value = path;
        option.textContent = path.split("/").pop() ?? path;
        logo.append(option);
      }
      logo.value = selected;
      logoStatus.textContent = overlay.logo
        ? (overlay.logo.split("/").pop() ?? overlay.logo)
        : "Optional image stored in this presentation.";
    }
    function refreshDimensions(): void {
      width.value = String(Math.round(overlay.bounds.width * slideSize.width));
      height.value = String(Math.round(overlay.bounds.height * slideSize.height));
    }
    function refresh(): void {
      enabled.checked = overlay.enabled;
      options.hidden = !overlay.enabled;
      text.value = overlay.text;
      logoSize.value = String(overlay.logoSize);
      logoOnRight.checked = overlay.logoOnRight;
      justify.value = String(overlay.justify);
      updateJustifyLabel();
      refreshLogoOptions();
      refreshDimensions();
      status.textContent = overlay.enabled ? "Enabled" : "Disabled";
    }

    overlay.bounds.x = (1 - overlay.bounds.width) / 2;
    overlay.bounds.y = overlay.type === "header" ? 0.025 : 1 - overlay.bounds.height - 0.025;

    enabled.addEventListener("change", () => {
      overlay.enabled = enabled.checked;
      options.hidden = !overlay.enabled;
      changed();
      actions.onContentChange?.();
    });
    text.addEventListener("input", () => {
      overlay.text = text.value.slice(0, 1000);
      changed();
    });
    logo.addEventListener("change", () => {
      overlay.logo = logo.value || undefined;
      refreshLogoOptions();
      changed();
    });
    logoSize.addEventListener("change", () => {
      overlay.logoSize = clampNumber(logoSize.value, 12, 256, overlay.logoSize);
      logoSize.value = String(overlay.logoSize);
      changed();
    });
    logoOnRight.addEventListener("change", () => {
      overlay.logoOnRight = logoOnRight.checked;
      changed();
    });
    function updateJustifyLabel(): void {
      const value = Number(justify.value);
      justifyValue.value = value === 50 ? "Center" : value < 50 ? value + " · Left" : value + " · Right";
    }
    justify.addEventListener("input", () => {
      overlay.justify = clampNumber(justify.value, 0, 100, 50);
      updateJustifyLabel();
      changed();
    });
    width.addEventListener("change", () => {
      const pixels = clampNumber(width.value, 80, slideSize.width, overlay.bounds.width * slideSize.width);
      overlay.bounds.width = pixels / slideSize.width;
      overlay.bounds.x = (1 - overlay.bounds.width) / 2;
      refreshDimensions();
      changed();
    });
    height.addEventListener("change", () => {
      const maximumHeight = slideSize.height * 0.975;
      const pixels = clampNumber(height.value, 32, maximumHeight, overlay.bounds.height * slideSize.height);
      overlay.bounds.height = pixels / slideSize.height;
      overlay.bounds.y = overlay.type === "header" ? 0.025 : 1 - overlay.bounds.height - 0.025;
      refreshDimensions();
      changed();
    });

    uploadButton.disabled = !actions.onAddLogo;
    uploadButton.addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", async () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
      const supportedImage = ["png", "jpg", "jpeg", "webp", "gif", "svg", "avif"].includes(extension);
      if (!file.type.startsWith("image/") || !supportedImage || file.size > 10 * 1024 * 1024) {
        logoStatus.textContent = "Choose an image smaller than 10 MB.";
        fileInput.value = "";
        return;
      }
      if (!actions.onAddLogo) {
        logoStatus.textContent = "Image upload is unavailable.";
        return;
      }
      uploadButton.disabled = true;
      logoStatus.textContent = "Adding image…";
      try {
        overlay.logo = await actions.onAddLogo(file);
        refreshLogoOptions();
        changed();
      } catch {
        logoStatus.textContent = "Could not add this image.";
      } finally {
        uploadButton.disabled = false;
        fileInput.value = "";
      }
    });

    refresh();
    const styleEditor = mountStyleEditor(
      get("#" + prefix + "-customize-slot"), overlay.style,
      () => { renderStylePresets(); changed(); }
    );
    const renderStylePresets = mountStylePresets(
      get<HTMLElement>("#" + prefix + "-style-presets"), overlay.style, palette, changed, "text",
      () => styleEditor.update()
    );
  }

  function mountStylePresets(
    target: HTMLElement,
    style: SlideCounterOverlayStyle,
    themePalette: DocumentOverlayPalette,
    changed: () => void,
    previewType: "counter" | "text",
    onApplied?: () => void
  ): () => void {
    const localPresets = createStylePresets(themePalette);
    for (const preset of localPresets) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "overlay-style-preset-card";
      button.dataset.preset = preset.id;
      const preview = document.createElement("span");
      preview.className = "overlay-style-preview";
      preview.style.backgroundColor = themePalette.background;
      const sample = document.createElement("span");
      sample.className = "overlay-style-preview-surface";
      applyPreviewStyle(sample, preset.style);
      if (previewType === "counter") {
        renderCounterPreview(sample, "current-total");
      } else {
        const mark = document.createElement("i");
        mark.className = "overlay-style-preview-mark";
        const line = document.createElement("span");
        line.className = "overlay-style-preview-line";
        const accent = document.createElement("i");
        accent.className = "overlay-style-preview-accent";
        mark.style.backgroundColor = themePalette.accent2;
        line.style.backgroundColor = preset.style.textColor;
        accent.style.backgroundColor = themePalette.accent3;
        sample.append(mark, line, accent);
      }
      preview.append(sample);
      const copy = document.createElement("span");
      copy.className = "overlay-style-preset-copy";
      const title = document.createElement("strong");
      title.textContent = preset.name;
      const description = document.createElement("small");
      description.textContent = preset.description;
      copy.append(title, description);
      button.append(preview, copy);
      button.addEventListener("click", () => {
        Object.assign(style, preset.style);
        renderSelection();
        onApplied?.();
        changed();
      });
      target.append(button);
    }
    function renderSelection(): void {
      target.querySelectorAll<HTMLButtonElement>(".overlay-style-preset-card").forEach((button) => {
        const preset = localPresets.find((item) => item.id === button.dataset.preset);
        button.classList.toggle("is-selected", Boolean(preset && stylesEqual(style, preset.style)));
      });
    }
    renderSelection();
    return renderSelection;
  }

  function mountPositionGrid(target: HTMLElement, bounds: PresentationOverlay["bounds"], onSelect: () => void): void {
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
        const marginX = 0.035, marginY = 0.04;
        const maxX = Math.max(0, 1 - bounds.width);
        const maxY = Math.max(0, 1 - bounds.height);
        const x = position.column === 0 ? marginX : position.column === 1
          ? (1 - bounds.width) / 2 : 1 - bounds.width - marginX;
        const y = position.row === 0 ? marginY : position.row === 1
          ? (1 - bounds.height) / 2 : 1 - bounds.height - marginY;
        bounds.x = Math.min(maxX, Math.max(0, x));
        bounds.y = Math.min(maxY, Math.max(0, y));
        renderPositionSelection(target, bounds);
        onSelect();
      });
      target.append(button);
    });
    renderPositionSelection(target, bounds);
  }

  function mountStyleEditor(
    target: HTMLElement,
    style: SlideCounterOverlayStyle,
    changed: () => void
  ) {
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "appearance-editor-trigger";
    trigger.setAttribute("aria-expanded", "false");
    trigger.innerHTML = '<strong>Customize style</strong><span class="appearance-trigger-chevron" aria-hidden="true">⌄</span>';
    const editor = document.createElement("div");
    editor.className = "overlay-style-editor";
    editor.hidden = true;
    editor.innerHTML = [
      '<div class="style-editor-color-row">',
      '<label class="style-editor-color"><span>Text</span><input data-style="textColor" type="color"></label>',
      '<label class="style-editor-color"><span>Fill</span><input data-style="backgroundColor" type="color"></label>',
      '<label class="style-editor-color"><span>Border</span><input data-style="borderColor" type="color"></label>',
      '</div>',
      '<div class="style-editor-control-row">',
      '<label class="appearance-control"><span>Font</span><select data-style="fontFamily"><option value="system">System</option><option value="serif">Serif</option><option value="monospace">Mono</option></select></label>',
      '<label class="appearance-control"><span>Size</span><input data-style="fontSize" type="number" min="6" max="128" step="1"></label>',
      '<label class="appearance-control"><span>Weight</span><select data-style="fontWeight"><option value="400">Regular</option><option value="500">Medium</option><option value="600">Semibold</option><option value="700">Bold</option></select></label>',
      '</div>',
      '<div class="style-editor-control-row style-editor-shape-row">',
      '<label class="appearance-control"><span>Align</span><select data-style="textAlign"><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option></select></label>',
      '<label class="appearance-control"><span>Opacity %</span><input data-style="backgroundOpacity" type="number" min="0" max="100" step="5"></label>',
      '<label class="appearance-control"><span>Radius</span><input data-style="borderRadius" type="number" min="0" max="128" step="1"></label>',
      '<label class="appearance-control"><span>Padding</span><input data-style="padding" type="number" min="0" max="48" step="1"></label>',
      '<label class="appearance-control"><span>Border px</span><input data-style="borderWidth" type="number" min="0" max="8" step="0.5"></label>',
      '<label class="appearance-shadow-toggle"><input data-style="shadow" type="checkbox"><span>Shadow</span></label>',
      '</div>'
    ].join("");
    target.append(trigger, editor);

    const controls = Array.from(editor.querySelectorAll<HTMLInputElement | HTMLSelectElement>("[data-style]"));
    function update(): void {
      controls.forEach((control) => {
        const key = control.dataset.style as keyof SlideCounterOverlayStyle;
        if (key === "backgroundOpacity") {
          control.value = String(Math.round(style.backgroundOpacity * 100));
        } else if (key === "shadow" && control instanceof HTMLInputElement) {
          control.checked = style.shadow;
        } else {
          control.value = String(style[key]);
        }
      });
    }
    function read(): void {
      style.textColor = (editor.querySelector<HTMLInputElement>('[data-style="textColor"]')!).value;
      style.backgroundColor = (editor.querySelector<HTMLInputElement>('[data-style="backgroundColor"]')!).value;
      style.borderColor = (editor.querySelector<HTMLInputElement>('[data-style="borderColor"]')!).value;
      style.fontFamily = (editor.querySelector<HTMLSelectElement>('[data-style="fontFamily"]')!).value as SlideCounterOverlayStyle["fontFamily"];
      style.fontSize = clampNumber(editor.querySelector<HTMLInputElement>('[data-style="fontSize"]')!.value, 6, 128, style.fontSize);
      style.fontWeight = Number(editor.querySelector<HTMLSelectElement>('[data-style="fontWeight"]')!.value) as SlideCounterOverlayStyle["fontWeight"];
      style.textAlign = editor.querySelector<HTMLSelectElement>('[data-style="textAlign"]')!.value as SlideCounterOverlayStyle["textAlign"];
      style.backgroundOpacity = clampNumber(editor.querySelector<HTMLInputElement>('[data-style="backgroundOpacity"]')!.value, 0, 100, Math.round(style.backgroundOpacity * 100)) / 100;
      style.borderRadius = clampNumber(editor.querySelector<HTMLInputElement>('[data-style="borderRadius"]')!.value, 0, 128, style.borderRadius);
      style.padding = clampNumber(editor.querySelector<HTMLInputElement>('[data-style="padding"]')!.value, 0, 48, style.padding);
      style.borderWidth = clampNumber(editor.querySelector<HTMLInputElement>('[data-style="borderWidth"]')!.value, 0, 8, style.borderWidth);
      style.shadow = editor.querySelector<HTMLInputElement>('[data-style="shadow"]')!.checked;
      changed();
    }
    controls.forEach((control) => {
      control.addEventListener("input", read);
      control.addEventListener("change", () => { read(); update(); });
    });
    trigger.addEventListener("click", () => {
      editor.hidden = !editor.hidden;
      trigger.setAttribute("aria-expanded", String(!editor.hidden));
      actions.onContentChange?.();
    });
    update();
    return {
      update,
      close: () => {
        editor.hidden = true;
        trigger.setAttribute("aria-expanded", "false");
      }
    };
  }

  function renderPositionSelection(target: HTMLElement, bounds: PresentationOverlay["bounds"]): void {
    const marginX = 0.035, marginY = 0.04;
    const anchors = POSITIONS.map((position) => ({
      id: position.id,
      x: position.column === 0 ? marginX : position.column === 1
        ? (1 - bounds.width) / 2 : 1 - bounds.width - marginX,
      y: position.row === 0 ? marginY : position.row === 1
        ? (1 - bounds.height) / 2 : 1 - bounds.height - marginY
    }));
    const nearest = anchors.reduce((best, item) => {
      const distance = Math.hypot(item.x - bounds.x, item.y - bounds.y);
      return distance < best.distance ? { id: item.id, distance } : best;
    }, { id: "", distance: Number.POSITIVE_INFINITY });
    target.querySelectorAll<HTMLButtonElement>(".overlay-position-option").forEach((button) => {
      button.classList.toggle("is-selected", button.dataset.position === nearest.id && nearest.distance < 0.035);
    });
  }

  function destroy(): void { container.replaceChildren(); }
  renderStatuses();
  renderPresetSelection();
  renderCounterFormat();
  renderCounterPosition();
  return { destroy };
}

function cloneSettings(settings: PresentationSettings): PresentationSettings {
  return { overlays: settings.overlays.map(cloneOverlay) };
}
function cloneOverlay<T extends PresentationOverlay>(overlay: T): T {
  return {
    ...overlay,
    bounds: { ...overlay.bounds },
    style: { ...overlay.style }
  } as T;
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
  element.style.fontFamily = style.fontFamily === "serif" ? "Georgia, serif"
    : style.fontFamily === "monospace" ? "ui-monospace, SFMono-Regular, Menlo, monospace"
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
