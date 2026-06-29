# Ludo Royale

A full-stack browser Ludo game with local pass-and-play, realtime online rooms, bots, chat, authoritative server-side rules, WebSocket updates, and PostgreSQL-backed room persistence.

## Stack

- Frontend: React, TypeScript, Vite, Tailwind CSS
- Backend: FastAPI, WebSockets, SQLAlchemy
- Database: PostgreSQL
- Runtime: Docker Compose or separate dev servers

## Run With Docker Compose

```bash
docker compose up --build
```


Open:

- Frontend: http://localhost:8080
- Backend health: http://localhost:8000/health

The PostgreSQL healthcheck waits until the `ludo` database exists before the backend starts. The backend also retries database startup briefly, which helps when running services separately.

## Run Separately For Development

Backend:

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload
```

Frontend:

```bash
cd frontend
npm install
copy .env.example .env
npm run dev
```

Open http://localhost:5173.

## Gameplay

- Create a room as online or local mode.
- Online players join with the room code and choose an available color.
- Public waiting rooms appear in the home page room browser unless the host made the room private.
- Local mode supports multiple human seats in one browser for pass-and-play.
- Players can reconnect by room code and username if they lose connection.
- Viewers can spectate a room by room code.
- Host can add or remove bots before the game starts.
- Host can start once at least two players are seated and human players are ready.
- Finished games can be returned to a rematch lobby by the host.
- Hosts can choose bot speed and animation speed when creating a room.
- Sound effects can be muted with the sound toggle.
- Rule presets include Standard, Quick, Casual, and Strict.
- Standard and Strict rules require a token to capture an opponent before entering its home lane; unqualified tokens loop around the board again.
- Bots use weighted move scoring for finishes, captures, home-lane unlocks, safe tiles, danger avoidance, starts, and progress.
- The backend validates dice rolls, valid token moves, captures, home-lane entry, exact finish, extra turns, and rankings.

## Backend API

REST:

- `POST /rooms`
- `GET /rooms/public`
- `POST /rooms/{room_code}/join`
- `POST /rooms/{room_code}/reconnect`
- `GET /rooms/{room_code}`
- `GET /rooms/{room_code}/state`
- `POST /rooms/{room_code}/ready`
- `POST /rooms/{room_code}/start`
- `POST /rooms/{room_code}/rematch`
- `POST /rooms/{room_code}/roll`
- `POST /rooms/{room_code}/move`
- `POST /rooms/{room_code}/bots`
- `DELETE /rooms/{room_code}/bots/{bot_id}`
- `POST /rooms/{room_code}/chat`

WebSocket:

- `/ws/rooms/{room_code}?player_id={player_id}`

WebSocket actions:

- `roll_dice`
- `move_token`
- `send_chat_message`
- `player_ready`
- `add_bot`
- `remove_bot`
- `start_game`
- `rematch_game`
- `leave_room`
- `reconnect`

## Tests

```bash
cd backend
pytest
```

The backend tests cover dice flow, valid moves from home, opening assist, token movement, stale move recalculation, reconnect, rematch, captures, safe tiles, capture-required home-lane entry, final path behavior, exact finish, three sixes penalty, and bot move priority.
