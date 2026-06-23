from collections import defaultdict

from fastapi import WebSocket


class ConnectionManager:
    def __init__(self) -> None:
        self.active: dict[str, list[WebSocket]] = defaultdict(list)

    async def connect(self, room_code: str, websocket: WebSocket) -> None:
        await websocket.accept()
        self.active[room_code].append(websocket)

    def disconnect(self, room_code: str, websocket: WebSocket) -> None:
        connections = self.active.get(room_code, [])
        if websocket in connections:
            connections.remove(websocket)
        if not connections and room_code in self.active:
            self.active.pop(room_code, None)

    async def send(self, websocket: WebSocket, payload: dict) -> None:
        await websocket.send_json(payload)

    async def broadcast(self, room_code: str, payload: dict) -> None:
        stale: list[WebSocket] = []
        for websocket in self.active.get(room_code, []):
            try:
                await websocket.send_json(payload)
            except RuntimeError:
                stale.append(websocket)
        for websocket in stale:
            self.disconnect(room_code, websocket)

