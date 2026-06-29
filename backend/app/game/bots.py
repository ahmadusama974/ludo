from app.game.board import TRACK_LENGTH, is_safe_path_index
from app.game.movement import player_has_token_in_play, token_progress
from app.game.state import GameState, ValidMove


def choose_bot_move(state: GameState) -> ValidMove | None:
    if not state.valid_moves:
        return None

    return max(state.valid_moves, key=lambda move: score_move(state, move))


def score_move(state: GameState, move: ValidMove) -> int:
    token = state.tokens[move.token_id]
    score = 0

    if move.finishes:
        score += 10_000

    if move.to_state == "final_path":
        score += 1_800 + (move.destination_final_path_index or 0) * 120

    if move.captures:
        score += 3_000 * len(move.captures)
        if state.settings.rules.capture_required_to_enter_home and not token.has_captured:
            score += 2_500
        score += captured_token_value(state, move)

    if move.from_state == "home":
        score += 900
        if not player_has_token_in_play(state, token.player_id):
            score += 900

    destination_progress = destination_progress_for_move(state, move)
    score += destination_progress * 12

    if move.destination_path_index is not None:
        if is_safe_path_index(move.destination_path_index) and not state.settings.rules.safe_tile_captures:
            score += 450
        score -= landing_danger(state, move) * 320

    if state.settings.rules.capture_required_to_enter_home and token.has_captured:
        score += 250

    return score


def captured_token_value(state: GameState, move: ValidMove) -> int:
    value = 0
    for token_id in move.captures:
        captured = state.tokens[token_id]
        value += max(token_progress(captured), 0) * 15
        if captured.has_captured:
            value += 250
    return value


def landing_danger(state: GameState, move: ValidMove) -> int:
    if move.destination_path_index is None:
        return 0
    if is_safe_path_index(move.destination_path_index) and not state.settings.rules.safe_tile_captures:
        return 0

    danger = 0
    for opponent in state.tokens.values():
        if opponent.player_id == state.current_turn_player_id:
            continue
        if opponent.state != "active" or opponent.path_index is None:
            continue
        distance = (move.destination_path_index - opponent.path_index) % TRACK_LENGTH
        if 1 <= distance <= 6:
            danger += 1
    return danger


def destination_progress_for_move(state: GameState, move: ValidMove) -> int:
    if move.finishes:
        return TRACK_LENGTH + 6
    if move.to_state == "final_path" and move.destination_final_path_index is not None:
        return TRACK_LENGTH + move.destination_final_path_index
    token = state.tokens[move.token_id]
    if move.from_state == "home":
        return 0
    progress = token_progress(token)
    if progress < 0:
        return 0
    return (progress + move.distance) % TRACK_LENGTH
