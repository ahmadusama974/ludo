import { Trophy, X } from "lucide-react";
import type { GameState } from "../../types/game";
import { colorHex } from "../../utils/colors";

interface Props {
  state: GameState;
  open: boolean;
  onClose: () => void;
}

export function WinnerModal({ state, open, onClose }: Props) {
  if (!open) return null;
  const ranked = state.rankings
    .map((id) => state.players.find((player) => player.id === id))
    .filter(Boolean);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/55 px-4">
      <div className="w-full max-w-md rounded-lg border border-white/60 bg-white p-5 shadow-board">
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-lg bg-amber-100 text-amber-600">
              <Trophy size={24} />
            </span>
            <div>
              <h2 className="text-xl font-black text-slate-950">Rankings</h2>
              <p className="text-sm font-semibold text-slate-500">{state.status === "finished" ? "Final table" : "Current table"}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="grid h-10 w-10 place-items-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
            aria-label="Close rankings"
            title="Close"
          >
            <X size={18} />
          </button>
        </div>
        <div className="space-y-2">
          {ranked.map((player, index) => (
            <div key={player!.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3">
              <div className="flex items-center gap-3">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-slate-950 text-sm font-black text-white">
                  {index + 1}
                </span>
                <span className="font-black text-slate-900">{player!.username}</span>
              </div>
              <span className="h-3 w-3 rounded-full" style={{ backgroundColor: colorHex[player!.color] }} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

