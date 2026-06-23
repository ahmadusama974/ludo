import { CircleDot, ShieldCheck, Swords } from "lucide-react";
import type { GameState, Player } from "../../types/game";
import { Dice } from "../Dice/Dice";

interface Props {
  state: GameState;
  actor: Player | null;
  canAct: boolean;
  connected: boolean;
  onRoll: () => void;
}

export function ActionPanel({ state, actor, canAct, connected, onRoll }: Props) {
  const current = state.players.find((player) => player.id === state.current_turn_player_id) ?? null;
  const canRoll = state.status === "active" && canAct && !state.dice_rolled && !actor?.is_bot;

  return (
    <aside className="rounded-lg border border-slate-200 bg-white/90 p-4 shadow-token backdrop-blur">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-black uppercase tracking-normal text-slate-500">Turn</p>
          <h2 className="mt-1 text-xl font-black text-slate-950">{current?.username ?? "Waiting"}</h2>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-black text-slate-700">
          {connected ? "Live" : "Offline"}
        </span>
      </div>

      <div className="mt-5 flex items-center justify-center">
        <Dice value={state.dice_value} canRoll={canRoll} rollingKey={state.dice_value} onRoll={onRoll} />
      </div>

      <div className="mt-5 grid gap-2 text-sm font-bold text-slate-700">
        <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
          <span className="flex items-center gap-2"><CircleDot size={16} /> Moves</span>
          <span>{state.valid_moves.length}</span>
        </div>
        <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
          <span className="flex items-center gap-2"><Swords size={16} /> Captures</span>
          <span>{state.valid_moves.filter((move) => move.captures.length).length}</span>
        </div>
        <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
          <span className="flex items-center gap-2"><ShieldCheck size={16} /> Rules</span>
          <span>{state.settings.rules_preset}</span>
        </div>
      </div>
    </aside>
  );
}

