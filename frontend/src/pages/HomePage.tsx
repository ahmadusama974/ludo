import { FormEvent, useEffect, useMemo, useState } from "react";
import { Eye, Gamepad2, Lock, RefreshCw, Settings, UsersRound } from "lucide-react";
import type {
  Color,
  CreateRoomPayload,
  JoinRoomPayload,
  Mode,
  PublicRoom,
  RuleSettings,
  RulesPreset,
  Speed,
} from "../types/game";
import { COLORS, colorHex, readableColor } from "../utils/colors";
import { SettingsModal } from "../components/SettingsModal/SettingsModal";
import { loadIdentity, saveIdentity } from "../stores/identity";

interface Props {
  onCreate: (payload: CreateRoomPayload) => Promise<void>;
  onJoin: (roomCode: string, payload: JoinRoomPayload, mode: Mode) => Promise<void>;
  onReconnect: (roomCode: string, username: string) => Promise<void>;
  onSpectate: (roomCode: string, username: string) => Promise<void>;
  publicRooms: PublicRoom[];
  onRefreshRooms: () => Promise<void>;
}

const defaultRules: RuleSettings = {
  require_six_to_start: true,
  opening_assist_after: 3,
  capture_required_to_enter_home: true,
  extra_turn_on_six: true,
  extra_turn_on_capture: true,
  extra_turn_on_finish: true,
  three_sixes_penalty: true,
  safe_tile_captures: false,
  quick_mode: false,
  bot_six_boost_enabled: false,
};

