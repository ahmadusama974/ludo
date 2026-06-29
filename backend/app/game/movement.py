from copy import deepcopy

from app.game.board import (
    FINISH_PROGRESS,
    TRACK_LENGTH,
    absolute_path_index,
    is_safe_path_index,
    rebuild_board,
)
from app.game.state import GameState, Token, ValidMove


def token_progress(token: Token) -> int:
    if token.state == "active":
        return max(token.position, 0)
    if token.state == "final_path" and token.final_path_index is not None:
        return TRACK_LENGTH + token.final_path_index
    if token.state == "finished":
        return FINISH_PROGRESS
    return -1


def calculate_valid_moves(state: GameState) -> list[ValidMove]:
    if not state.dice_rolled or state.dice_value is None or state.current_turn_player_id is None:
        return []

    moves: list[ValidMove] = []
    player = current_player(state)
    if player is None or player.rank is not None:
        return []

    for token in state.tokens.values():
        if token.player_id != player.id or token.is_finished:
            continue
        move = preview_move(state, token, state.dice_value)
        if move is not None:
            moves.append(move)
    return moves


def preview_move(state: GameState, token: Token, dice_value: int) -> ValidMove | None:
    if token.state == "home":
        if state.settings.rules.require_six_to_start and dice_value != 6 and not opening_assist_available(state, token.player_id):
            return None
        destination = absolute_path_index(token.color, 0)
        captures = captures_at(state, token.player_id, destination)
        return ValidMove(
            token_id=token.id,
            from_state="home",
            to_state="active",
            distance=dice_value,
            destination_path_index=destination,
            captures=captures,
        )

    progress = token_progress(token)
    if progress < 0:
        return None

    new_progress = progress + dice_value
    if new_progress > FINISH_PROGRESS:
        return None

    if token.state == "active" and new_progress >= TRACK_LENGTH and not can_enter_home_lane(state, token):
        wrapped_progress = new_progress % TRACK_LENGTH
        destination = absolute_path_index(token.color, wrapped_progress)
        captures = captures_at(state, token.player_id, destination)
        return ValidMove(
            token_id=token.id,
            from_state=token.state,
            to_state="active",
            distance=dice_value,
            destination_path_index=destination,
            captures=captures,
        )

    if new_progress == FINISH_PROGRESS:
        return ValidMove(
            token_id=token.id,
            from_state=token.state,
            to_state="finished",
            distance=dice_value,
            destination_final_path_index=5,
            finishes=True,
        )

    if new_progress >= TRACK_LENGTH:
        return ValidMove(
            token_id=token.id,
            from_state=token.state,
            to_state="final_path",
            distance=dice_value,
            destination_final_path_index=new_progress - TRACK_LENGTH,
        )

    destination = absolute_path_index(token.color, new_progress)
    captures = captures_at(state, token.player_id, destination)
    return ValidMove(
        token_id=token.id,
        from_state=token.state,
        to_state="active",
        distance=dice_value,
        destination_path_index=destination,
        captures=captures,
    )


def apply_valid_move(state: GameState, move: ValidMove) -> tuple[list[Token], bool]:
    token = state.tokens[move.token_id]
    previous_progress = token_progress(token)
    captured: list[Token] = []
    finished = False

    if move.to_state == "active":
        token.state = "active"
        if move.from_state == "home":
            token.position = 0
        else:
            next_progress = previous_progress + move.distance
            token.position = next_progress % TRACK_LENGTH if next_progress >= TRACK_LENGTH else next_progress
        token.path_index = move.destination_path_index
        token.final_path_index = None
    elif move.to_state == "final_path":
        token.state = "final_path"
        token.position = previous_progress + move.distance
        token.path_index = None
        token.final_path_index = move.destination_final_path_index
    elif move.to_state == "finished":
        token.state = "finished"
        token.position = FINISH_PROGRESS
        token.path_index = None
        token.final_path_index = None
        token.is_finished = True
        finished = True

    if move.to_state == "active" and move.destination_path_index is not None:
        for token_id in move.captures:
            captured_token = state.tokens[token_id]
            captured.append(deepcopy(captured_token))
            captured_token.state = "home"
            captured_token.position = -1
            captured_token.path_index = None
            captured_token.final_path_index = None
            captured_token.is_finished = False

    if captured:
        token.has_captured = True

    state.board = rebuild_board(state.tokens)
    return captured, finished


def captures_at(state: GameState, player_id: str, path_index: int) -> list[str]:
    if is_safe_path_index(path_index) and not state.settings.rules.safe_tile_captures:
        return []

    captures: list[str] = []
    for token in state.tokens.values():
        if token.player_id == player_id:
            continue
        if token.state == "active" and token.path_index == path_index:
            captures.append(token.id)
    return captures


def can_enter_home_lane(state: GameState, token: Token) -> bool:
    return not state.settings.rules.capture_required_to_enter_home or token.has_captured


def opening_assist_available(state: GameState, player_id: str) -> bool:
    threshold = state.settings.rules.opening_assist_after
    if threshold <= 0:
        return False
    player = next((candidate for candidate in state.players if candidate.id == player_id), None)
    if player is None or player.skipped_turns < threshold:
        return False
    return not player_has_token_in_play(state, player_id)


def player_has_token_in_play(state: GameState, player_id: str) -> bool:
    return any(
        token.player_id == player_id and token.state in {"active", "final_path"}
        for token in state.tokens.values()
    )


def current_player(state: GameState):
    if state.current_turn_player_id is None:
        return None
    return next((player for player in state.players if player.id == state.current_turn_player_id), None)
