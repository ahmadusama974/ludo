from fastapi import APIRouter, HTTPException, Request

from app.game import actions
from app.schemas.rooms import (
    AddBotRequest,
    ChatRequest,
    CreateRoomRequest,
    JoinRoomRequest,
    MoveTokenRequest,
    PlayerActionRequest,
    PublicRoomResponse,
    ReadyRequest,
    ReconnectRoomRequest,
    RemoveBotRequest,
    RoomResponse,
)
from app.services.room_service import RoomService

router = APIRouter(prefix="/rooms", tags=["rooms"])


def service(request: Request) -> RoomService:
    return request.app.state.room_service


def handle_error(exc: actions.GameError) -> HTTPException:
    return HTTPException(status_code=400, detail=str(exc))


@router.post("", response_model=RoomResponse)
def create_room(payload: CreateRoomRequest, request: Request):
    try:
        state, player_id = service(request).create(payload.username, payload.color, payload.to_settings(), payload.mode)
        return RoomResponse(room_code=state.room_code, player_id=player_id, state=actions.export_state(state))
    except actions.GameError as exc:
        raise handle_error(exc) from exc


@router.get("/public", response_model=list[PublicRoomResponse])
def list_public_rooms(request: Request):
    return service(request).list_public_rooms()


@router.post("/{room_code}/join", response_model=RoomResponse)
def join_room(room_code: str, payload: JoinRoomRequest, request: Request):
    try:
        state, player_id = service(request).join(room_code, payload.username, payload.color)
        return RoomResponse(room_code=state.room_code, player_id=player_id, state=actions.export_state(state))
    except actions.GameError as exc:
        raise handle_error(exc) from exc


@router.post("/{room_code}/reconnect", response_model=RoomResponse)
def reconnect_room(room_code: str, payload: ReconnectRoomRequest, request: Request):
    try:
        state, player_id = service(request).reconnect(room_code, payload.username)
        return RoomResponse(room_code=state.room_code, player_id=player_id, state=actions.export_state(state))
    except actions.GameError as exc:
        raise handle_error(exc) from exc


@router.get("/{room_code}")
def get_room(room_code: str, request: Request):
    try:
        state = service(request).get(room_code)
        return actions.export_state(state)
    except actions.GameError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.get("/{room_code}/state")
def get_state(room_code: str, request: Request):
    return get_room(room_code, request)


@router.post("/{room_code}/ready")
def ready(room_code: str, payload: ReadyRequest, request: Request):
    try:
        state = service(request).mutate(room_code, lambda state: actions.set_ready(state, payload.player_id, payload.ready))
        return actions.export_state(state)
    except actions.GameError as exc:
        raise handle_error(exc) from exc


@router.post("/{room_code}/start")
def start(room_code: str, payload: PlayerActionRequest, request: Request):
    try:
        state = service(request).mutate(room_code, lambda state: actions.start_game(state, payload.player_id))
        return actions.export_state(state)
    except actions.GameError as exc:
        raise handle_error(exc) from exc


@router.post("/{room_code}/rematch")
def rematch(room_code: str, payload: PlayerActionRequest, request: Request):
    try:
        state = service(request).mutate(room_code, lambda state: actions.rematch_game(state, payload.player_id))
        return actions.export_state(state)
    except actions.GameError as exc:
        raise handle_error(exc) from exc


@router.post("/{room_code}/roll")
def roll(room_code: str, payload: PlayerActionRequest, request: Request):
    try:
        state = service(request).mutate(room_code, lambda state: actions.roll_for_player(state, payload.player_id))
        return actions.export_state(state)
    except actions.GameError as exc:
        raise handle_error(exc) from exc


@router.post("/{room_code}/move")
def move(room_code: str, payload: MoveTokenRequest, request: Request):
    try:
        state = service(request).mutate(
            room_code,
            lambda state: actions.move_selected_token(state, payload.player_id, payload.token_id),
        )
        return actions.export_state(state)
    except actions.GameError as exc:
        raise handle_error(exc) from exc


@router.post("/{room_code}/bots")
def add_bot(room_code: str, payload: AddBotRequest, request: Request):
    try:
        state = service(request).mutate(room_code, lambda state: actions.add_bot(state, payload.player_id) and state)
        return actions.export_state(state)
    except actions.GameError as exc:
        raise handle_error(exc) from exc


@router.delete("/{room_code}/bots/{bot_id}")
def remove_bot(room_code: str, bot_id: str, payload: RemoveBotRequest, request: Request):
    try:
        state = service(request).mutate(
            room_code,
            lambda state: actions.remove_bot(state, payload.player_id, bot_id),
        )
        return actions.export_state(state)
    except actions.GameError as exc:
        raise handle_error(exc) from exc


@router.post("/{room_code}/chat")
def chat(room_code: str, payload: ChatRequest, request: Request):
    try:
        state = service(request).mutate(
            room_code,
            lambda state: actions.add_chat_message(state, payload.player_id, payload.message),
        )
        return actions.export_state(state)
    except actions.GameError as exc:
        raise handle_error(exc) from exc
