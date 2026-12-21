/**
 * Application appearance (light / dark / system). This is a user preference,
 * stored in the browser and never written into a presentation document.
 * index.html reads the same storage key before the app loads to avoid a
 * flash of the wrong theme.
 */
export type ThemePreference = "system" | "light" | "dark";

const STORAGE_KEY = "pmaker-theme";

export interface AppearanceController {
  getPreference(): ThemePreference;
  setPreference(preference: ThemePreference): void;
}

function isThemePreference(value: unknown): value is ThemePreference {
  return value === "system" || value === "light" || value === "dark";
}

function readThemePreference(): ThemePreference {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (isThemePreference(stored)) return stored;
  } catch {
    // The app still works when browser storage is unavailable.
  }
  return "system";
}

export function initAppearance(appShell: HTMLElement): AppearanceController {
  const systemColorScheme = window.matchMedia("(prefers-color-scheme: dark)");
  let preference = readThemePreference();

  function apply(): void {
    const resolved = preference === "system"
      ? (systemColorScheme.matches ? "dark" : "light")
      : preference;

    appShell.dataset.theme = resolved;
    document.body.dataset.pmakerTheme = resolved;
    document.documentElement.dataset.pmakerTheme = resolved;
    document.documentElement.style.colorScheme = resolved;
    document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute(
      "content", resolved === "dark" ? "#121620" : "#f5f6f8"
    );
  }

  systemColorScheme.addEventListener("change", () => {
    if (preference === "system") apply();
  });
  apply();

  return {
    getPreference: () => preference,
    setPreference(next) {
      preference = next;
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // The theme stays active for the current page session.
      }
      apply();
    }
  };
}
