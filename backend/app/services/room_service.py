import asyncio
from collections.abc import Awaitable, Callable
from datetime import datetime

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
                await asyncio.sleep(0.75)
                state = self.rooms.get(room_code)
                if state is None:
                    return
                current = next((p for p in state.players if p.id == state.current_turn_player_id), None)
                if state.status != "active" or current is None or not current.is_bot:
                    return
                changed = actions.apply_bot_turn(state)
                if changed:
                    self.save(state)
                    await broadcast(room_code, {"type": "state", "state": actions.export_state(state)})
                else:
                    return
        finally:
            self.bot_tasks.discard(room_code)

    def _upsert(self, db: Session, state: GameState) -> None:
        record = db.get(RoomRecord, state.room_code)
        if record is None:
            record = RoomRecord(room_code=state.room_code, status=state.status, state=model_to_dict(state))
            db.add(record)
        else:
            record.status = state.status
            record.state = model_to_dict(state)
            record.updated_at = datetime.utcnow()
