export type Theme = "dark" | "light";

const STORAGE_KEY = "rag-theme";

export function getStoredTheme(): Theme {
  if (typeof window === "undefined") return "dark";
  const v = window.localStorage.getItem(STORAGE_KEY);
  return v === "light" ? "light" : "dark";
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.classList.remove("dark", "light");
  root.classList.add(theme);
}

export function setTheme(theme: Theme) {
  window.localStorage.setItem(STORAGE_KEY, theme);
  applyTheme(theme);
}


export const themeInitScript = `
(function(){try{
  var t = localStorage.getItem('rag-theme');
  if (t !== 'light') t = 'dark';
  var r = document.documentElement;
  r.classList.remove('dark','light');
  r.classList.add(t);
}catch(e){document.documentElement.classList.add('dark');}})();
`;
