import random


def roll_die(force: int | None = None, bot_six_boost: bool = False) -> int:
    if force is not None:
        if force < 1 or force > 6:
            raise ValueError("Dice value must be between 1 and 6.")
        return force
    if bot_six_boost:
        return random.choice([1, 2, 3, 4, 5, 6, 6])
    return random.randint(1, 6)

