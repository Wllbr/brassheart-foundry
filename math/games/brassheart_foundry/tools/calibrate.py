"""Quick natural-statistics check before the optimizer (no lookup tables written).

Usage (from the math-sdk root):  env/bin/python games/brassheart_foundry/tools/calibrate.py [n]
"""

import os
import sys
import statistics as st

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from game_config import GameConfig  # noqa: E402
from gamestate import GameState  # noqa: E402

N = int(sys.argv[1]) if len(sys.argv) > 1 else 4000


def run(gs, mode, crit, n, accept=True):
    gs.betmode, gs.criteria = mode, crit
    wins, repeats, full, crucible, rows5 = [], 0, 0, 0, 0
    for i in range(n):
        gs.reset_seed(i + 7_000_000)
        gs.repeat = True
        while gs.repeat:
            gs.reset_book()
            cond = gs.get_current_distribution_conditions()
            from src.calculations.statistics import get_random_outcome

            force = get_random_outcome(cond["ingot_count_weights"]) if cond["force_pour"] else None
            gs.run_base_spin(force)
            gs.evaluate_finalwin()
            if accept:
                gs.check_repeat()
                repeats += 1
            else:
                gs.repeat = False
        wins.append(gs.final_win)
        full += gs.furnace_full
        rows5 += gs.open_rows == 5
    return wins, repeats / n, full / n, rows5 / n


def summary(label, wins, rep, full, rows5):
    nz = [w for w in wins if w > 0]
    print(
        f"{label:28s} mean={st.mean(wins):9.3f} median={st.median(wins):8.2f} max={max(wins):8.1f} "
        f"hit={len(nz)/len(wins):.3f} tries/round={rep:.2f} full={full:.4f} 5rows={rows5:.3f}"
    )


if __name__ == "__main__":
    gs = GameState(GameConfig())
    for mode, crits in [
        ("base", ["basegame", "crucible", "vent"]),
        ("stoke", ["basegame", "crucible", "vent"]),
        ("base", ["pour1", "pour2", "pour3", "wincap"]),
        ("buy_pour", ["pour"]),
        ("buy_double_pour", ["pour"]),
        ("buy_mother_lode", ["pour"]),
    ]:
        for c in crits:
            summary(f"{mode}/{c}", *run(gs, mode, c, N if c != "wincap" else 50, accept=not c.startswith("pour")))
