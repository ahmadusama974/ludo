export type Color = "red" | "blue" | "green" | "yellow";
export type TokenState = "home" | "active" | "final_path" | "finished";
export type RoomStatus = "waiting" | "active" | "finished";
export type Mode = "online" | "local";
export type RulesPreset = "standard" | "quick" | "casual" | "strict";
export type Speed = "slow" | "normal" | "fast";

export interface RuleSettings {
  require_six_to_start: boolean;
  opening_assist_after: number;
  capture_required_to_enter_home: boolean;
  extra_turn_on_six: boolean;
  extra_turn_on_capture: boolean;
  extra_turn_on_finish: boolean;
  three_sixes_penalty: boolean;
  safe_tile_captures: boolean;
  quick_mode: boolean;
  bot_six_boost_enabled: boolean;
}

export interface RoomSettings {
  max_players: number;
  private_room: boolean;
  allow_bots: boolean;
  rules_preset: RulesPreset;
  bot_speed: Speed;
  animation_speed: Speed;
  rules: RuleSettings;
}

export interface Player {
  id: string;
  username: string;
  color: Color;
  is_host: boolean;
  is_bot: boolean;
  is_connected: boolean;
  ready: boolean;
  finished_tokens_count: number;
  rank: number | null;
  skipped_turns: number;
}

export interface Token {
  id: string;
  player_id: string;
  color: Color;
  token_number: number;
  has_captured: boolean;
  state: TokenState;
  position: number;
  path_index: number | null;
  final_path_index: number | null;
  is_finished: boolean;
}

export interface Tile {
  id: string;
  type: "track" | "safe" | "home" | "final" | "finish";
  safe: boolean;
  color: Color | null;
  row: number;
  col: number;
  occupants: string[];
}

export interface ValidMove {
  token_id: string;
  from_state: TokenState;
  to_state: TokenState;
  distance: number;
  destination_path_index: number | null;
  destination_final_path_index: number | null;
  captures: string[];
  finishes: boolean;
}

export interface GameLogEntry {
  id: string;
  type: string;
  message: string;
  timestamp: string;
}

export interface ChatMessage {
  id: string;
  player_id: string;
  username: string;
  message: string;
  timestamp: string;
}

export interface GameState {
  room_id: string;
  room_code: string;
  status: RoomStatus;
  mode: Mode;
  players: Player[];
  current_turn_player_id: string | null;
  turn_direction: number;
  dice_value: number | null;
  dice_rolled: boolean;
  consecutive_sixes: Record<string, number>;
  board: Tile[];
  tokens: Record<string, Token>;
  valid_moves: ValidMove[];
  game_log: GameLogEntry[];
  chat: ChatMessage[];
  rankings: string[];
  winner: string | null;
  settings: RoomSettings;
  created_at: string;
  updated_at: string;
}

export interface RoomResponse {
  room_code: string;
  player_id: string | null;
  state: GameState;
}

export interface CreateRoomPayload {
  username: string;
  color: Color;
  max_players: number;
  private_room: boolean;
  allow_bots: boolean;
  rules_preset: RulesPreset;
  bot_speed: Speed;
  animation_speed: Speed;
  rules?: Partial<RuleSettings>;
  mode?: Mode;
}

export interface JoinRoomPayload {
  username: string;
  color: Color;
}

export interface ReconnectRoomPayload {
  username: string;
}

export interface PublicRoom {
  room_code: string;
  host_username: string;
  player_count: number;
  max_players: number;
  rules_preset: string;
  allow_bots: boolean;
  status: RoomStatus;
}
