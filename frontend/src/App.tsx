import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import { createRoom, fetchRoom, joinRoom } from "./api/client";
import { useRoomSocket } from "./websocket/useRoomSocket";
import type { CreateRoomPayload, GameState, JoinRoomPayload, Mode } from "./types/game";
import { clearSession, loadSession, saveSession, type Session } from "./stores/session";
import { applyTheme, getInitialTheme, type Theme } from "./stores/theme";
import { HomePage } from "./pages/HomePage";
import { LobbyPage } from "./pages/LobbyPage";
import { GamePage } from "./pages/GamePage";
import { ThemeToggle } from "./components/ThemeToggle/ThemeToggle";

export default function App() {
  const [session, setSessionState] = useState<Session | null>(() => loadSession());
  const [state, setState] = useState<GameState | null>(null);
  const [actionPending, setActionPending] = useState(false);
  const [theme, setTheme] = useState<Theme>(() => getInitialTheme());
  const lastLogId = useRef<string | null>(null);
  const pendingTimeout = useRef<number | null>(null);

  const setSession = useCallback((next: Session | null) => {
    setSessionState(next);
    if (next) saveSession(next);
    else clearSession();
  }, []);

  const clearPendingAction = useCallback(() => {
    setActionPending(false);
    if (pendingTimeout.current !== null) {
      window.clearTimeout(pendingTimeout.current);
      pendingTimeout.current = null;
    }
  }, []);

  const onState = useCallback((next: GameState) => {
    setState(next);
    clearPendingAction();
  }, [clearPendingAction]);

  const onError = useCallback((message: string) => {
    toast.error(message);
    clearPendingAction();
  }, [clearPendingAction]);

  const { connected, send } = useRoomSocket({
    roomCode: session?.roomCode ?? null,
    playerId: session?.playerId ?? null,
    onState,
    onError,
  });

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    if (!session?.roomCode) return;
    fetchRoom(session.roomCode)
      .then(setState)
      .catch(() => setSession(null));
  }, [session?.roomCode, setSession]);

  useEffect(() => {
    const newest = state?.game_log?.[0];
    if (!newest || newest.id === lastLogId.current) return;
    lastLogId.current = newest.id;
    toast(newest.message);
  }, [state?.game_log]);

  const localPlayerIds = useMemo(() => session?.localPlayerIds ?? [], [session?.localPlayerIds]);
  const actorId = useMemo(() => {
    if (!state || !session) return null;
    if (session.mode === "local" && state.current_turn_player_id && localPlayerIds.includes(state.current_turn_player_id)) {
      return state.current_turn_player_id;
    }
    return session.playerId;
  }, [localPlayerIds, session, state]);

  const handleCreate = async (payload: CreateRoomPayload) => {
    const response = await createRoom(payload);
    const mode = payload.mode ?? "online";
    const nextSession: Session = {
      username: payload.username,
      roomCode: response.room_code,
      playerId: response.player_id!,
      mode,
      localPlayerIds: [response.player_id!],
    };
    setState(response.state);
    setSession(nextSession);
  };

  const handleJoin = async (roomCode: string, payload: JoinRoomPayload, mode: Mode) => {
    const response = await joinRoom(roomCode, payload);
    const nextSession: Session = {
      username: payload.username,
      roomCode: response.room_code,
      playerId: response.player_id!,
      mode,
      localPlayerIds: [response.player_id!],
    };
    setState(response.state);
    setSession(nextSession);
  };

  const handleLocalJoin = async (payload: JoinRoomPayload) => {
    if (!session) return;
    const response = await joinRoom(session.roomCode, payload);
    const next: Session = {
      ...session,
      localPlayerIds: [...session.localPlayerIds, response.player_id!],
    };
    setState(response.state);
    setSession(next);
  };

  const act = (type: string, payload: Record<string, unknown> = {}) => {
    if (!actorId) {
      toast.error("No active local player.");
      return;
    }
    if (actionPending) return;
    setActionPending(true);
    pendingTimeout.current = window.setTimeout(() => {
      setActionPending(false);
      pendingTimeout.current = null;
    }, 5000);
    send(type, actorId, payload);
  };

  useEffect(() => {
    return () => {
      if (pendingTimeout.current !== null) {
        window.clearTimeout(pendingTimeout.current);
      }
    };
  }, []);

  const leave = () => {
    if (session?.playerId) {
      send("leave_room", session.playerId);
    }
    setState(null);
    setSession(null);
  };

  if (!session || !state) {
    return (
      <>
        <ThemeToggle theme={theme} onToggle={() => setTheme((current) => (current === "dark" ? "light" : "dark"))} />
        <HomePage onCreate={handleCreate} onJoin={handleJoin} />
      </>
    );
  }

  if (state.status === "waiting") {
    return (
      <>
      <ThemeToggle theme={theme} onToggle={() => setTheme((current) => (current === "dark" ? "light" : "dark"))} />
      <LobbyPage
        state={state}
        playerId={session.playerId}
        localPlayerIds={localPlayerIds}
        connected={connected}
        onReady={(ready) => send("player_ready", session.playerId, { ready })}
        onStart={() => send("start_game", session.playerId)}
        onAddBot={() => send("add_bot", session.playerId)}
        onRemoveBot={(botId) => send("remove_bot", session.playerId, { bot_id: botId })}
        onLocalJoin={handleLocalJoin}
        onChat={(message) => send("send_chat_message", session.playerId, { message })}
        onLeave={leave}
      />
      </>
    );
  }

  return (
    <>
    <ThemeToggle theme={theme} onToggle={() => setTheme((current) => (current === "dark" ? "light" : "dark"))} />
    <GamePage
      state={state}
      actorId={actorId}
      localPlayerIds={localPlayerIds}
      connected={connected}
      actionPending={actionPending}
      onRoll={() => act("roll_dice")}
      onMove={(tokenId) => act("move_token", { token_id: tokenId })}
      onChat={(message) => send("send_chat_message", session.playerId, { message })}
      onLeave={leave}
    />
    </>
  );
}
