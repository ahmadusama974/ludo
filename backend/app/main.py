import asyncio
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.exc import OperationalError

from app.config import get_settings
from app.database import init_db
from app.routes.rooms import router as rooms_router
from app.routes.ws import router as websocket_router
from app.services.room_service import RoomService


@asynccontextmanager
async def lifespan(app: FastAPI):
    await initialize_room_service(app)
    yield


async def initialize_room_service(app: FastAPI) -> None:
    last_error: OperationalError | None = None
    for attempt in range(1, settings.db_startup_attempts + 1):
        try:
            init_db()
            app.state.room_service = RoomService()
            app.state.room_service.load_from_database()
            return
        except OperationalError as exc:
            last_error = exc
            if attempt == settings.db_startup_attempts:
                break
            await asyncio.sleep(settings.db_startup_retry_seconds)
    if last_error is not None:
        raise last_error


settings = get_settings()
app = FastAPI(title=settings.app_name, lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin, "http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(rooms_router)
app.include_router(websocket_router)


@app.get("/health")
def health():
    return {"status": "ok", "app": settings.app_name}
