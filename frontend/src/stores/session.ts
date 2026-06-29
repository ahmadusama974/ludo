import type { Mode } from "../types/game";

const KEY = "ludo-royale-session";

export interface Session {
  username: string;
  roomCode: string;
  playerId: string | null;
  mode: Mode;
  localPlayerIds: string[];
  spectator?: boolean;
}

export function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

export function saveSession(session: Session) {
  localStorage.setItem(KEY, JSON.stringify(session));
}

export function clearSession() {
  localStorage.removeItem(KEY);
}
