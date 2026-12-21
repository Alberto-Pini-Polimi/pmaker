import { messages, type MessageKey } from "./messages";

/**
 * Interface languages. English is the source language: every message key is
 * the English text itself, and the catalog provides French and Italian.
 */
export type Language = "en" | "fr" | "it";

export const SUPPORTED_LANGUAGES: ReadonlyArray<{ id: Language; label: string }> = [
  { id: "fr", label: "Français" },
  { id: "it", label: "Italiano" },
  { id: "en", label: "English" }
];

const STORAGE_KEY = "pmaker-language";
type MessageParams = Record<string, string | number>;
type LanguageListener = (language: Language) => void;

const listeners = new Set<LanguageListener>();
let currentLanguage: Language = readInitialLanguage();
document.documentElement.lang = currentLanguage;

export type { MessageKey };

function isLanguage(value: unknown): value is Language {
  return value === "en" || value === "fr" || value === "it";
}

function readInitialLanguage(): Language {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (isLanguage(stored)) return stored;
  } catch {
    // Storage can be blocked; fall back to the browser language.
  }
  const browser = (navigator.language || "en").slice(0, 2).toLowerCase();
  return isLanguage(browser) ? browser : "en";
}

export function getLanguage(): Language {
  return currentLanguage;
}

/** Changes the interface language, remembers it and notifies listeners. */
export function setLanguage(language: Language): void {
  if (language === currentLanguage) return;
  currentLanguage = language;
  document.documentElement.lang = language;
  try {
    localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // The language stays active for the current page session.
  }
  listeners.forEach((listener) => listener(language));
}

export function onLanguageChange(listener: LanguageListener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Translates a message. `{name}` placeholders are replaced by `params`. */
export function t(key: MessageKey, params?: MessageParams): string {
  const entry = messages[key] as { fr: string; it: string };
  const template = currentLanguage === "en" ? key : entry[currentLanguage];
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match
  );
}

/** Picks the singular or plural message for a count. */
export function tCount(count: number, one: MessageKey, other: MessageKey): string {
  return t(count === 1 ? one : other, { count });
}

type TranslatableAttribute = "title" | "aria-label" | "placeholder";

/**
 * Markup helpers for static templates. They mark an element so that
 * `applyTranslations` can fill (and later refresh) its text or attribute.
 */
export function i18nText(key: MessageKey): string {
  return `data-i18n="${escapeAttribute(key)}"`;
}

export function i18nAttr(attribute: TranslatableAttribute, key: MessageKey): string {
  return `data-i18n-${attribute}="${escapeAttribute(key)}"`;
}

const ATTRIBUTES: TranslatableAttribute[] = ["title", "aria-label", "placeholder"];

/** Fills every marked element below `root` in the current language. */
export function applyTranslations(root: ParentNode): void {
  root.querySelectorAll<HTMLElement>("[data-i18n]").forEach((element) => {
    const key = element.dataset.i18n;
    if (key && key in messages) element.textContent = t(key as MessageKey);
  });
  for (const attribute of ATTRIBUTES) {
    root.querySelectorAll<HTMLElement>(`[data-i18n-${attribute}]`).forEach((element) => {
      const key = element.getAttribute(`data-i18n-${attribute}`);
      if (key && key in messages) element.setAttribute(attribute, t(key as MessageKey));
    });
  }
}

function escapeAttribute(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
}
