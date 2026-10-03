/*
 * Theme preference: "light" (default) | "dark" | "system".
 * <html data-theme> holds the resolved theme used by the CSS tokens;
 * <html data-theme-pref> holds the visitor's choice (used to pick the toggle icon).
 */
export type ThemePref = "light" | "dark" | "system";
export const THEME_ORDER: ThemePref[] = ["light", "dark", "system"];

/** Runs in <head> before first paint, so the saved theme never flashes. */
export const themeScript = `try{var p=localStorage.getItem("theme");if(p!=="dark"&&p!=="system")p="light";var d=p==="dark"||(p==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.dataset.theme=d?"dark":"light";r.dataset.themePref=p}catch(e){}`;

const THEME_COLORS = { dark: "#08090b", light: "#f7f7f4" };

export function currentPref(): ThemePref {
  const pref = document.documentElement.dataset.themePref;
  return pref === "dark" || pref === "system" ? pref : "light";
}

export function applyTheme(pref: ThemePref) {
  const dark =
    pref === "dark" ||
    (pref === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  const root = document.documentElement;
  root.dataset.theme = dark ? "dark" : "light";
  root.dataset.themePref = pref;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", dark ? THEME_COLORS.dark : THEME_COLORS.light);
  try {
    localStorage.setItem("theme", pref);
  } catch {
    // Storage can be unavailable (private mode); the change still applies for this visit.
  }
}

/** Light → Dark → System → Light. */
export function cycleTheme() {
  const next = THEME_ORDER[(THEME_ORDER.indexOf(currentPref()) + 1) % THEME_ORDER.length];
  applyTheme(next);
  return next;
}
