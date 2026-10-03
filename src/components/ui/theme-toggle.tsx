"use client";

import { useEffect } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { applyTheme, currentPref, cycleTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

export function ThemeToggle({ className }: { className?: string }) {
  // In "system" mode, follow OS changes live.
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => currentPref() === "system" && applyTheme("system");
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  // All icons are rendered and CSS shows the one matching <html data-theme-pref>,
  // so server and client markup always match.
  return (
    <button
      type="button"
      onClick={cycleTheme}
      title="Theme: light → dark → system"
      className={cn(
        "grid size-11 place-items-center rounded-control border border-line text-fg-muted transition-colors duration-150 hover:border-line-strong hover:bg-surface-2 hover:text-fg",
        className,
      )}
    >
      <Sun className="hidden size-[18px] pref-light:block" aria-hidden />
      <Moon className="hidden size-[18px] pref-dark:block" aria-hidden />
      <Monitor className="hidden size-[18px] pref-system:block" aria-hidden />
      <span className="sr-only">
        Change theme. Current:
        <span className="hidden pref-light:inline"> light</span>
        <span className="hidden pref-dark:inline"> dark</span>
        <span className="hidden pref-system:inline"> system</span>
      </span>
    </button>
  );
}
