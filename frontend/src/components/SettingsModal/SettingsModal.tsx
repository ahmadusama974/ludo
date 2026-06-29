import { X } from "lucide-react";
import type { RuleSettings } from "../../types/game";

interface Props {
  open: boolean;
  rules: RuleSettings;
  onChange: (rules: RuleSettings) => void;
  onClose: () => void;
}

const toggles: { key: keyof RuleSettings; label: string }[] = [
  { key: "require_six_to_start", label: "Require 6 to start" },
  { key: "capture_required_to_enter_home", label: "Capture required for home" },
  { key: "extra_turn_on_six", label: "Extra turn on 6" },
  { key: "extra_turn_on_capture", label: "Extra turn on capture" },
  { key: "extra_turn_on_finish", label: "Extra turn on finish" },
  { key: "three_sixes_penalty", label: "Three sixes penalty" },
  { key: "safe_tile_captures", label: "Capture on safe tiles" },
  { key: "bot_six_boost_enabled", label: "Bot six boost" },
];

export function SettingsModal({ open, rules, onChange, onClose }: Props) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 px-4">
      <div className="w-full max-w-xl rounded-lg border border-white/60 bg-white p-5 shadow-board">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-black text-slate-950">Rules</h2>
            <p className="text-sm font-semibold text-slate-500">Room creator settings</p>
          </div>
          <button
            onClick={onClose}
            className="grid h-10 w-10 place-items-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            aria-label="Close settings"
            title="Close"
          >
            <X size={18} />
          </button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {toggles.map(({ key, label }) => (
            <label
              key={key}
              className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3"
            >
              <span className="text-sm font-bold text-slate-700">{label}</span>
              <input
                type="checkbox"
                checked={Boolean(rules[key])}
                onChange={(event) => onChange({ ...rules, [key]: event.target.checked })}
                className="h-5 w-5 accent-slate-900"
              />
            </label>
          ))}
          <label className="grid gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 sm:col-span-2">
            <span className="text-sm font-bold text-slate-700">Opening assist after missed turns</span>
            <input
              type="number"
              min={0}
              max={12}
              value={rules.opening_assist_after}
              onChange={(event) =>
                onChange({
                  ...rules,
                  opening_assist_after: Math.max(0, Math.min(12, Number(event.target.value) || 0)),
                })
              }
              className="h-11 rounded-lg border border-slate-200 bg-white px-3 text-sm font-black text-slate-900 outline-none focus:border-slate-900"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
