import { LogOut, Trophy } from "lucide-react";
import { useMemo, useState } from "react";
import type { GameState, Player } from "../types/game";
import { ActionPanel } from "../components/ActionPanel/ActionPanel";
import { ChatPanel } from "../components/ChatPanel/ChatPanel";
import { GameLog } from "../components/GameLog/GameLog";
import { LudoBoard } from "../components/Board/LudoBoard";
import { PlayerPanel } from "../components/PlayerPanel/PlayerPanel";
import { WinnerModal } from "../components/WinnerModal/WinnerModal";

interface Props {
  state: GameState;
  actorId: string | null;
  localPlayerIds: string[];
  connected: boolean;
  actionPending: boolean;
  onRoll: () => void;
  onMove: (tokenId: string) => void;
  onChat: (message: string) => void;
  onLeave: () => void;
}

export function GamePage({ state, actorId, localPlayerIds, connected, actionPending, onRoll, onMove, onChat, onLeave }: Props) {
  const [rankingsOpen, setRankingsOpen] = useState(state.status === "finished");
  const actor = state.players.find((player) => player.id === actorId) ?? null;
  const canAct = Boolean(actorId && state.current_turn_player_id === actorId && localPlayerIds.includes(actorId) && !actionPending);
  const orderedPlayers = useMemo(() => state.players, [state.players]);

  return (
    <main className="mx-auto min-h-screen w-full max-w-[1600px] px-3 py-4 sm:px-5">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/70 bg-white/85 p-3 shadow-token backdrop-blur">
        <div>
          <p className="text-xs font-black uppercase tracking-normal text-slate-500">Room {state.room_code}</p>
          <h1 className="text-2xl font-black text-slate-950 sm:text-3xl">Ludo Royale</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setRankingsOpen(true)}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-black text-slate-800 hover:bg-slate-50"
          >
            <Trophy size={16} /> Rankings
          </button>
          <button
            onClick={onLeave}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-slate-950 px-3 text-sm font-black text-white hover:bg-slate-800"
          >
            <LogOut size={16} /> Leave
          </button>
        </div>
      </header>

      <section className="grid gap-4 xl:grid-cols-[270px_minmax(540px,1fr)_320px]">
        <aside className="grid content-start gap-3 sm:grid-cols-2 xl:grid-cols-1">
          {orderedPlayers.map((player) => (
            <PlayerPanel
              key={player.id}
              player={player}
              state={state}
              active={state.current_turn_player_id === player.id}
            />
          ))}
        </aside>

        <div className="grid place-items-center">
          <LudoBoard state={state} canAct={canAct} onMove={onMove} />
        </div>

        <aside className="grid content-start gap-4">
          <ActionPanel state={state} actor={actor as Player | null} canAct={canAct} connected={connected} onRoll={onRoll} />
          <ChatPanel messages={state.chat} disabled={!connected} onSend={onChat} />
          <GameLog entries={state.game_log} />
        </aside>
      </section>

      <WinnerModal state={state} open={rankingsOpen || state.status === "finished"} onClose={() => setRankingsOpen(false)} />
    </main>
  );
}
