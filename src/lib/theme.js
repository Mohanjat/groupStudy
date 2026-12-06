export const THEME_KEY = "focuscrew-theme";

export function systemTheme() {
  if (typeof window === "undefined" || !window.matchMedia) return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

// A stored value is an explicit choice; without one the system preference wins.
export function readTheme() {
  const stored = typeof window === "undefined" ? null : localStorage.getItem(THEME_KEY);
  const hasOverride = stored === "dark" || stored === "light";
  return { theme: hasOverride ? stored : systemTheme(), hasOverride };
}

export function applyTheme(theme) {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", theme === "dark");
}

export function subscribeToSystemTheme(onChange) {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const handler = (event) => onChange(event.matches ? "dark" : "light");
  media.addEventListener("change", handler);
  return () => media.removeEventListener("change", handler);
}