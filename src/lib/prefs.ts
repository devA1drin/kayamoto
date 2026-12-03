/** Device display preferences (theme + reading comfort). Saved only in this browser. */
export type Theme = "light" | "dark" | "auto";
export type TextSize = "normal" | "large" | "xlarge";
export type Spacing = "normal" | "relaxed";
export type ReadFont = "default" | "readable";
export interface DisplayPrefs { theme: Theme; size: TextSize; spacing: Spacing; font: ReadFont }
export const PREFS_KEY = "kaya:display";
export const PREFS_EVENT = "kaya-display";
export const defaultPrefs: DisplayPrefs = { theme: "light", size: "normal", spacing: "normal", font: "default" };

export function parsePrefs(raw: string | null): DisplayPrefs {
  try {
    const v = raw ? JSON.parse(raw) as Record<string, unknown> : {};
    return {
      theme: v.theme === "dark" || v.theme === "auto" ? v.theme : "light",
      size: v.size === "large" || v.size === "xlarge" ? v.size : "normal",
      spacing: v.spacing === "relaxed" ? "relaxed" : "normal",
      font: v.font === "readable" ? "readable" : "default",
    };
  } catch { return { ...defaultPrefs }; }
}

/** The theme actually shown: "auto" follows the device's light/dark setting. */
export function resolvedScheme(theme: Theme, prefersDark: boolean): "light" | "dark" {
  return theme === "dark" || (theme === "auto" && prefersDark) ? "dark" : "light";
}

export function applyPrefs(p: DisplayPrefs, root: HTMLElement = document.documentElement) {
  root.dataset.theme = p.theme;
  const dark = typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-color-scheme: dark)").matches;
  root.dataset.scheme = resolvedScheme(p.theme, dark);
  root.dataset.size = p.size;
  root.dataset.spacing = p.spacing;
  root.dataset.font = p.font;
}

/** Inline, pre-hydration script so the chosen theme and text size apply before first paint. */
export const PREFS_BOOT_SCRIPT = `try{var p=JSON.parse(localStorage.getItem(${JSON.stringify(PREFS_KEY)})||"{}"),d=document.documentElement;d.dataset.theme=p.theme==="dark"||p.theme==="auto"?p.theme:"light";d.dataset.scheme=p.theme==="dark"||(p.theme==="auto"&&window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches)?"dark":"light";d.dataset.size=p.size==="large"||p.size==="xlarge"?p.size:"normal";d.dataset.spacing=p.spacing==="relaxed"?"relaxed":"normal";d.dataset.font=p.font==="readable"?"readable":"default";}catch(e){}`;
