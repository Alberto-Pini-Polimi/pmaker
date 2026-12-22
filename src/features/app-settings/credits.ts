import { i18nText } from "../../i18n/i18n";

/** The people who created PMaker. */
export const CREATORS = ["Nathan BODIN", "Alberto PINI", "Mattia SICOLI"] as const;

export function i18nCredits(): string {
  return `<span ${i18nText("Created by")}></span> <strong>${CREATORS.join(" · ")}</strong>`;
}
