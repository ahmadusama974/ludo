import asyncio
from collections.abc import Awaitable, Callable
from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.game import actions
from app.game.state import GameState, RoomSettings, model_to_dict, parse_game_state
from app.models.room import RoomRecord

Broadcast = Callable[[str, dict], Awaitable[None]]


class RoomService:
    def __init__(self) -> None:
        self.rooms: dict[str, GameState] = {}
        self.bot_tasks: set[str] = set()

    def load_from_database(self) -> None:
        with SessionLocal() as db:
            records = db.query(RoomRecord).all()
            self.rooms = {record.room_code: parse_game_state(record.state) for record in records}
        self.cleanup_stale_rooms()

    def get(self, room_code: str) -> GameState:
        state = self.rooms.get(room_code.upper())
        if state is None:
            raise actions.GameError("Room does not exist.")
        return state

    def create(self, username: str, color: str, settings: RoomSettings, mode: str = "online") -> tuple[GameState, str]:
        for _ in range(8):
            state, player_id = actions.create_room(username, color, settings, mode)
            if state.room_code not in self.rooms:
                self.rooms[state.room_code] = state
                self.save(state)
                return state, player_id
        raise actions.GameError("Could not allocate a room code.")

    def join(self, room_code: str, username: str, color: str) -> tuple[GameState, str]:
        state = self.get(room_code)
        player_id = actions.join_room(state, username, color)
        self.save(state)
        return state, player_id

    def reconnect(self, room_code: str, username: str) -> tuple[GameState, str]:
        state = self.get(room_code)
        player_id = actions.reconnect_by_username(state, username)
        self.save(state)
        return state, player_id

    def list_public_rooms(self) -> list[dict]:
        self.cleanup_stale_rooms()
        rooms: list[dict] = []
        for state in self.rooms.values():
            if state.settings.private_room or state.status != "waiting":
                continue
            if len(state.players) >= state.settings.max_players:
                continue
            host = next((player for player in state.players if player.is_host), None)
            rooms.append(
                {
                    "room_code": state.room_code,
                    "host_username": host.username if host else "Host",
                    "player_count": len(state.players),
                    "max_players": state.settings.max_players,
                    "rules_preset": state.settings.rules_preset,
                    "allow_bots": state.settings.allow_bots,
                    "status": state.status,
                }
            )
        return sorted(rooms, key=lambda item: item["room_code"])

    def mutate(self, room_code: str, mutator: Callable[[GameState], GameState]) -> GameState:
        state = self.get(room_code)
        result = mutator(state)
        self.save(result)
        return result

    def save(self, state: GameState) -> None:
        with SessionLocal() as db:
            self._upsert(db, state)
            db.commit()

    async def maybe_run_bots(self, room_code: str, broadcast: Broadcast) -> None:
        room_code = room_code.upper()
        if room_code in self.bot_tasks:
            return
        self.bot_tasks.add(room_code)
        try:
            while True:
                state = self.rooms.get(room_code)
                if state is None:
                    return
                current = next((p for p in state.players if p.id == state.current_turn_player_id), None)
                if state.status != "active" or current is None or not current.is_bot:
                    return
                await asyncio.sleep(bot_delay_seconds(state.settings.bot_speed))
                changed = actions.apply_bot_turn(state)
                if changed:
                    self.save(state)
                    await broadcast(room_code, {"type": "state", "state": actions.export_state(state)})
                else:
                    return
        finally:
            self.bot_tasks.discard(room_code)

    def cleanup_stale_rooms(self) -> None:
        now = datetime.now(timezone.utc)
        remove_codes: list[str] = []
        for room_code, state in self.rooms.items():
            updated_at = parse_iso(state.updated_at)
            age = now - updated_at
            if state.status == "finished" and age > timedelta(hours=24):
                remove_codes.append(room_code)
            elif state.status == "waiting" and age > timedelta(hours=12):
                remove_codes.append(room_code)

        if not remove_codes:
            return

        with SessionLocal() as db:
            for room_code in remove_codes:
                self.rooms.pop(room_code, None)
                record = db.get(RoomRecord, room_code)
                if record is not None:
                    db.delete(record)
            db.commit()

    def _upsert(self, db: Session, state: GameState) -> None:
        record = db.get(RoomRecord, state.room_code)
        if record is None:
            record = RoomRecord(room_code=state.room_code, status=state.status, state=model_to_dict(state))
            db.add(record)
        else:
            record.status = state.status
            record.state = model_to_dict(state)
            record.updated_at = datetime.utcnow()


def parse_iso(value: str) -> datetime:
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return datetime.now(timezone.utc)
    if parsed.tzinfo is None:
        return parsed.replace(tzinfo=timezone.utc)
    return parsed


def bot_delay_seconds(speed: str) -> float:
    if speed == "slow":
        return 1.15
    if speed == "fast":
        return 0.35
    return 0.7
