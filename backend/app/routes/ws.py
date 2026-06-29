import asyncio

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.game import actions
from app.services.room_service import RoomService
from app.websocket.manager import ConnectionManager

router = APIRouter(tags=["websocket"])
manager = ConnectionManager()


@router.websocket("/ws/rooms/{room_code}")
async def room_socket(websocket: WebSocket, room_code: str, player_id: str | None = None):
    app = websocket.app
    service: RoomService = app.state.room_service
    room_code = room_code.upper()
    await manager.connect(room_code, websocket)
    try:
        state = service.get(room_code)
        if player_id:
            actions.reconnect_player(state, player_id)
            service.save(state)
        await manager.send(websocket, {"type": "state", "state": actions.export_state(state)})
        await manager.broadcast(room_code, {"type": "presence", "state": actions.export_state(state)})
        asyncio.create_task(service.maybe_run_bots(room_code, manager.broadcast))

        while True:
            payload = await websocket.receive_json()
            state = service.get(room_code)
            message_type = payload.get("type")
            actor_id = payload.get("player_id") or player_id
            data = payload.get("payload") or {}

            try:
                if message_type == "roll_dice":
                    actions.roll_for_player(state, actor_id)
                elif message_type == "move_token":
                    actions.move_selected_token(state, actor_id, data.get("token_id"))
                elif message_type == "player_ready":
                    actions.set_ready(state, actor_id, bool(data.get("ready", True)))
                elif message_type == "add_bot":
                    actions.add_bot(state, actor_id)
                elif message_type == "remove_bot":
                    actions.remove_bot(state, actor_id, data.get("bot_id"))
                elif message_type == "start_game":
                    actions.start_game(state, actor_id)
                elif message_type == "rematch_game":
                    actions.rematch_game(state, actor_id)
                elif message_type == "send_chat_message":
                    actions.add_chat_message(state, actor_id, data.get("message", ""))
                elif message_type == "leave_room":
                    actions.disconnect_player(state, actor_id)
                elif message_type == "reconnect":
                    actions.reconnect_player(state, actor_id)
                else:
                    raise actions.GameError("Unknown WebSocket action.")

                service.save(state)
                await manager.broadcast(room_code, {"type": "state", "state": actions.export_state(state)})
                asyncio.create_task(service.maybe_run_bots(room_code, manager.broadcast))
            except actions.GameError as exc:
                await manager.send(websocket, {"type": "error", "message": str(exc)})
    except WebSocketDisconnect:
        manager.disconnect(room_code, websocket)
        if player_id:
            try:
                state = service.get(room_code)
                actions.disconnect_player(state, player_id)
                service.save(state)
                await manager.broadcast(room_code, {"type": "state", "state": actions.export_state(state)})
            except actions.GameError:
                pass
