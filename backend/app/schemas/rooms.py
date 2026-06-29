from typing import Literal

from pydantic import BaseModel, Field

from app.game.state import Color, RoomSettings, RuleSettings, RulesPreset, Speed


class CreateRoomRequest(BaseModel):
    username: str = Field(min_length=1, max_length=32)
    color: Color = "red"
    mode: Literal["local", "online"] = "online"
    max_players: int = Field(default=4, ge=2, le=4)
    private_room: bool = False
    allow_bots: bool = True
    rules_preset: RulesPreset = "standard"
    bot_speed: Speed = "normal"
    animation_speed: Speed = "normal"
    rules: RuleSettings | None = None

    def to_settings(self) -> RoomSettings:
        return RoomSettings(
            max_players=self.max_players,
            private_room=self.private_room,
            allow_bots=self.allow_bots,
            rules_preset=self.rules_preset,
            bot_speed=self.bot_speed,
            animation_speed=self.animation_speed,
            rules=self.rules or RuleSettings(quick_mode=self.rules_preset == "quick"),
        )


class JoinRoomRequest(BaseModel):
    username: str = Field(min_length=1, max_length=32)
    color: Color


class ReconnectRoomRequest(BaseModel):
    username: str = Field(min_length=1, max_length=32)


class PlayerActionRequest(BaseModel):
    player_id: str


class ReadyRequest(PlayerActionRequest):
    ready: bool = True


class MoveTokenRequest(PlayerActionRequest):
    token_id: str


class AddBotRequest(PlayerActionRequest):
    pass


class RemoveBotRequest(PlayerActionRequest):
    bot_id: str


class ChatRequest(PlayerActionRequest):
    message: str = Field(min_length=1, max_length=300)


class RoomResponse(BaseModel):
    room_code: str
    player_id: str | None = None
    state: dict


class PublicRoomResponse(BaseModel):
    room_code: str
    host_username: str
    player_count: int
    max_players: int
    rules_preset: str
    allow_bots: bool
    status: str
