import { Volume2, VolumeX } from "lucide-react";

interface Props {
  enabled: boolean;
  onToggle: () => void;
}

export function SoundToggle({ enabled, onToggle }: Props) {
  return (
    <div
      className="sound-toggle fixed bottom-4 left-4 z-[60] grid grid-cols-2 rounded-lg p-1 shadow-token"
      role="group"
      aria-label="Sound effects"
    >
      <button
        type="button"
        onClick={() => {
          if (!enabled) onToggle();
        }}
        className={enabled ? "sound-toggle-option is-active" : "sound-toggle-option"}
        aria-pressed={enabled}
        title="Enable sounds"
      >
        <Volume2 size={16} />
        <span>On</span>
      </button>
      <button
        type="button"
        onClick={() => {
          if (enabled) onToggle();
        }}
        className={!enabled ? "sound-toggle-option is-active" : "sound-toggle-option"}
        aria-pressed={!enabled}
        title="Mute sounds"
      >
        <VolumeX size={16} />
        <span>Off</span>
      </button>
    </div>
  );
}
