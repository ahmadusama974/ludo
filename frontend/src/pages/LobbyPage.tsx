import { FormEvent, useMemo, useState } from "react";
import { Bot, Copy, Play, Plus, Trash2, UserPlus } from "lucide-react";
import type { Color, GameState, JoinRoomPayload, Player } from "../types/game";
import { ChatPanel } from "../components/ChatPanel/ChatPanel";
import { PlayerPanel } from "../components/PlayerPanel/PlayerPanel";
import { BrandLogo } from "../components/BrandLogo/BrandLogo";
import { COLORS, colorHex, readableColor } from "../utils/colors";

interface Props {
  state: GameState;
  playerId: string | null;
  localPlayerIds: string[];
  connected: boolean;
  spectator: boolean;
  onReady: (ready: boolean) => void;
  onStart: () => void;
  onAddBot: () => void;
  onRemoveBot: (botId: string) => void;
  onLocalJoin: (payload: JoinRoomPayload) => Promise<void>;
  onChat: (message: string) => void;
  onLeave: () => void;
}

export function LobbyPage({
  state,
  playerId,
  localPlayerIds,
  connected,
  spectator,
  onReady,
  onStart,
  onAddBot,
  onRemoveBot,
  onLocalJoin,
  onChat,
  onLeave,
}: Props) {
  const me = state.players.find((player) => player.id === playerId) ?? null;
  const isHost = Boolean(me?.is_host);
  const taken = new Set(state.players.map((player) => player.color));
  const openColors = COLORS.filter((color) => !taken.has(color));
  const canStart = isHost && state.players.length >= 2 && state.players.every((player) => player.ready || player.is_bot);

  return (
    <main className="mx-auto min-h-screen w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      {!connected && (
        <div className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-black text-amber-800">
          Reconnecting to the room...
        </div>
      )}
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/70 bg-white/85 p-4 shadow-token backdrop-blur">
        <div className="flex items-center gap-3">
          <BrandLogo size="small" />
          <div>
            <h1 className="brand-title text-2xl font-black text-slate-950 sm:text-3xl">Ludo Royale</h1>
            <div className="flex items-center gap-2">
              <p className="text-xs font-black uppercase tracking-normal text-slate-500">Room {state.room_code}</p>
              <button
                onClick={() => navigator.clipboard?.writeText(state.room_code)}
                className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                aria-label="Copy room code"
                title="Copy"
              >
                <Copy size={16} />
              </button>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-black text-slate-700">
            {connected ? "Live" : "Reconnecting"}
          </span>
          <button onClick={onLeave} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-black text-slate-700 hover:bg-slate-50">
            Leave
          </button>
        </div>
      </header>

      <section className="mt-5 grid gap-5 lg:grid-cols-[1fr_360px]">
        <div className="grid gap-5">
          <div className="rounded-lg border border-white/70 bg-white/85 p-4 shadow-board backdrop-blur">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-black text-slate-950">Players</h2>
                <p className="text-sm font-bold text-slate-500">
                  {state.players.length}/{state.settings.max_players} seats
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {me && !me.is_bot && !spectator && (
                  <button
                    onClick={() => onReady(!me.ready)}
                    className="rounded-lg bg-slate-950 px-4 py-2 text-sm font-black text-white shadow-sm hover:bg-slate-800"
                  >
                    {me?.ready ? "Unready" : "Ready"}
                  </button>
                )}
                {isHost && state.settings.allow_bots && state.players.length < state.settings.max_players && (
                  <button
                    onClick={onAddBot}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-black text-slate-800 hover:bg-slate-50"
                  >
                    <Bot size={16} /> Add Bot
                  </button>
                )}
                {isHost && (
                  <button
                    onClick={onStart}
                    disabled={!canStart}
                    className="inline-flex items-center gap-2 rounded-lg bg-amber-300 px-4 py-2 text-sm font-black text-slate-950 shadow-sm disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                  >
                    <Play size={16} /> Start
                  </button>
                )}
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {state.players.map((player) => (
                <div key={player.id} className="relative">
                  <PlayerPanel player={player} state={state} active={false} />
                  {isHost && player.is_bot && (
                    <button
                      onClick={() => onRemoveBot(player.id)}
                      className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-lg bg-white/90 text-rose-600 shadow-sm hover:bg-rose-50"
                      aria-label="Remove bot"
                      title="Remove bot"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {state.mode === "local" && !spectator && (
            <LocalJoinCard openColors={openColors} onLocalJoin={onLocalJoin} localPlayerIds={localPlayerIds} players={state.players} />
          )}
        </div>

        <aside className="grid gap-5">
          <div className="rounded-lg border border-slate-200 bg-white/90 p-4 shadow-token">
            <h2 className="text-sm font-black uppercase tracking-normal text-slate-500">Room Rules</h2>
            <div className="mt-3 grid grid-cols-2 gap-2 text-sm font-bold text-slate-700">
              <span className="rounded-lg bg-slate-50 px-3 py-2">{state.settings.rules_preset}</span>
              <span className="rounded-lg bg-slate-50 px-3 py-2">{state.settings.private_room ? "Private" : "Public"}</span>
              <span className="rounded-lg bg-slate-50 px-3 py-2">{state.settings.allow_bots ? "Bots" : "No bots"}</span>
              <span className="rounded-lg bg-slate-50 px-3 py-2">{state.settings.rules.quick_mode ? "2 tokens" : "4 tokens"}</span>
            </div>
          </div>
          <ChatPanel messages={state.chat} disabled={!connected} onSend={onChat} />
        </aside>
      </section>
    </main>
  );
}

function LocalJoinCard({
  openColors,
  onLocalJoin,
  localPlayerIds,
  players,
}: {
  openColors: Color[];
  onLocalJoin: (payload: JoinRoomPayload) => Promise<void>;
  localPlayerIds: string[];
  players: Player[];
}) {
  const [username, setUsername] = useState(`Player ${players.length + 1}`);
  const [color, setColor] = useState<Color>(openColors[0] ?? "blue");
  const [busy, setBusy] = useState(false);
  const selectable = useMemo(() => openColors, [openColors]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectable.length) return;
    setBusy(true);
    try {
      await onLocalJoin({ username, color });
      setUsername(`Player ${players.length + 2}`);
      setColor(selectable[1] ?? selectable[0] ?? "red");
    } finally {
      setBusy(false);
    }
  };

  if (!selectable.length) return null;

  return (
    <form onSubmit={submit} className="rounded-lg border border-white/70 bg-white/85 p-4 shadow-token backdrop-blur">
      <div className="mb-4 flex items-center gap-2">
        <UserPlus size={19} />
        <h2 className="text-xl font-black text-slate-950">Local Seat</h2>
        <span className="ml-auto rounded-full bg-slate-100 px-3 py-1 text-xs font-black text-slate-600">
          {localPlayerIds.length} local
        </span>
      </div>
      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <input
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-4 py-3 font-bold outline-none focus:border-slate-950"
          maxLength={32}
          required
        />
        <button
          disabled={busy}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-950 px-4 py-3 font-black text-white disabled:bg-slate-400"
        >
          <Plus size={17} /> Add
        </button>
      </div>
      <div className="mt-3 grid grid-cols-4 gap-2">
        {selectable.map((item) => (
          <button
            type="button"
            key={item}
            onClick={() => setColor(item)}
            className={`rounded-lg border-2 px-3 py-2 text-sm font-black capitalize ${
              color === item ? "border-slate-950 ring-4 ring-amber-300" : "border-transparent"
            }`}
            style={{ backgroundColor: colorHex[item], color: readableColor(item) }}
          >
            {item}
          </button>
        ))}
      </div>
    </form>
  );
}
