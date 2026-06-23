import { ScrollText } from "lucide-react";
import type { GameLogEntry } from "../../types/game";

interface Props {
  entries: GameLogEntry[];
}

export function GameLog({ entries }: Props) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white/90 p-4 shadow-token">
      <div className="mb-3 flex items-center gap-2 text-slate-950">
        <ScrollText size={18} />
        <h2 className="text-sm font-black uppercase tracking-normal">Game Log</h2>
      </div>
      <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
        {entries.length === 0 ? (
          <p className="text-sm font-semibold text-slate-500">No events yet.</p>
        ) : (
          entries.map((entry) => (
            <div key={entry.id} className="rounded-lg bg-slate-50 px-3 py-2">
              <p className="text-sm font-bold text-slate-800">{entry.message}</p>
              <p className="mt-0.5 text-[11px] font-semibold text-slate-400">
                {new Date(entry.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </p>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

