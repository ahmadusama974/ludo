import type { Color } from "../types/game";

const KEY = "ludo-royale-identity";

export interface Identity {
  username: string;
  preferredColor: Color;
}

export function loadIdentity(): Identity {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { username: "Player", preferredColor: "red" };
    const parsed = JSON.parse(raw) as Partial<Identity>;
    return {
      username: parsed.username || "Player",
      preferredColor: parsed.preferredColor || "red",
    };
  } catch {
    return { username: "Player", preferredColor: "red" };
  }
}

export function saveIdentity(identity: Identity) {
  localStorage.setItem(KEY, JSON.stringify(identity));
}
