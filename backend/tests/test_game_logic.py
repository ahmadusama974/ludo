from app.game import actions
from app.game.board import SAFE_INDEXES, absolute_path_index
from app.game.state import RoomSettings, RuleSettings


def make_started_state(rules: RuleSettings | None = None):
    settings = RoomSettings(
        max_players=4,
        allow_bots=True,
        rules=rules or RuleSettings(),
    )
    state, red = actions.create_room("Ada", "red", settings)
    blue = actions.join_room(state, "Ben", "blue")
    actions.set_ready(state, blue, True)
    actions.start_game(state, red)
    return state, red, blue


def test_roll_dice_and_home_move_requires_six():
    state, red, _ = make_started_state()
    actions.roll_for_player(state, red, force=5)
    assert state.dice_rolled is False
    assert state.current_turn_player_id != red

    state.current_turn_player_id = red
    actions.roll_for_player(state, red, force=6)
    assert state.dice_value == 6
    assert len(state.valid_moves) == 4


def test_opening_assist_allows_entry_after_missed_turns():
    state, red, _ = make_started_state(RuleSettings(opening_assist_after=2))

    actions.roll_for_player(state, red, force=1)
    assert next(player for player in state.players if player.id == red).skipped_turns == 1

    state.current_turn_player_id = red
    actions.roll_for_player(state, red, force=2)
    assert next(player for player in state.players if player.id == red).skipped_turns == 2

    state.current_turn_player_id = red
    actions.roll_for_player(state, red, force=3)
    assert len(state.valid_moves) == 4
    token_id = state.valid_moves[0].token_id
    actions.move_selected_token(state, red, token_id)
    assert state.tokens[token_id].state == "active"
    assert next(player for player in state.players if player.id == red).skipped_turns == 0


def test_opening_assist_can_be_disabled():
    state, red, _ = make_started_state(RuleSettings(opening_assist_after=0))
    for value in [1, 2, 3]:
        state.current_turn_player_id = red
        actions.roll_for_player(state, red, force=value)
    assert next(player for player in state.players if player.id == red).skipped_turns == 0
    assert state.valid_moves == []


def test_move_token_from_home_to_start():
    state, red, _ = make_started_state()
    actions.roll_for_player(state, red, force=6)
    token_id = state.valid_moves[0].token_id
    actions.move_selected_token(state, red, token_id)
    token = state.tokens[token_id]
    assert token.state == "active"
    assert token.position == 0
    assert token.path_index == absolute_path_index("red", 0)


def test_move_recalculates_stale_valid_moves():
    state, red, _ = make_started_state()
    actions.roll_for_player(state, red, force=6)
    token_id = state.valid_moves[0].token_id
    state.valid_moves = []
    actions.move_selected_token(state, red, token_id)
    assert state.tokens[token_id].state == "active"


def test_reconnect_by_username_returns_existing_player():
    state, red, _ = make_started_state()
    actions.disconnect_player(state, red)
    player_id = actions.reconnect_by_username(state, "Ada")
    player = next(player for player in state.players if player.id == red)
    assert player_id == red
    assert player.is_connected is True


def test_host_can_create_rematch_lobby():
    state, red, _ = make_started_state()
    state.status = "finished"
    state.winner = red
    state.rankings = [red]
    actions.rematch_game(state, red)
    assert state.status == "waiting"
    assert state.tokens == {}
    assert state.winner is None
    assert next(player for player in state.players if player.id == red).ready is True


def test_capture_on_non_safe_tile():
    rules = RuleSettings(require_six_to_start=False, extra_turn_on_six=False)
    state, red, blue = make_started_state(rules)
    red_token = next(token for token in state.tokens.values() if token.player_id == red)
    blue_token = next(token for token in state.tokens.values() if token.player_id == blue)
    red_token.state = "active"
    red_token.position = 1
    red_token.path_index = absolute_path_index("red", 1)
    blue_token.state = "active"
    blue_token.position = 41
    blue_token.path_index = absolute_path_index("red", 2)
    state.current_turn_player_id = red
    actions.roll_for_player(state, red, force=1)
    actions.move_selected_token(state, red, red_token.id)
    assert blue_token.state == "home"


