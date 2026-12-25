import { useEffect, useState } from "react";
import { getStoredTheme, setTheme as writeTheme, type Theme } from "@/lib/theme";

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>("dark");
  useEffect(() => {
    setThemeState(getStoredTheme());
  }, []);
  const toggle = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setThemeState(next);
    writeTheme(next);
  };
  const set = (t: Theme) => {
    setThemeState(t);
    writeTheme(t);
  };
  return { theme, toggle, setTheme: set };
}