export function HomePage({ onCreate, onJoin, onReconnect, onSpectate, publicRooms, onRefreshRooms }: Props) {
  const identity = useMemo(() => loadIdentity(), []);
  const [mode, setMode] = useState<Mode>("online");
  const [username, setUsername] = useState(identity.username);
  const [roomCode, setRoomCode] = useState("");
  const [color, setColor] = useState<Color>(identity.preferredColor);
  const [maxPlayers, setMaxPlayers] = useState(4);
  const [privateRoom, setPrivateRoom] = useState(false);
  const [allowBots, setAllowBots] = useState(true);
  const [rulesPreset, setRulesPreset] = useState<RulesPreset>("standard");
  const [botSpeed, setBotSpeed] = useState<Speed>("normal");
  const [animationSpeed, setAnimationSpeed] = useState<Speed>("normal");
  const [rules, setRules] = useState(defaultRules);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    saveIdentity({ username, preferredColor: color });
  }, [username, color]);

  useEffect(() => {
    onRefreshRooms().catch(() => undefined);
  }, [onRefreshRooms]);

  useEffect(() => {
    if (rulesPreset === "standard") {
      setRules((current) => ({
        ...current,
        quick_mode: false,
        require_six_to_start: true,
        opening_assist_after: 3,
        capture_required_to_enter_home: true,
      }));
    }
    if (rulesPreset === "quick") {
      setRules((current) => ({
        ...current,
        quick_mode: true,
        require_six_to_start: false,
        opening_assist_after: 1,
        capture_required_to_enter_home: false,
      }));
    }
    if (rulesPreset === "casual") {
      setRules((current) => ({
        ...current,
        quick_mode: false,
        require_six_to_start: true,
        opening_assist_after: Math.max(current.opening_assist_after, 3),
        capture_required_to_enter_home: false,
      }));
    }
    if (rulesPreset === "strict") {
      setRules((current) => ({
        ...current,
        quick_mode: false,
        require_six_to_start: true,
        opening_assist_after: 0,
        capture_required_to_enter_home: true,
        extra_turn_on_six: true,
        extra_turn_on_capture: true,
        extra_turn_on_finish: true,
        three_sixes_penalty: true,
        safe_tile_captures: false,
        bot_six_boost_enabled: false,
      }));
    }
  }, [rulesPreset]);

  const normalizedRules = useMemo(
    () => ({ ...rules, quick_mode: rulesPreset === "quick" }),
    [rules, rulesPreset],
  );

  const submitCreate = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      await onCreate({
        username,
        color,
        max_players: maxPlayers,
        private_room: privateRoom,
        allow_bots: allowBots,
        rules_preset: rulesPreset,
        bot_speed: botSpeed,
        animation_speed: animationSpeed,
        rules: normalizedRules,
        mode,
      });
    } finally {
      setBusy(false);
    }
  };

  const submitReconnect = async () => {
    setBusy(true);
    try {
      await onReconnect(roomCode, username);
    } finally {
      setBusy(false);
    }
  };

  const submitSpectate = async () => {
    setBusy(true);
    try {
      await onSpectate(roomCode, username);
    } finally {
      setBusy(false);
    }
  };

  const submitJoin = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      await onJoin(roomCode, { username, color }, "online");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-4 py-5 sm:px-6 lg:px-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-lg bg-slate-950 text-white shadow-token">
            <Gamepad2 size={25} />
          </span>
          <div>
            <h1 className="text-3xl font-black text-slate-950 sm:text-4xl">Ludo Royale</h1>
            <p className="text-sm font-bold text-slate-600">Local pass-and-play and realtime rooms</p>
          </div>
        </div>
        <button
          onClick={() => setSettingsOpen(true)}
          className="inline-flex h-11 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-black text-slate-900 shadow-sm hover:bg-slate-50"
        >
          <Settings size={17} /> Rules
        </button>
      </header>

      <section className="mt-6 grid flex-1 items-center gap-6 lg:grid-cols-[1.05fr_.95fr]">
        <div className="rounded-lg border border-white/70 bg-white/80 p-5 shadow-board backdrop-blur">
          <div className="mb-5 grid grid-cols-2 gap-2 rounded-lg bg-slate-100 p-1">
            {(["online", "local"] as Mode[]).map((item) => (
              <button
                key={item}
                onClick={() => setMode(item)}
                className={`rounded-md px-4 py-3 text-sm font-black capitalize transition ${
                  mode === item ? "bg-slate-950 text-white shadow-sm" : "text-slate-600 hover:bg-white"
                }`}
              >
                {item === "online" ? "Online" : "Local"}
              </button>
            ))}
          </div>

          <form onSubmit={submitCreate} className="grid gap-4">
            <label className="grid gap-2">
              <span className="text-sm font-black text-slate-700">Name</span>
              <input
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-3 font-bold outline-none focus:border-slate-950"
                maxLength={32}
                required
              />
            </label>

            <ColorPicker selected={color} onSelect={setColor} />

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-2">
                <span className="text-sm font-black text-slate-700">Players</span>
                <select
                  value={maxPlayers}
                  onChange={(event) => setMaxPlayers(Number(event.target.value))}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-3 font-bold outline-none focus:border-slate-950"
                >
                  {[2, 3, 4].map((count) => (
                    <option key={count} value={count}>{count}</option>
                  ))}
                </select>
              </label>
              <label className="grid gap-2">
                <span className="text-sm font-black text-slate-700">Ruleset</span>
                <select
                  value={rulesPreset}
                  onChange={(event) => setRulesPreset(event.target.value as RulesPreset)}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-3 font-bold capitalize outline-none focus:border-slate-950"
                >
                  <option value="standard">Standard</option>
                  <option value="quick">Quick</option>
                  <option value="casual">Casual</option>
                  <option value="strict">Strict</option>
                </select>
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-2">
                <span className="text-sm font-black text-slate-700">Bot Speed</span>
                <select
                  value={botSpeed}
                  onChange={(event) => setBotSpeed(event.target.value as Speed)}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-3 font-bold capitalize outline-none focus:border-slate-950"
                >
                  <option value="slow">Slow</option>
                  <option value="normal">Normal</option>
                  <option value="fast">Fast</option>
                </select>
              </label>
              <label className="grid gap-2">
                <span className="text-sm font-black text-slate-700">Animation Speed</span>
                <select
                  value={animationSpeed}
                  onChange={(event) => setAnimationSpeed(event.target.value as Speed)}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-3 font-bold capitalize outline-none focus:border-slate-950"
                >
                  <option value="slow">Slow</option>
                  <option value="normal">Normal</option>
                  <option value="fast">Fast</option>
                </select>
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-3">
                <span className="flex items-center gap-2 text-sm font-black text-slate-700"><Lock size={16} /> Private</span>
                <input type="checkbox" checked={privateRoom} onChange={(event) => setPrivateRoom(event.target.checked)} className="h-5 w-5 accent-slate-950" />
              </label>
              <label className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-3">
                <span className="flex items-center gap-2 text-sm font-black text-slate-700"><UsersRound size={16} /> Bots</span>
                <input type="checkbox" checked={allowBots} onChange={(event) => setAllowBots(event.target.checked)} className="h-5 w-5 accent-slate-950" />
              </label>
            </div>

            <button
              disabled={busy}
              className="rounded-lg bg-slate-950 px-5 py-3 text-base font-black text-white shadow-token transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:bg-slate-400"
            >
              Create {mode === "local" ? "Local Game" : "Room"}
            </button>
          </form>
        </div>

        <div className="rounded-lg border border-white/70 bg-slate-950 p-5 text-white shadow-board">
          <div className="mb-5">
            <h2 className="text-2xl font-black">Join Room</h2>
            <p className="mt-1 text-sm font-bold text-slate-300">Enter a code from the host.</p>
          </div>
          <form onSubmit={submitJoin} className="grid gap-4">
            <label className="grid gap-2">
              <span className="text-sm font-black text-slate-200">Room Code</span>
              <input
                value={roomCode}
                onChange={(event) => setRoomCode(event.target.value.toUpperCase())}
                className="rounded-lg border border-white/10 bg-white px-4 py-3 text-xl font-black uppercase tracking-normal text-slate-950 outline-none focus:border-amber-300"
                maxLength={6}
                required
              />
            </label>
            <ColorPicker selected={color} onSelect={setColor} dark />
            <div className="grid gap-2 sm:grid-cols-3">
              <button
                disabled={busy}
                className="rounded-lg bg-amber-300 px-5 py-3 text-base font-black text-slate-950 shadow-token transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:bg-slate-500"
              >
                Join
              </button>
              <button
                type="button"
                disabled={busy || !roomCode.trim()}
                onClick={submitReconnect}
                className="rounded-lg border border-white/20 bg-white/10 px-4 py-3 text-sm font-black text-white transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Reconnect
              </button>
              <button
                type="button"
                disabled={busy || !roomCode.trim()}
                onClick={submitSpectate}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/20 bg-white/10 px-4 py-3 text-sm font-black text-white transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Eye size={16} /> Watch
              </button>
            </div>
          </form>
        </div>
      </section>

      <section className="mt-6 rounded-lg border border-white/70 bg-white/85 p-4 shadow-token backdrop-blur">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-black text-slate-950">Public Rooms</h2>
            <p className="text-sm font-bold text-slate-500">Join an open lobby without a code.</p>
          </div>
          <button
            onClick={onRefreshRooms}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-black text-slate-800 hover:bg-slate-50"
          >
            <RefreshCw size={16} /> Refresh
          </button>
        </div>
        {publicRooms.length === 0 ? (
          <p className="rounded-lg bg-slate-50 px-3 py-3 text-sm font-bold text-slate-500">No public rooms are waiting right now.</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {publicRooms.map((room) => (
              <article key={room.room_code} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-black text-slate-950">{room.room_code}</h3>
                    <p className="text-sm font-bold text-slate-500">Host: {room.host_username}</p>
                  </div>
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-black text-slate-700">
                    {room.player_count}/{room.max_players}
                  </span>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="text-xs font-black uppercase text-slate-500">{room.rules_preset}</span>
                  <button
                    onClick={() => onJoin(room.room_code, { username, color }, "online")}
                    className="rounded-lg bg-slate-950 px-4 py-2 text-sm font-black text-white"
                  >
                    Join
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <SettingsModal open={settingsOpen} rules={rules} onChange={setRules} onClose={() => setSettingsOpen(false)} />
    </main>
  );
}

function ColorPicker({ selected, onSelect, dark = false }: { selected: Color; onSelect: (color: Color) => void; dark?: boolean }) {
  return (
    <div className="grid gap-2">
      <span className={`text-sm font-black ${dark ? "text-slate-200" : "text-slate-700"}`}>Color</span>
      <div className="grid grid-cols-4 gap-2">
        {COLORS.map((item) => (
          <button
            type="button"
            key={item}
            onClick={() => onSelect(item)}
            className={`rounded-lg border-2 px-3 py-3 text-sm font-black capitalize transition ${
              selected === item ? "border-slate-950 ring-4 ring-amber-300" : "border-transparent"
            }`}
            style={{ backgroundColor: colorHex[item], color: readableColor(item) }}
          >
            {item}
          </button>
        ))}
      </div>
    </div>
  );
}
