from datetime import datetime, timezone
from typing import Literal

from pydantic import BaseModel, Field

Color = Literal["red", "blue", "green", "yellow"]
TokenState = Literal["home", "active", "final_path", "finished"]
RoomStatus = Literal["waiting", "active", "finished"]
GameMode = Literal["local", "online"]
RulesPreset = Literal["standard", "quick", "casual", "strict"]
Speed = Literal["slow", "normal", "fast"]

COLORS: list[Color] = ["red", "blue", "green", "yellow"]


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class RuleSettings(BaseModel):
    require_six_to_start: bool = True
    opening_assist_after: int = Field(default=3, ge=0, le=12)
    capture_required_to_enter_home: bool = True
    extra_turn_on_six: bool = True
    extra_turn_on_capture: bool = True
    extra_turn_on_finish: bool = True
    three_sixes_penalty: bool = True
    safe_tile_captures: bool = False
    quick_mode: bool = False
    bot_six_boost_enabled: bool = False


class RoomSettings(BaseModel):
    max_players: int = 4
    private_room: bool = False
    allow_bots: bool = True
    rules_preset: RulesPreset = "standard"
    bot_speed: Speed = "normal"
    animation_speed: Speed = "normal"
    rules: RuleSettings = Field(default_factory=RuleSettings)


class Player(BaseModel):
    id: str
    username: str
    color: Color
    is_host: bool = False
    is_bot: bool = False
    is_connected: bool = True
    ready: bool = False
    finished_tokens_count: int = 0
    rank: int | None = None
    skipped_turns: int = 0


class Token(BaseModel):
    id: str
    player_id: str
    color: Color
    token_number: int
    has_captured: bool = False
    state: TokenState = "home"
    position: int = -1
    path_index: int | None = None
    final_path_index: int | None = None
    is_finished: bool = False


class ValidMove(BaseModel):
    token_id: str
    from_state: TokenState
    to_state: TokenState
    distance: int
    destination_path_index: int | None = None
    destination_final_path_index: int | None = None
    captures: list[str] = Field(default_factory=list)
    finishes: bool = False


class Tile(BaseModel):
    id: str
    type: Literal["track", "safe", "home", "final", "finish"]
    safe: bool = False
    color: Color | None = None
    row: int
    col: int
    occupants: list[str] = Field(default_factory=list)


class GameLogEntry(BaseModel):
    id: str
    type: str
    message: str
    timestamp: str = Field(default_factory=now_iso)


class ChatMessage(BaseModel):
    id: str
    player_id: str
    username: str
    message: str
    timestamp: str = Field(default_factory=now_iso)


class GameState(BaseModel):
    room_id: str
    room_code: str
    status: RoomStatus = "waiting"
    mode: GameMode = "online"
    players: list[Player] = Field(default_factory=list)
    current_turn_player_id: str | None = None
    turn_direction: int = 1
    dice_value: int | None = None
    dice_rolled: bool = False
    consecutive_sixes: dict[str, int] = Field(default_factory=dict)
    board: list[Tile] = Field(default_factory=list)
    tokens: dict[str, Token] = Field(default_factory=dict)
    valid_moves: list[ValidMove] = Field(default_factory=list)
    game_log: list[GameLogEntry] = Field(default_factory=list)
    chat: list[ChatMessage] = Field(default_factory=list)
    rankings: list[str] = Field(default_factory=list)
    winner: str | None = None
    settings: RoomSettings = Field(default_factory=RoomSettings)
    created_at: str = Field(default_factory=now_iso)
    updated_at: str = Field(default_factory=now_iso)


def model_to_dict(model: BaseModel) -> dict:
    if hasattr(model, "model_dump"):
        return model.model_dump(mode="json")
    return model.dict()


def parse_game_state(data: dict) -> GameState:
    if hasattr(GameState, "model_validate"):
        return GameState.model_validate(data)
    return GameState.parse_obj(data)
