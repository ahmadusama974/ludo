from app.game.movement import token_progress
from app.game.state import GameState, ValidMove


def choose_bot_move(state: GameState) -> ValidMove | None:
    if not state.valid_moves:
        return None

    finishing = [move for move in state.valid_moves if move.finishes]
    if finishing:
        return finishing[0]

    capturing = [move for move in state.valid_moves if move.captures]
    if capturing:
        return max(capturing, key=lambda move: len(move.captures))

    starters = [move for move in state.valid_moves if move.from_state == "home"]
    if starters:
        return starters[0]

    def score(move: ValidMove) -> int:
        token = state.tokens[move.token_id]
        return token_progress(token)

    return max(state.valid_moves, key=score)

