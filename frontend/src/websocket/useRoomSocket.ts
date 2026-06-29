import { useEffect, useRef, useState } from "react";
import { WS_BASE } from "../api/client";
import type { GameState } from "../types/game";

interface Options {
  roomCode: string | null;
  playerId: string | null;
  onState: (state: GameState) => void;
  onError: (message: string) => void;
}

export function useRoomSocket({ roomCode, playerId, onState, onError }: Options) {
  const socketRef = useRef<WebSocket | null>(null);
  const [connected, setConnected] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!roomCode) {
      return;
    }

    let disposed = false;
    const query = playerId ? `?player_id=${encodeURIComponent(playerId)}` : "";
    const url = `${WS_BASE}/ws/rooms/${roomCode}${query}`;
    const socket = new WebSocket(url);
    socketRef.current = socket;

    socket.onopen = () => setConnected(true);
    socket.onclose = () => {
      setConnected(false);
      if (!disposed) {
        window.setTimeout(() => {
          if (!disposed) {
            socketRef.current = null;
            setRetry((value) => value + 1);
          }
        }, 1200);
      }
    };
    socket.onerror = () => onError("Connection interrupted.");
    socket.onmessage = (event) => {
      const payload = JSON.parse(event.data);
      if (payload.type === "state" || payload.type === "presence") {
        onState(payload.state);
      }
      if (payload.type === "error") {
        onError(payload.message);
      }
    };

    return () => {
      disposed = true;
      socket.close();
    };
  }, [roomCode, playerId, onError, onState, retry]);

  const send = (type: string, playerIdToUse: string, payload: Record<string, unknown> = {}) => {
    const socket = socketRef.current;
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      onError("Room connection is not ready.");
      return;
    }
    socket.send(JSON.stringify({ type, player_id: playerIdToUse, payload }));
  };

  return { connected, send };
}
