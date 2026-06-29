import type {
  CreateRoomPayload,
  GameState,
  JoinRoomPayload,
  PublicRoom,
  ReconnectRoomPayload,
  RoomResponse,
} from "../types/game";

export const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:8000";
export const WS_BASE =
  import.meta.env.VITE_WS_URL ?? API_BASE.replace(/^http/, "ws").replace(/\/$/, "");

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers ?? {}),
    },
    ...options,
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: response.statusText }));
    throw new Error(error.detail ?? "Request failed");
  }
  return response.json() as Promise<T>;
}

export function createRoom(payload: CreateRoomPayload) {
  return request<RoomResponse>("/rooms", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function joinRoom(roomCode: string, payload: JoinRoomPayload) {
  return request<RoomResponse>(`/rooms/${roomCode.trim().toUpperCase()}/join`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function reconnectRoom(roomCode: string, payload: ReconnectRoomPayload) {
  return request<RoomResponse>(`/rooms/${roomCode.trim().toUpperCase()}/reconnect`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function listPublicRooms() {
  return request<PublicRoom[]>("/rooms/public");
}

export function fetchRoom(roomCode: string) {
  return request<GameState>(`/rooms/${roomCode.trim().toUpperCase()}/state`);
}
