"""Book events specific to Brassheart Foundry.

All money amounts are integers in hundredths of the bet (SDK convention), e.g. 250 = 2.5x.
Base-board positions use the padded row index (row + 1) like the SDK reveal event.
Pour-grid positions are {reel 0-4, row 0-4} with row 0 at the top; the three base rows
become rows 2-4, row 1 opens next and row 0 last.
"""

from src.events.events import json_ready_sym

STEAM_VENT = "steamVent"
CRUCIBLE_COLLECT = "crucibleCollect"
POUR_TRIGGER = "pourTrigger"
RESPIN = "respin"
INGOT_LOCK = "ingotLock"
HAMMER = "hammer"
ROW_UNLOCK = "rowUnlock"
CRUCIBLE_BONUS_COLLECT = "crucibleBonusCollect"
FURNACE_FULL = "furnaceFull"
POUR_END = "pourEnd"


def cents(x) -> int:
    return int(round(x * 100, 0))


def _sym(symbol, special_attributes):
    s = json_ready_sym(symbol, special_attributes)
    if "prize" in symbol.defn.special_flags:
        s["prize"] = cents(symbol.prize or 0)
    return s


def reveal_base_event(gamestate):
    """Board reveal with ingot values in cents. Same shape as the SDK 'reveal' event."""
    special_attributes = list(gamestate.config.special_symbols.keys())
    board = []
    for reel, _ in enumerate(gamestate.board):
        col = [_sym(s, special_attributes) for s in gamestate.board[reel]]
        if gamestate.config.include_padding:
            col = [_sym(gamestate.top_symbols[reel], special_attributes)] + col
            col.append(_sym(gamestate.bottom_symbols[reel], special_attributes))
        board.append(col)
    gamestate.book.add_event(
        {
            "index": len(gamestate.book.events),
            "type": "reveal",
            "board": board,
            "paddingPositions": list(gamestate.reel_positions),
            "gameType": gamestate.gametype,
            "anticipation": list(gamestate.anticipation),
        }
    )


def steam_vent_event(gamestate):
    pad = 1 if gamestate.config.include_padding else 0
    gamestate.book.add_event(
        {
            "index": len(gamestate.book.events),
            "type": STEAM_VENT,
            "wilds": [{"reel": r, "row": w + pad} for (r, w) in gamestate.vent_positions],
        }
    )


def crucible_collect_event(gamestate, crucible_pos, ingot_positions, amount):
    pad = 1 if gamestate.config.include_padding else 0
    gamestate.book.add_event(
        {
            "index": len(gamestate.book.events),
            "type": CRUCIBLE_COLLECT,
            "crucible": {"reel": crucible_pos[0], "row": crucible_pos[1] + pad},
            "ingots": [{"reel": r, "row": w + pad, "value": cents(v)} for (r, w, v) in ingot_positions],
            "amount": cents(amount),
        }
    )


def _cell(reel, row, cell):
    return {"reel": reel, "row": row, "type": cell["type"], "value": cents(cell["value"])}


def pour_trigger_event(gamestate, tier):
    locked = []
    for reel in range(gamestate.config.num_reels):
        for row in range(gamestate.config.pour_rows):
            if gamestate.grid[reel][row] is not None:
                locked.append(_cell(reel, row, gamestate.grid[reel][row]))
    gamestate.book.add_event(
        {
            "index": len(gamestate.book.events),
            "type": POUR_TRIGGER,
            "tier": tier,
            "tierName": {1: "The Pour", 2: "Double Pour", 3: "Mother Lode"}[tier],
            "rowsOpen": gamestate.open_rows,
            "heat": gamestate.heat,
            "respins": gamestate.respins,
            "locked": locked,
        }
    )


def respin_event(gamestate):
    gamestate.book.add_event(
        {"index": len(gamestate.book.events), "type": RESPIN, "respinsLeft": gamestate.respins}
    )


def ingot_lock_event(gamestate, new_cells):
    gamestate.book.add_event(
        {
            "index": len(gamestate.book.events),
            "type": INGOT_LOCK,
            "new": [_cell(r, w, c) for (r, w, c) in new_cells],
            "gauge": gamestate.gauge,
        }
    )


def crucible_bonus_collect_event(gamestate, reel, row, amount):
    gamestate.book.add_event(
        {
            "index": len(gamestate.book.events),
            "type": CRUCIBLE_BONUS_COLLECT,
            "crucible": {"reel": reel, "row": row},
            "amount": cents(amount),
            "boardTotal": cents(gamestate.grid_total()),
        }
    )


def hammer_event(gamestate, reel, row):
    gamestate.book.add_event(
        {"index": len(gamestate.book.events), "type": HAMMER, "reel": reel, "row": row, "heat": gamestate.heat}
    )


def row_unlock_event(gamestate, cause):
    gamestate.book.add_event(
        {
            "index": len(gamestate.book.events),
            "type": ROW_UNLOCK,
            "row": gamestate.config.pour_rows - gamestate.open_rows,
            "rowsOpen": gamestate.open_rows,
            "cause": cause,
            "respinsLeft": gamestate.respins,
        }
    )


def furnace_full_event(gamestate):
    gamestate.book.add_event(
        {
            "index": len(gamestate.book.events),
            "type": FURNACE_FULL,
            "amount": cents(gamestate.config.full_furnace_prize),
        }
    )


def pour_end_event(gamestate, ingot_total, total):
    cells = []
    for reel in range(gamestate.config.num_reels):
        for row in range(gamestate.config.pour_rows):
            c = gamestate.grid[reel][row]
            if c is not None and c["value"] > 0:
                cells.append(_cell(reel, row, c))
    gamestate.book.add_event(
        {
            "index": len(gamestate.book.events),
            "type": POUR_END,
            "cells": cells,  # left to right, top to bottom: the tick-up order
            "ingotTotal": cents(ingot_total),
            "heat": gamestate.heat,
            "furnaceFull": gamestate.furnace_full,
            "amount": cents(min(total, gamestate.config.wincap)),
        }
    )
