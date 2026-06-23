import clsx from "clsx";
import { Bot, Crown, PlugZap, UserRound } from "lucide-react";
import type { GameState, Player } from "../../types/game";
import { colorHex, colorSoft, colorText } from "../../utils/colors";

interface Props {
  player: Player;
  state: GameState;
  active: boolean;
}

export function PlayerPanel({ player, state, active }: Props) {
  const tokens = Object.values(state.tokens).filter((token) => token.player_id === player.id);
  const finished = tokens.filter((token) => token.is_finished).length;

  return (
    <article
      className={clsx(
        "rounded-lg border p-3 transition",
        colorSoft[player.color],
        active && "scale-[1.02] border-slate-950 shadow-token",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: colorHex[player.color] }} />
            <h3 className="truncate text-sm font-black text-slate-950">{player.username}</h3>
          </div>
          <p className={clsx("mt-0.5 text-xs font-black uppercase", colorText[player.color])}>{player.color}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1 text-slate-700">
          {player.is_host && <Crown size={15} className="text-amber-500" aria-label="Host" />}
          {player.is_bot ? <Bot size={15} /> : <UserRound size={15} />}
          {!player.is_connected && <PlugZap size={15} className="text-rose-600" />}
        </div>
      </div>
      <div className="mt-3 grid grid-cols-4 gap-1.5">
        {Array.from({ length: tokens.length || 4 }).map((_, index) => (
          <span
            key={index}
            className={clsx(
              "h-2 rounded-full",
              index < finished ? "bg-slate-950" : "bg-white/80",
            )}
          />
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between text-xs font-bold text-slate-600">
        <span>{player.rank ? `Rank ${player.rank}` : player.ready ? "Ready" : "Waiting"}</span>
        <span>{finished}/{tokens.length || (state.settings.rules.quick_mode ? 2 : 4)}</span>
      </div>
    </article>
  );
}

