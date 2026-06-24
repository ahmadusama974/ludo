import { Moon, Sun } from "lucide-react";
import type { Theme } from "../../stores/theme";

interface Props {
  theme: Theme;
  onToggle: () => void;
}

export function ThemeToggle({ theme, onToggle }: Props) {
  const dark = theme === "dark";

  return (
    <button
      onClick={onToggle}
      className="fixed bottom-4 right-4 z-[60] grid h-11 w-11 place-items-center rounded-lg border border-slate-200 bg-white text-slate-900 shadow-token transition hover:-translate-y-0.5 hover:bg-slate-50"
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "Light mode" : "Dark mode"}
    >
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
