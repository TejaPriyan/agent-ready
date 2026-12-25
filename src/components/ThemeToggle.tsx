"use client";
import { useEffect, useState } from "react";

/** Dark/Light theme toggle button with sun/moon animation */
export default function ThemeToggle() {
  const [dark, setDark] = useState(true);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("agent-ready-theme");
      if (stored === "dark" || stored === "light") {
        setDark(stored === "dark");
        document.documentElement.setAttribute("data-theme", stored);
        return;
      }
    } catch {
      /* storage unavailable */
    }
    const prefersDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? true;
    setDark(prefersDark);
  }, []);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    const theme = next ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("agent-ready-theme", theme);
    } catch {
      /* storage unavailable */
    }
  };

  return (
    <button className="theme-toggle" onClick={toggle} aria-label={`Switch to ${dark ? "light" : "dark"} mode`} title={`Switch to ${dark ? "light" : "dark"} mode`}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {dark ? (
          // Sun icon
          <>
            <circle cx="12" cy="12" r="5" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
              const rad = (a * Math.PI) / 180;
              return <line key={a} x1={12 + 8 * Math.cos(rad)} y1={12 + 8 * Math.sin(rad)} x2={12 + 10 * Math.cos(rad)} y2={12 + 10 * Math.sin(rad)} />;
            })}
          </>
        ) : (
          // Moon icon
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        )}
      </svg>
    </button>
  );
}
