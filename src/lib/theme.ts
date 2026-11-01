import { useEffect, useState } from "react";

export const themeInitScript = `try{if((localStorage.getItem('studychamp-theme')??localStorage.getItem('sprout-theme'))==='dark')document.documentElement.classList.add('dark')}catch(e){}`;

export function useTheme() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);
  function toggle() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("studychamp-theme", next ? "dark" : "light");
    } catch {
      /* ignore */
    }
  }
  return { dark, toggle };
}
