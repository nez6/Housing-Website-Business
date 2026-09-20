"use client";

import { useEffect, useState } from "react";

type Theme = "light" | "dark";

// Sets data-theme on <html>. The initial value is applied before paint by the inline script in layout.tsx.
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme | null>(null);
  useEffect(() => { setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light"); }, []);

  const toggle = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch { /* storage blocked: theme still applies for this visit */ }
    setTheme(next);
  };

  return (
    <button type="button" onClick={toggle} aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"} title={theme === "dark" ? "Light mode" : "Dark mode"} className="btn-ghost !px-3 text-base" suppressHydrationWarning>
      {theme === "dark" ? "☀" : "☾"}
    </button>
  );
}
