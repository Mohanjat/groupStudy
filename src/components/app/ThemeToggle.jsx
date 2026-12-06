import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { THEME_KEY, applyTheme, readTheme, subscribeToSystemTheme } from "@/lib/theme";

export function ThemeToggle({ withLabel = false }) {
  const [theme, setTheme] = useState("light");

  useEffect(() => {
    const current = readTheme();
    setTheme(current.theme);
    applyTheme(current.theme);
    // Follow the system while there is no explicit choice; a saved choice wins.
    return subscribeToSystemTheme((systemTheme) => {
      if (readTheme().hasOverride) return;
      setTheme(systemTheme);
      applyTheme(systemTheme);
    });
  }, []);

  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    applyTheme(next);
    localStorage.setItem(THEME_KEY, next);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Toggle theme"
      className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
    >
      {theme === "dark" ? <Sun className="h-4 w-4 shrink-0" /> : <Moon className="h-4 w-4 shrink-0" />}
      {withLabel && <span>{theme === "dark" ? "Light mode" : "Dark mode"}</span>}
    </button>
  );
}