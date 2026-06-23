from app.game.state import COLORS, Color, Tile, Token

TRACK_COORDS: list[tuple[int, int]] = [
    (6, 1),
    (6, 2),
    (6, 3),
    (6, 4),
    (6, 5),
    (5, 6),
    (4, 6),
    (3, 6),
    (2, 6),
    (1, 6),
    (0, 6),
    (0, 7),
    (0, 8),
    (1, 8),
    (2, 8),
    (3, 8),
    (4, 8),
    (5, 8),
    (6, 9),
    (6, 10),
    (6, 11),
    (6, 12),
    (6, 13),
    (6, 14),
    (7, 14),
    (8, 14),
    (8, 13),
    (8, 12),
    (8, 11),
    (8, 10),
    (8, 9),
    (9, 8),
    (10, 8),
    (11, 8),
    (12, 8),
    (13, 8),
    (14, 8),
    (14, 7),
    (14, 6),
    (13, 6),
    (12, 6),
    (11, 6),
    (10, 6),
    (9, 6),
    (8, 5),
    (8, 4),
    (8, 3),
    (8, 2),
    (8, 1),
    (8, 0),
    (7, 0),
    (6, 0),
]

START_INDEX: dict[Color, int] = {
    "red": 0,
    "blue": 13,
    "green": 26,
    "yellow": 39,
}

SAFE_INDEXES = {0, 8, 13, 21, 26, 34, 39, 47}

HOME_COORDS: dict[Color, list[tuple[int, int]]] = {
    "red": [(2, 2), (2, 4), (4, 2), (4, 4)],
    "blue": [(2, 10), (2, 12), (4, 10), (4, 12)],
    "green": [(10, 10), (10, 12), (12, 10), (12, 12)],
    "yellow": [(10, 2), (10, 4), (12, 2), (12, 4)],
}

FINAL_PATH_COORDS: dict[Color, list[tuple[int, int]]] = {
    "red": [(7, 1), (7, 2), (7, 3), (7, 4), (7, 5), (7, 6)],
    "blue": [(1, 7), (2, 7), (3, 7), (4, 7), (5, 7), (6, 7)],
    "green": [(7, 13), (7, 12), (7, 11), (7, 10), (7, 9), (7, 8)],
    "yellow": [(13, 7), (12, 7), (11, 7), (10, 7), (9, 7), (8, 7)],
}

FINISH_COORD = (7, 7)
TRACK_LENGTH = len(TRACK_COORDS)
FINAL_STEPS = 6
FINISH_PROGRESS = TRACK_LENGTH + FINAL_STEPS


def absolute_path_index(color: Color, progress: int) -> int:
    return (START_INDEX[color] + progress) % TRACK_LENGTH


def is_safe_path_index(path_index: int) -> bool:
    return path_index in SAFE_INDEXES


def rebuild_board(tokens: dict[str, Token]) -> list[Tile]:
    occupants_by_tile: dict[str, list[str]] = {}
    for token in tokens.values():
        tile_id = tile_id_for_token(token)
        occupants_by_tile.setdefault(tile_id, []).append(token.id)

    tiles: list[Tile] = []
    for index, (row, col) in enumerate(TRACK_COORDS):
        safe = is_safe_path_index(index)
        tiles.append(
            Tile(
                id=f"track-{index}",
                type="safe" if safe else "track",
                safe=safe,
                color=start_color_for_index(index),
                row=row,
                col=col,
                occupants=occupants_by_tile.get(f"track-{index}", []),
            )
        )

    for color in COLORS:
        for slot, (row, col) in enumerate(HOME_COORDS[color]):
            tiles.append(
                Tile(
                    id=f"{color}-home-{slot}",
                    type="home",
                    color=color,
                    row=row,
                    col=col,
                    occupants=occupants_by_tile.get(f"{color}-home-{slot}", []),
                )
            )
        for slot, (row, col) in enumerate(FINAL_PATH_COORDS[color]):
            tiles.append(
                Tile(
                    id=f"{color}-final-{slot}",
                    type="final",
                    color=color,
                    row=row,
                    col=col,
                    occupants=occupants_by_tile.get(f"{color}-final-{slot}", []),
                )
            )

    tiles.append(
        Tile(
            id="finish",
            type="finish",
            safe=True,
            row=FINISH_COORD[0],
            col=FINISH_COORD[1],
            occupants=occupants_by_tile.get("finish", []),
        )
    )
    return tiles


def tile_id_for_token(token: Token) -> str:
    if token.state == "home":
        return f"{token.color}-home-{token.token_number}"
    if token.state == "active" and token.path_index is not None:
        return f"track-{token.path_index}"
    if token.state == "final_path" and token.final_path_index is not None:
        return f"{token.color}-final-{token.final_path_index}"
    if token.state == "finished":
        return "finish"
    return f"{token.color}-home-{token.token_number}"


def start_color_for_index(index: int) -> Color | None:
    for color, start_index in START_INDEX.items():
        if start_index == index:
            return color
    return None