def test_safe_tile_blocks_capture():
    state, red, blue = make_started_state(RuleSettings(require_six_to_start=False, extra_turn_on_six=False))
    safe_index = 8
    red_token = next(token for token in state.tokens.values() if token.player_id == red)
    blue_token = next(token for token in state.tokens.values() if token.player_id == blue)
    red_token.state = "active"
    red_token.position = 7
    red_token.path_index = absolute_path_index("red", 7)
    destination_progress = 1
    blue_token.state = "active"
    blue_token.position = 0
    blue_token.path_index = safe_index
    state.current_turn_player_id = red
    actions.roll_for_player(state, red, force=destination_progress)
    actions.move_selected_token(state, red, red_token.id)
    assert blue_token.state == "active"


def test_final_path_and_exact_finish_required():
    state, red, _ = make_started_state(RuleSettings(require_six_to_start=False))
    token = next(token for token in state.tokens.values() if token.player_id == red)
    token.state = "active"
    token.has_captured = True
    token.position = 51
    token.path_index = absolute_path_index("red", 51)
    for other in state.tokens.values():
        if other.player_id == red and other.id != token.id:
            other.state = "finished"
            other.is_finished = True
            other.position = 58
    state.current_turn_player_id = red
    actions.roll_for_player(state, red, force=2)
    assert state.valid_moves[0].to_state == "final_path"
    actions.move_selected_token(state, red, token.id)
    assert token.state == "final_path"
    state.current_turn_player_id = red
    actions.roll_for_player(state, red, force=6)
    assert state.valid_moves == []


def test_capture_required_token_goes_around_instead_of_home_lane():
    state, red, _ = make_started_state(RuleSettings(require_six_to_start=False, extra_turn_on_six=False))
    token = next(token for token in state.tokens.values() if token.player_id == red)
    token.state = "active"
    token.position = 51
    token.path_index = absolute_path_index("red", 51)
    state.current_turn_player_id = red
    actions.roll_for_player(state, red, force=2)
    assert state.valid_moves[0].to_state == "active"
    assert state.valid_moves[0].destination_path_index == absolute_path_index("red", 1)
    actions.move_selected_token(state, red, token.id)
    assert token.state == "active"
    assert token.position == 1
    assert token.path_index == absolute_path_index("red", 1)


def test_capture_unlocks_home_lane_and_preserves_final_progress():
    state, red, _ = make_started_state(RuleSettings(require_six_to_start=False, extra_turn_on_six=False))
    token = next(token for token in state.tokens.values() if token.player_id == red)
    token.state = "active"
    token.has_captured = True
    token.position = 51
    token.path_index = absolute_path_index("red", 51)
    state.current_turn_player_id = red
    actions.roll_for_player(state, red, force=2)
    assert state.valid_moves[0].to_state == "final_path"
    actions.move_selected_token(state, red, token.id)
    assert token.state == "final_path"
    assert token.position == 53
    assert token.final_path_index == 1


def test_three_sixes_penalty_skips_turn():
    state, red, _ = make_started_state()
    state.current_turn_player_id = red
    state.consecutive_sixes[red] = 2
    actions.roll_for_player(state, red, force=6)
    assert state.current_turn_player_id != red
    assert state.consecutive_sixes[red] == 0


def test_bot_prefers_finishing_move():
    settings = RoomSettings(max_players=4, allow_bots=True, rules=RuleSettings(require_six_to_start=False))
    state, red = actions.create_room("Ada", "red", settings)
    blue = actions.join_room(state, "Ben", "blue")
    actions.set_ready(state, blue, True)
    bot_id = actions.add_bot(state, red)
    actions.start_game(state, red)
    bot = next(player for player in state.players if player.id == bot_id)
    state.current_turn_player_id = bot.id
    token = next(token for token in state.tokens.values() if token.player_id == bot.id)
    token.state = "final_path"
    token.has_captured = True
    token.final_path_index = 5
    token.position = 57
    actions.roll_for_player(state, bot.id, force=1)
    actions.apply_bot_turn(state)
    assert token.is_finished
