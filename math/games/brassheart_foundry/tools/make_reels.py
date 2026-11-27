"""Generate the base reel strip (BR0.csv) for Brassheart Foundry.

Ingots and Crucibles are not on the strips: they are dropped onto the board
cell by cell (see game_executables.draw_base_board), which keeps their
frequency exact and lets the math force a given ingot count for The Pour.
Run from anywhere: python tools/make_reels.py
"""

import os
import random

# symbol -> stops per reel (reel 1 has no wild: Cog Wild lands on reels 2-5 only)
COUNTS = {
    "L1": [11, 11, 11, 11, 11],
    "L2": [12, 12, 12, 12, 12],
    "L3": [13, 13, 13, 13, 13],
    "L4": [16, 14, 14, 14, 14],
    "H1": [4, 4, 4, 4, 4],
    "H2": [5, 5, 5, 5, 5],
    "H3": [6, 6, 6, 6, 6],
    "H4": [7, 7, 7, 7, 7],
    "W": [0, 2, 2, 2, 2],
}


def build_reel(idx, rng):
    syms = []
    for s, c in COUNTS.items():
        syms += [s] * c[idx]
    # shuffle until no symbol repeats more than twice in a row (wraps around)
    while True:
        rng.shuffle(syms)
        n = len(syms)
        if all(not (syms[i] == syms[(i + 1) % n] == syms[(i + 2) % n]) for i in range(n)):
            return syms


def main():
    rng = random.Random(20261127)
    reels = [build_reel(i, rng) for i in range(5)]
    length = max(len(r) for r in reels)
    out = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "reels", "BR0.csv")
    with open(out, "w", encoding="UTF-8") as f:
        for row in range(length):
            f.write(",".join(r[row % len(r)] for r in reels) + "\n")
    print("wrote", out, [len(r) for r in reels])


if __name__ == "__main__":
    main()
