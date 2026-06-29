from app.game.board import FINISH_PROGRESS, absolute_path_index, rebuild_board
from app.game.bots import choose_bot_move
from app.game.dice import roll_die
from app.game.movement import apply_valid_move, calculate_valid_moves, current_player, player_has_token_in_play
from app.game.state import (
    COLORS,
    ChatMessage,
    Color,
    GameLogEntry,
    GameState,
    Player,
    RoomSettings,
    Token,
    model_to_dict,
    now_iso,
)
from app.utils.ids import new_id, room_code


class GameError(Exception):
    pass


def touch(state: GameState) -> GameState:
    state.updated_at = now_iso()
    state.board = rebuild_board(state.tokens)
    return state


def log(state: GameState, kind: str, message: str) -> None:
    state.game_log.insert(0, GameLogEntry(id=new_id("log"), type=kind, message=message))
    state.game_log = state.game_log[:120]


def create_room(
    username: str,
    color: Color,
    settings: RoomSettings,
    mode: str = "online",
) -> tuple[GameState, str]:
    apply_rules_preset(settings)

    player_id = new_id("player")
    code = room_code()
    player = Player(
        id=player_id,
        username=username.strip() or "Host",
        color=color,
        is_host=True,
        ready=True,
    )
    state = GameState(
        room_id=new_id("room"),
        room_code=code,
        mode=mode,
        players=[player],
        settings=settings,
    )
    state.consecutive_sixes[player_id] = 0
    log(state, "room", f"{player.username} created room {code}.")
    return touch(state), player_id


def join_room(state: GameState, username: str, color: Color) -> str:
    username = username.strip() or "Player"

    existing = next((player for player in state.players if player.username.lower() == username.lower()), None)
    if existing and not existing.is_connected:
        existing.is_connected = True
        log(state, "player", f"{existing.username} reconnected.")
        touch(state)
        return existing.id

    ensure_waiting(state)

    if len(state.players) >= state.settings.max_players:
        raise GameError("Room is full.")
    if any(player.color == color for player in state.players):
        raise GameError("That color is already taken.")

    player_id = new_id("player")
    player = Player(id=player_id, username=username, color=color)
    state.players.append(player)
    state.consecutive_sixes[player_id] = 0
    log(state, "player", f"{player.username} joined as {color}.")
    touch(state)
    return player_id


def reconnect_by_username(state: GameState, username: str) -> str:
    username = username.strip()
    player = next(
        (
            candidate
            for candidate in state.players
            if not candidate.is_bot and candidate.username.lower() == username.lower()
        ),
        None,
    )
    if player is None:
        raise GameError("No player with that username is seated in this room.")
    player.is_connected = True
    log(state, "player", f"{player.username} reconnected.")
    touch(state)
    return player.id


def set_ready(state: GameState, player_id: str, ready: bool) -> GameState:
    player = require_player(state, player_id)
    player.ready = ready
    log(state, "ready", f"{player.username} is {'ready' if ready else 'not ready'}.")
    return touch(state)


def add_bot(state: GameState, host_id: str) -> str:
    ensure_waiting(state)
    host = require_player(state, host_id)
    if not host.is_host:
        raise GameError("Only the host can add bots.")
    if not state.settings.allow_bots:
        raise GameError("Bots are disabled for this room.")
    if len(state.players) >= state.settings.max_players:
        raise GameError("Room is full.")

    available = [color for color in COLORS if color not in {player.color for player in state.players}]
    if not available:
        raise GameError("No colors are available for a bot.")

    bot_number = 1 + sum(1 for player in state.players if player.is_bot)
    bot = Player(
        id=new_id("bot"),
        username=f"Bot {bot_number}",
        color=available[0],
        is_bot=True,
        ready=True,
    )
    state.players.append(bot)
    state.consecutive_sixes[bot.id] = 0
    log(state, "bot", f"{bot.username} joined as {bot.color}.")
    touch(state)
    return bot.id


def remove_bot(state: GameState, host_id: str, bot_id: str) -> GameState:
    ensure_waiting(state)
    host = require_player(state, host_id)
    if not host.is_host:
        raise GameError("Only the host can remove bots.")
    bot = require_player(state, bot_id)
    if not bot.is_bot:
        raise GameError("Only bot players can be removed.")
    state.players = [player for player in state.players if player.id != bot_id]
    state.consecutive_sixes.pop(bot_id, None)
    log(state, "bot", f"{bot.username} left the room.")
    return touch(state)


