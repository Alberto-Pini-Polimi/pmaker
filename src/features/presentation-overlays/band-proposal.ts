import {
  createDefaultBandOverlay,
  createDefaultPresentationSettings,
  type BandOverlay,
  type PresentationSettings
} from "../../core/model/deck-manifest";

/** Header/footer design proposed by the AI together with a style. */
export type BandProposal = Partial<Record<"header" | "footer", Partial<Pick<BandOverlay, "enabled" | "left" | "center" | "right" | "height">> & {
  backgroundOpacity?: number;
  divider?: boolean;
}>>;

export const BAND_PROPOSAL_FORMAT =
  '"overlays":{"header":{"enabled":true,"left":"…","center":"…","right":"…","height":56,"backgroundOpacity":0,"divider":true},"footer":{…same keys…}}';

/** Keeps only valid fields of an AI answer. */
export function sanitizeBandProposal(value: unknown): BandProposal | undefined {
  if (!value || typeof value !== "object") return undefined;
  const result: BandProposal = {};
  for (const type of ["header", "footer"] as const) {
    const entry = (value as Record<string, unknown>)[type];
    if (!entry || typeof entry !== "object") continue;
    const record = entry as Record<string, unknown>;
    const band: NonNullable<BandProposal["header"]> = {};
    if (typeof record.enabled === "boolean") band.enabled = record.enabled;
    for (const key of ["left", "center", "right"] as const) {
      if (typeof record[key] === "string") band[key] = (record[key] as string).slice(0, 120);
    }
    if (typeof record.height === "number" && Number.isFinite(record.height)) band.height = Math.round(Math.min(120, Math.max(28, record.height)));
    if (typeof record.backgroundOpacity === "number" && Number.isFinite(record.backgroundOpacity)) {
      band.backgroundOpacity = Math.min(1, Math.max(0, record.backgroundOpacity));
    }
    if (typeof record.divider === "boolean") band.divider = record.divider;
    result[type] = band;
  }
  return result.header || result.footer ? result : undefined;
}

/** Applies a proposal to the presentation settings; colours keep following the theme. */
export function applyBandProposal(current: PresentationSettings | undefined, proposal: BandProposal): PresentationSettings {
  const settings: PresentationSettings = current ? structuredClone(current) : createDefaultPresentationSettings();
  for (const type of ["header", "footer"] as const) {
    const proposed = proposal[type];
    if (!proposed) continue;
    let band = settings.overlays.find((overlay): overlay is BandOverlay => overlay.type === type);
    if (!band) {
      band = createDefaultBandOverlay(type);
      settings.overlays.push(band);
    }
    if (proposed.enabled !== undefined) band.enabled = proposed.enabled;
    if (proposed.left !== undefined) band.left = proposed.left;
    if (proposed.center !== undefined) band.center = proposed.center;
    if (proposed.right !== undefined) band.right = proposed.right;
    if (proposed.height !== undefined) band.height = proposed.height;
    if (proposed.backgroundOpacity !== undefined) band.style.backgroundOpacity = proposed.backgroundOpacity;
    if (proposed.divider !== undefined) band.style.divider = proposed.divider;
    band.style.colors = "theme";
  }
  return settings;
}
