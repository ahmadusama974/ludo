import { Moon, Sun } from "lucide-react";
import type { Theme } from "../../stores/theme";

interface Props {
  theme: Theme;
  onChange: (theme: Theme) => void;
}

export function ThemeToggle({ theme, onChange }: Props) {
  return (
    <div
      className="theme-toggle fixed bottom-4 right-4 z-[60] grid grid-cols-2 rounded-lg p-1 shadow-token"
      role="group"
      aria-label="Color theme"
    >
      <button
        type="button"
        onClick={() => onChange("light")}
        className={theme === "light" ? "theme-toggle-option is-active" : "theme-toggle-option"}
        aria-pressed={theme === "light"}
        title="Light mode"
      >
        <Sun size={16} />
        <span>Light</span>
      </button>
      <button
        type="button"
        onClick={() => onChange("dark")}
        className={theme === "dark" ? "theme-toggle-option is-active" : "theme-toggle-option"}
        aria-pressed={theme === "dark"}
        title="Dark mode"
      >
        <Moon size={16} />
        <span>Dark</span>
      </button>
    </div>
  );
}