def start_game(state: GameState, host_id: str) -> GameState:
    ensure_waiting(state)
    host = require_player(state, host_id)
    if not host.is_host:
        raise GameError("Only the host can start the game.")
    if len(state.players) < 2:
        raise GameError("At least two players are required.")
    not_ready = [player.username for player in state.players if not player.ready and not player.is_bot]
    if not_ready:
        raise GameError(f"Waiting for ready players: {', '.join(not_ready)}.")

    state.players = sorted(state.players, key=lambda player: COLORS.index(player.color))
    state.tokens = {}
    token_count = 2 if state.settings.rules.quick_mode else 4
    for player in state.players:
        player.finished_tokens_count = 0
        player.rank = None
        player.skipped_turns = 0
        state.consecutive_sixes[player.id] = 0
        for number in range(token_count):
            token = Token(id=f"{player.id}_token_{number}", player_id=player.id, color=player.color, token_number=number)
            if state.settings.rules.quick_mode and number == 0:
                token.state = "active"
                token.position = 0
                token.path_index = absolute_path_index(player.color, 0)
            state.tokens[token.id] = token

    state.status = "active"
    state.current_turn_player_id = state.players[0].id
    state.dice_value = None
    state.dice_rolled = False
    state.valid_moves = []
    state.rankings = []
    state.winner = None
    log(state, "game", "Game started.")
    return touch(state)


def rematch_game(state: GameState, player_id: str) -> GameState:
    player = require_player(state, player_id)
    if not player.is_host:
        raise GameError("Only the host can start a rematch.")
    if state.status == "waiting":
        raise GameError("This room is already waiting.")

    for seated in state.players:
        seated.ready = seated.is_bot or seated.is_host
        seated.finished_tokens_count = 0
        seated.rank = None
        seated.skipped_turns = 0
        state.consecutive_sixes[seated.id] = 0

    state.status = "waiting"
    state.current_turn_player_id = None
    state.dice_value = None
    state.dice_rolled = False
    state.tokens = {}
    state.valid_moves = []
    state.rankings = []
    state.winner = None
    log(state, "game", f"{player.username} started a rematch lobby.")
    return touch(state)


def roll_for_player(state: GameState, player_id: str, force: int | None = None) -> GameState:
    ensure_active(state)
    player = require_current_player(state, player_id)
    if state.dice_rolled:
        raise GameError("Dice has already been rolled.")

    value = roll_die(force, player.is_bot and state.settings.rules.bot_six_boost_enabled)
    state.dice_value = value
    state.dice_rolled = True
    if value == 6:
        state.consecutive_sixes[player_id] = state.consecutive_sixes.get(player_id, 0) + 1
    else:
        state.consecutive_sixes[player_id] = 0

    log(state, "dice", f"{player.username} rolled {value}.")

    if (
        state.settings.rules.three_sixes_penalty
        and value == 6
        and state.consecutive_sixes.get(player_id, 0) >= 3
    ):
        log(state, "turn", f"{player.username} rolled three sixes and loses the turn.")
        state.consecutive_sixes[player_id] = 0
        clear_roll(state)
        advance_turn(state)
        return touch(state)

    state.valid_moves = calculate_valid_moves(state)
    if not state.valid_moves:
        track_opening_miss(state, player)
        log(state, "turn", f"{player.username} has no valid moves.")
        clear_roll(state)
        advance_turn(state)
    return touch(state)


def move_selected_token(state: GameState, player_id: str, token_id: str) -> GameState:
    ensure_active(state)
    player = require_current_player(state, player_id)
    if not state.dice_rolled:
        raise GameError("Roll the dice before moving.")
    if token_id not in state.tokens:
        raise GameError("That token does not exist.")

    state.valid_moves = calculate_valid_moves(state)
    move = next((valid for valid in state.valid_moves if valid.token_id == token_id), None)
    if move is None:
        raise GameError("That token cannot move for the current dice roll.")

    token = state.tokens[token_id]
    was_home = token.state == "home"
    captured, finished = apply_valid_move(state, move)
    player.skipped_turns = 0
    if was_home:
        log(state, "move", f"{player.username} moved a token out of home.")
    elif finished:
        log(state, "finish", f"{player.username} finished token {token.token_number + 1}.")
    else:
        log(state, "move", f"{player.username} moved token {token.token_number + 1} by {state.dice_value}.")

    for captured_token in captured:
        victim = next((p for p in state.players if p.id == captured_token.player_id), None)
        if victim:
            log(state, "capture", f"{player.username} captured {victim.username}'s token.")

    if finished:
        player.finished_tokens_count = sum(1 for t in state.tokens.values() if t.player_id == player.id and t.is_finished)
        token_count = sum(1 for t in state.tokens.values() if t.player_id == player.id)
        if player.finished_tokens_count == token_count and player.rank is None:
            player.rank = len(state.rankings) + 1
            state.rankings.append(player.id)
            if state.winner is None:
                state.winner = player.id
            log(state, "rank", f"{player.username} completed all tokens and is rank {player.rank}.")

    extra_turn = should_get_extra_turn(state, player.id, bool(captured), finished)
    clear_roll(state)
    if state.status == "active":
        finalize_if_done(state)
    if state.status == "active":
        if extra_turn and player.rank is None:
            log(state, "turn", f"{player.username} gets an extra turn.")
            state.current_turn_player_id = player.id
        else:
            advance_turn(state)
    return touch(state)


