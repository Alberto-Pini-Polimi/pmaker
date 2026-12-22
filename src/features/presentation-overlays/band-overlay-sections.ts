import {
  createDefaultBandOverlay,
  type BandOverlay,
  type PresentationOverlay,
  type PresentationSettings
} from "../../core/model/deck-manifest";
import { t } from "../../i18n/i18n";

export interface BandOverlaySectionsActions {
  /** Slide currently open in the editor. */
  slideId(): string | undefined;
  onChange(settings: PresentationSettings): void;
  onContentChange?(): void;
  /** Stores the logo in the presentation and returns its archive path. */
  saveLogo(type: "header" | "footer", fileName: string, bytes: Uint8Array): string;
}

export interface BandOverlaySectionsHandle {
  /** Refresh the "visible on this slide" switches after a slide change. */
  refresh(): void;
}

/**
 * Header and footer sections of the Overlays sidebar, plus the per-slide
 * visibility of every general overlay. Appended after the counter section.
 */
export function mountBandOverlaySections(
  container: HTMLElement,
  settings: PresentationSettings,
  actions: BandOverlaySectionsActions
): BandOverlaySectionsHandle {
  const bands = (["header", "footer"] as const).map((type) => {
    let band = settings.overlays.find((overlay): overlay is BandOverlay => overlay.type === type);
    if (!band) {
      band = createDefaultBandOverlay(type);
      settings.overlays.push(band);
    }
    return band;
  });

  const wrapper = document.createElement("div");
  wrapper.className = "band-overlay-sections";
  container.append(wrapper);

  for (const band of bands) wrapper.append(renderBandSection(band));

  const visibility = document.createElement("section");
  visibility.className = "overlay-accordion overlay-visibility";
  visibility.innerHTML =
    '<div class="overlay-visibility-heading"><strong>' + t("On this slide") + '</strong><small>' +
    t("Hide a general overlay on the open slide only.") + '</small></div><div class="overlay-visibility-list"></div>';
  wrapper.append(visibility);
  const visibilityList = visibility.querySelector<HTMLElement>(".overlay-visibility-list")!;

  function overlayName(overlay: PresentationOverlay): string {
    return overlay.type === "header" ? t("Header") : overlay.type === "footer" ? t("Footer") : t("Slide counter");
  }

  function renderVisibility(): void {
    const slideId = actions.slideId();
    visibilityList.replaceChildren();
    const enabled = settings.overlays.filter((overlay) => overlay.enabled);
    visibility.hidden = !slideId || enabled.length === 0;
    if (!slideId) return;
    for (const overlay of enabled) {
      const row = document.createElement("label");
      row.className = "settings-switch-row";
      const name = document.createElement("span");
      name.textContent = overlayName(overlay);
      const input = document.createElement("input");
      input.type = "checkbox";
      input.dataset.overlayVisibility = overlay.id;
      input.checked = !overlay.hiddenOn?.includes(slideId);
      const toggle = document.createElement("i");
      toggle.setAttribute("aria-hidden", "true");
      row.append(name, input, toggle);
      input.addEventListener("change", () => {
        const hidden = new Set(overlay.hiddenOn ?? []);
        if (input.checked) hidden.delete(slideId);
        else hidden.add(slideId);
        if (hidden.size) overlay.hiddenOn = [...hidden];
        else delete overlay.hiddenOn;
        actions.onChange(settings);
      });
      visibilityList.append(row);
    }
  }

  function renderBandSection(band: BandOverlay): HTMLElement {
    const type = band.type;
    const title = type === "header" ? t("Header") : t("Footer");
    const section = document.createElement("section");
    section.className = "overlay-accordion";
    section.dataset.band = type;
    section.innerHTML = [
      '<button type="button" class="overlay-accordion-trigger" aria-expanded="false"><span><strong>' + title + '</strong><small class="band-status"></small></span><i aria-hidden="true">⌄</i></button>',
      '<div class="overlay-accordion-content" hidden>',
      '<label class="settings-switch-row"><span>' + (type === "header" ? t("Show header") : t("Show footer")) + '</span><input class="band-enabled" type="checkbox"><i aria-hidden="true"></i></label>',
      '<div class="band-options">',
      '<section class="settings-section"><div class="settings-section-heading"><div><h3>' + t("Texts") + '</h3><p>' + t("Use {title}, {chapter}, {slide}, {total} or {date}.") + '</p></div></div>',
      '<div class="band-text-grid">',
      '<label class="settings-field"><span>' + t("Left") + '</span><input class="band-text" data-key="left" type="text" maxlength="300"></label>',
      '<label class="settings-field"><span>' + t("Center") + '</span><input class="band-text" data-key="center" type="text" maxlength="300"></label>',
      '<label class="settings-field"><span>' + t("Right") + '</span><input class="band-text" data-key="right" type="text" maxlength="300"></label>',
      '</div></section>',
      '<section class="settings-section"><div class="settings-section-heading"><div><h3>' + t("Logo") + '</h3><p>' + t("PNG, JPG, SVG or WebP image") + '</p></div></div>',
      '<div class="band-logo-row"><span class="band-logo-preview"></span><button type="button" class="button button-secondary band-logo-pick">' + t("Choose a logo") + '</button><button type="button" class="button button-secondary band-logo-remove">' + t("Remove") + '</button><input class="band-logo-input" type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" hidden></div>',
      '<div class="settings-format-picker band-logo-side" role="group" aria-label="' + t("Logo side") + '"><button type="button" class="settings-format-option" data-side="left">' + t("Left") + '</button><button type="button" class="settings-format-option" data-side="right">' + t("Right") + '</button></div>',
      '</section>',
      '<section class="settings-section"><div class="settings-section-heading"><div><h3>' + t("Appearance") + '</h3><p>' + t("Follows the global style unless you choose your own colours.") + '</p></div></div>',
      '<div class="band-field-grid">',
      '<label class="settings-field"><span>' + t("Height") + '</span><div class="settings-number-unit"><input class="band-number" data-key="height" type="number" min="16" max="240" step="2"><span>px</span></div></label>',
      '<label class="settings-field"><span>' + t("Text size") + '</span><div class="settings-number-unit"><input class="band-number" data-key="fontSize" type="number" min="8" max="48" step="1"><span>px</span></div></label>',
      '<label class="settings-field"><span>' + t("Background opacity") + '</span><div class="settings-number-unit"><input class="band-number" data-key="backgroundOpacity" type="number" min="0" max="100" step="5"><span>%</span></div></label>',
      '<label class="settings-field"><span>' + t("Reserved space") + '</span><div class="settings-number-unit"><input class="band-number" data-key="safeMargin" type="number" min="0" max="128" step="1"><span>px</span></div></label>',
      '</div>',
      '<label class="settings-switch-row"><span>' + t("Separator line") + '</span><input class="band-divider" type="checkbox"><i aria-hidden="true"></i></label>',
      '<label class="settings-switch-row"><span>' + t("Custom colours") + '</span><input class="band-custom" type="checkbox"><i aria-hidden="true"></i></label>',
      '<div class="band-field-grid band-colors">',
      '<label class="settings-field"><span>' + t("Text") + '</span><input class="band-color" data-key="textColor" type="color"></label>',
      '<label class="settings-field"><span>' + t("Background") + '</span><input class="band-color" data-key="backgroundColor" type="color"></label>',
      '</div>',
      '</section>',
      '</div></div>'
    ].join("");

    const q = <T extends HTMLElement>(selector: string) => section.querySelector<T>(selector)!;
    const trigger = q<HTMLButtonElement>(".overlay-accordion-trigger");
    const panel = q<HTMLElement>(".overlay-accordion-content");
    const status = q<HTMLElement>(".band-status");
    const enabled = q<HTMLInputElement>(".band-enabled");
    const options = q<HTMLElement>(".band-options");
    const logoInput = q<HTMLInputElement>(".band-logo-input");
    const logoPreview = q<HTMLElement>(".band-logo-preview");
    const removeLogo = q<HTMLButtonElement>(".band-logo-remove");
    const custom = q<HTMLInputElement>(".band-custom");
    const colors = q<HTMLElement>(".band-colors");
    const divider = q<HTMLInputElement>(".band-divider");

    function sync(): void {
      enabled.checked = band.enabled;
      options.hidden = !band.enabled;
      status.textContent = band.enabled ? t("Enabled") : t("Disabled");
      status.classList.toggle("is-enabled", band.enabled);
      section.querySelectorAll<HTMLInputElement>(".band-text").forEach((input) => {
        input.value = band[input.dataset.key as "left" | "center" | "right"];
      });
      section.querySelectorAll<HTMLInputElement>(".band-number").forEach((input) => {
        const key = input.dataset.key!;
        input.value = key === "backgroundOpacity" ? String(Math.round(band.style.backgroundOpacity * 100))
          : key === "fontSize" ? String(band.style.fontSize)
          : String(band[key as "height" | "safeMargin"]);
      });
      section.querySelectorAll<HTMLInputElement>(".band-color").forEach((input) => {
        input.value = band.style[input.dataset.key as "textColor" | "backgroundColor"];
      });
      section.querySelectorAll<HTMLButtonElement>("[data-side]").forEach((button) => {
        const selected = button.dataset.side === band.logoSide;
        button.classList.toggle("is-selected", selected);
        button.setAttribute("aria-pressed", String(selected));
      });
      logoPreview.textContent = band.logo ? band.logo.split("/").pop()! : t("No logo");
      removeLogo.hidden = !band.logo;
      custom.checked = band.style.colors === "custom";
      colors.hidden = !custom.checked;
      divider.checked = band.style.divider;
    }

    function changed(): void {
      sync();
      actions.onChange(settings);
      renderVisibility();
    }

    trigger.addEventListener("click", () => {
      panel.hidden = !panel.hidden;
      trigger.setAttribute("aria-expanded", String(!panel.hidden));
      actions.onContentChange?.();
    });
    enabled.addEventListener("change", () => {
      band.enabled = enabled.checked;
      changed();
      actions.onContentChange?.();
    });
    section.querySelectorAll<HTMLInputElement>(".band-text").forEach((input) => {
      input.addEventListener("input", () => {
        band[input.dataset.key as "left" | "center" | "right"] = input.value.slice(0, 300);
        actions.onChange(settings);
      });
    });
    section.querySelectorAll<HTMLInputElement>(".band-number").forEach((input) => {
      input.addEventListener("change", () => {
        const key = input.dataset.key!;
        const value = Number(input.value);
        if (!Number.isFinite(value)) return sync();
        if (key === "height") band.height = clamp(value, 16, 240);
        else if (key === "safeMargin") band.safeMargin = clamp(value, 0, 128);
        else if (key === "fontSize") band.style.fontSize = clamp(value, 8, 48);
        else band.style.backgroundOpacity = clamp(value, 0, 100) / 100;
        changed();
      });
    });
    section.querySelectorAll<HTMLInputElement>(".band-color").forEach((input) => {
      input.addEventListener("input", () => {
        band.style[input.dataset.key as "textColor" | "backgroundColor"] = input.value.toUpperCase();
        actions.onChange(settings);
      });
    });
    custom.addEventListener("change", () => {
      band.style.colors = custom.checked ? "custom" : "theme";
      changed();
      actions.onContentChange?.();
    });
    divider.addEventListener("change", () => {
      band.style.divider = divider.checked;
      changed();
    });
    section.querySelectorAll<HTMLButtonElement>("[data-side]").forEach((button) => {
      button.addEventListener("click", () => {
        band.logoSide = button.dataset.side === "left" ? "left" : "right";
        changed();
      });
    });
    q<HTMLButtonElement>(".band-logo-pick").addEventListener("click", () => logoInput.click());
    logoInput.addEventListener("change", async () => {
      const file = logoInput.files?.[0];
      logoInput.value = "";
      if (!file) return;
      const bytes = new Uint8Array(await file.arrayBuffer());
      band.logo = actions.saveLogo(type, file.name, bytes);
      changed();
    });
    removeLogo.addEventListener("click", () => {
      delete band.logo;
      changed();
    });

    sync();
    return section;
  }

  renderVisibility();
  return { refresh: renderVisibility };
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, Math.round(value)));
}