def add_chat_message(state: GameState, player_id: str, message: str) -> GameState:
    player = require_player(state, player_id)
    cleaned = message.strip()
    if not cleaned:
        raise GameError("Chat message cannot be empty.")
    state.chat.append(
        ChatMessage(id=new_id("chat"), player_id=player.id, username=player.username, message=cleaned[:300])
    )
    state.chat = state.chat[-80:]
    return touch(state)


def disconnect_player(state: GameState, player_id: str) -> GameState:
    player = next((p for p in state.players if p.id == player_id), None)
    if player and not player.is_bot:
        player.is_connected = False
        log(state, "player", f"{player.username} disconnected.")
    return touch(state)


def reconnect_player(state: GameState, player_id: str) -> GameState:
    player = require_player(state, player_id)
    player.is_connected = True
    log(state, "player", f"{player.username} reconnected.")
    return touch(state)


def apply_bot_turn(state: GameState) -> bool:
    player = current_player(state)
    if state.status != "active" or player is None or not player.is_bot:
        return False
    if not state.dice_rolled:
        roll_for_player(state, player.id)
        return True
    move = choose_bot_move(state)
    if move is None:
        clear_roll(state)
        advance_turn(state)
        return True
    move_selected_token(state, player.id, move.token_id)
    return True


def should_get_extra_turn(state: GameState, player_id: str, captured: bool, finished: bool) -> bool:
    if state.dice_value == 6 and state.settings.rules.extra_turn_on_six:
        return True
    if captured and state.settings.rules.extra_turn_on_capture:
        state.consecutive_sixes[player_id] = 0
        return True
    if finished and state.settings.rules.extra_turn_on_finish:
        state.consecutive_sixes[player_id] = 0
        return True
    state.consecutive_sixes[player_id] = 0
    return False


def track_opening_miss(state: GameState, player: Player) -> None:
    threshold = state.settings.rules.opening_assist_after
    if (
        threshold <= 0
        or not state.settings.rules.require_six_to_start
        or state.dice_value == 6
        or player_has_token_in_play(state, player.id)
    ):
        return

    player.skipped_turns += 1
    if player.skipped_turns >= threshold:
        log(state, "assist", f"{player.username} can enter a token without a 6 on their next turn.")
    else:
        log(state, "assist", f"{player.username} missed entry roll {player.skipped_turns}/{threshold}.")


def advance_turn(state: GameState) -> None:
    if not state.players:
        state.current_turn_player_id = None
        return
    current_index = 0
    if state.current_turn_player_id:
        current_index = next(
            (index for index, player in enumerate(state.players) if player.id == state.current_turn_player_id),
            0,
        )
    for offset in range(1, len(state.players) + 1):
        next_index = (current_index + offset * state.turn_direction) % len(state.players)
        next_player = state.players[next_index]
        if next_player.rank is None:
            state.current_turn_player_id = next_player.id
            return
    state.current_turn_player_id = None


def finalize_if_done(state: GameState) -> None:
    unfinished = [player for player in state.players if player.rank is None]
    if len(unfinished) <= 1:
        if unfinished:
            unfinished[0].rank = len(state.rankings) + 1
            state.rankings.append(unfinished[0].id)
        state.status = "finished"
        state.current_turn_player_id = None
        log(state, "game", "Game ended.")


def clear_roll(state: GameState) -> None:
    state.dice_value = None
    state.dice_rolled = False
    state.valid_moves = []


def require_player(state: GameState, player_id: str) -> Player:
    player = next((candidate for candidate in state.players if candidate.id == player_id), None)
    if player is None:
        raise GameError("Player does not belong to this room.")
    return player


def require_current_player(state: GameState, player_id: str) -> Player:
    player = require_player(state, player_id)
    if state.current_turn_player_id != player_id:
        raise GameError("It is not your turn.")
    return player


def ensure_waiting(state: GameState) -> None:
    if state.status != "waiting":
        raise GameError("The room is no longer waiting.")


def ensure_active(state: GameState) -> None:
    if state.status != "active":
        raise GameError("The game is not active.")


def export_state(state: GameState) -> dict:
    return model_to_dict(touch(state))


def apply_rules_preset(settings: RoomSettings) -> None:
    if settings.rules_preset == "quick":
        settings.rules.quick_mode = True
        settings.rules.require_six_to_start = False
        settings.rules.opening_assist_after = 1
        settings.rules.capture_required_to_enter_home = False
    elif settings.rules_preset == "strict":
        settings.rules.quick_mode = False
        settings.rules.require_six_to_start = True
        settings.rules.opening_assist_after = 0
        settings.rules.capture_required_to_enter_home = True
        settings.rules.extra_turn_on_six = True
        settings.rules.extra_turn_on_capture = True
        settings.rules.extra_turn_on_finish = True
        settings.rules.three_sixes_penalty = True
        settings.rules.safe_tile_captures = False
        settings.rules.bot_six_boost_enabled = False
    elif settings.rules_preset == "casual":
        settings.rules.quick_mode = False
        settings.rules.require_six_to_start = True
        settings.rules.opening_assist_after = max(settings.rules.opening_assist_after, 3)
        settings.rules.capture_required_to_enter_home = False
