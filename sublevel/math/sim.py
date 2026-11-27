"""SUBLEVEL math prototype simulator.

6 reels, 3..12 rows (floors). Ways pays with multiplicative wild multipliers.
Each cascade step (win or Pink Slip) opens a new floor at the bottom.
Cells refill in place from the reel band of their floor.
"""
import random, sys, json, math
from collections import Counter

REELS = 6
MAXH = 12
NPAY = 9            # 0-3 low, 4-5 mid, 6-8 high
W, S, P, D = 9, 10, 11, 12   # D = dark (unlit, non-paying) cell
MAXWIN = 50000.0  # overridden by cfg["maxwin"]

CFG = {
    # pays per way, index by count 3,4,5,6
    "pay": [
        [0.05, 0.10, 0.20, 0.40],   # L1 mug
        [0.05, 0.10, 0.20, 0.40],   # L2 stapler
        [0.05, 0.10, 0.25, 0.50],   # L3 lanyard
        [0.05, 0.15, 0.25, 0.50],   # L4 shredder
        [0.10, 0.20, 0.40, 1.00],   # M1 intern
        [0.10, 0.25, 0.50, 1.50],   # M2 manager
        [0.20, 0.50, 1.00, 2.50],   # H1 director
        [0.25, 0.75, 1.50, 4.00],   # H2 executive
        [0.50, 1.00, 2.50, 10.0],   # H3 shareholder
    ],
    # per-band cell weights: 9 paying, W, S, P
    "bands": [
        [30, 30, 28, 28, 14, 12, 6, 4, 2,  3.0, 1.6, 0.6],   # B1-B3 staff
        [22, 22, 22, 22, 16, 14, 9, 6, 3,  3.5, 1.6, 0.7],   # B4-B6 management
        [16, 16, 16, 16, 14, 14, 12, 9, 5, 4.0, 1.6, 0.7],   # B7-B9 board
        [10, 10, 10, 10, 12, 12, 14, 12, 8, 4.5, 1.6, 0.7],  # B10-B12 shareholders
    ],
    # wild multiplier distributions per band (value, weight)
    "wmult": [
        [(1, 1)],
        [(1, 1)],
        [(1, 70), (2, 18), (3, 7), (5, 4), (10, 1)],
        [(1, 50), (2, 22), (3, 12), (5, 9), (10, 5), (25, 1.5), (100, 0.5)],
    ],
    "elev_p": 0.10,          # per reel chance of elevator stack on initial drop
    "elev_reveal": [10, 10, 10, 10, 9, 8, 6, 4, 2, 2],  # 9 paying + W
    "cavein_p": 0.012,       # base: start spin at B6
    "bonus_spins": [10, 10, 12],
    "bonus_start_h": [3, 6, 9],
    "retrig_spins": 2,
    "bonus_scatter_mult": 1.0,
    "base_scatter_mult": 1.0,
}

def band_of(row):
    return min(row // 3, 3)

class Game:
    def __init__(self, cfg, rng):
        self.c = cfg
        self.rng = rng
        self.removed = set()   # Hostile Takeover removed symbols
        self.scatter_mult = 1.0
        self.in_bonus = False
        self.desk = None
        self._prep()

    def _prep(self):
        c = self.c
        self.cum = []
        for b, wts in enumerate(c["bands"]):
            wts = list(wts)
            for s in self.removed:
                wts[s] = 0
            wts[S] *= self.scatter_mult
            if self.in_bonus:
                wts[W] *= c.get("bonus_w_factor", 1.0)
                wts[D] *= c.get("bonus_d_factor", 1.0)
            self.cum.append((list(range(13)), wts))
        self.wm = [([v for v, _ in d], [w for _, w in d]) for d in c["wmult"]]

    def draw(self, row, reel):
        syms, wts = self.cum[band_of(row)]
        while True:
            s = self.rng.choices(syms, wts)[0]
            if s == W and reel == 0:
                continue
            return s

    def wmult(self, row):
        v, w = self.wm[band_of(row)]
        return self.rng.choices(v, w)[0]

    def new_cell(self, row, reel):
        s = self.draw(row, reel)
        m = self.wmult(row) if s == W else 1
        if self.desk is not None and s < NPAY:
            m = self.desk[reel][row]
        return [s, m]

    def eval_wins(self, board, h):
        """Ways pays. A way's multiplier is 1 + sum(m-1) over multiplier wilds on it."""
        total = 0.0
        win_cells = set()
        pay = self.c["pay"]
        for s in range(NPAY):
            if s in self.removed:
                continue
            cnt = []
            extra = []
            for r in range(REELS):
                col = board[r]
                cs = 0
                ex = 0
                for y in range(h):
                    cell = col[y]
                    if cell[0] == s or cell[0] == W:
                        cs += 1
                        ex += cell[1] - 1
                if cs == 0:
                    break
                cnt.append(cs)
                extra.append(ex)
            n = len(cnt)
            if n >= 3:
                ways = 1
                for v in cnt:
                    ways *= v
                mult_sum = ways
                for r in range(n):
                    if extra[r]:
                        mult_sum += extra[r] * ways // cnt[r]
                total += pay[s][n - 3] * mult_sum
                for r in range(n):
                    col = board[r]
                    for y in range(h):
                        if col[y][0] == s or col[y][0] == W:
                            win_cells.add((r, y))
        return total, win_cells

    def run_chain(self, board, h, sticky):
        """Resolve cascades. Returns (win, h, scatter_count)."""
        win = 0.0
        while True:
            w, cells = self.eval_wins(board, h)
            if w > 0:
                win += w * self.G
            else:
                # pink slip
                ps = [(r, y) for r in range(REELS) for y in range(h) if board[r][y][0] == P]
                if not ps:
                    break
                present = {board[r][y][0] for r in range(REELS) for y in range(h)}
                low = next((s for s in range(4) if s in present), None)
                cells = set(ps)
                if low is not None:
                    cells |= {(r, y) for r in range(REELS) for y in range(h) if board[r][y][0] == low}
            if win >= MAXWIN:
                return MAXWIN, h, 0
            for (r, y) in cells:
                cell = board[r][y]
                if sticky and cell[0] == W and cell[1] > 1:
                    self.desk[r][y] = (self.desk[r][y] + cell[1]) if self.c.get("desk_add") else max(self.desk[r][y], cell[1])
                board[r][y] = self.new_cell(y, r)
            if h < MAXH:
                for r in range(REELS):
                    board[r][h] = self.new_cell(h, r)
                h += 1
            elif self.c.get("overflow", 0):
                self.G += self.c["overflow"]
        sc = sum(1 for r in range(REELS) for y in range(h) if board[r][y][0] == S)
        return win, h, sc

    def fresh_board(self, h, keep=None):
        board = [[None] * MAXH for _ in range(REELS)]
        for r in range(REELS):
            for y in range(h):
                if keep and keep[r][y] is not None:
                    board[r][y] = keep[r][y]
                else:
                    board[r][y] = self.new_cell(y, r)
        # elevators
        c = self.c
        elev = []
        for r in range(REELS):
            if self.rng.random() < c["elev_p"]:
                k = self.rng.choice((2, 3, 4))
                k = min(k, h)
                a = self.rng.randrange(0, h - k + 1)
                for y in range(a, a + k):
                    if not (keep and keep[r][y] is not None):
                        elev.append((r, y))
        if elev:
            syms = list(range(NPAY)) + [W]
            wts = list(c["elev_reveal"])
            for s in self.removed:
                wts[s] = 0
            s = self.rng.choices(syms, wts)[0]
            if s == W and any(r == 0 for r, _ in elev):
                # reel 1 cannot hold wild: reveal H3 instead there
                pass
            for (r, y) in elev:
                ss = s if not (s == W and r == 0) else 8
                board[r][y] = [ss, self.wmult(y) if ss == W else 1]
        return board

    def count_s(self, board, h):
        return sum(1 for r in range(REELS) for y in range(h) if board[r][y][0] == S)

    def base_spin(self):
        h = 6 if self.rng.random() < self.c["cavein_p"] else 3
        self.G = 1
        board = self.fresh_board(h)
        sc = self.count_s(board, h)
        win, h, _ = self.run_chain(board, h, False)
        trig = None
        if sc >= 3:
            trig = min(sc, 5) - 3
        return win, trig

    def bonus(self, tier):
        c = self.c
        self.removed = set()
        self.scatter_mult = c["bonus_scatter_mult"]
        self.in_bonus = True
        self._prep()
        spins = c["bonus_spins"][tier]
        h = c["bonus_start_h"][tier]
        total = 0.0
        self.G = 1
        self.desk = [[1] * MAXH for _ in range(REELS)] if tier >= 1 else None
        while spins > 0 and total < MAXWIN:
            spins -= 1
            sticky = tier >= 1
            board = self.fresh_board(h)
            sc = self.count_s(board, h)
            win, h, _ = self.run_chain(board, h, sticky)
            total += win
            if sc >= 2:
                spins += c["retrig_spins"]
                if tier < 2:
                    tier += 1
                    if self.desk is None:
                        self.desk = [[1] * MAXH for _ in range(REELS)]
            if tier == 2 and sc >= 1:
                for _ in range(sc):
                    nxt = next((s for s in range(4) if s not in self.removed), None)
                    if nxt is not None:
                        self.removed.add(nxt)
                self._prep()
        self.removed = set()
        self.scatter_mult = 1.0
        self.in_bonus = False
        self.desk = None
        self._prep()
        return min(total, MAXWIN)


def run(mode, n, seed, cfg=CFG):
    global MAXWIN
    MAXWIN = float(cfg.get("maxwin", 50000))
    rng = random.Random(seed)
    g = Game(cfg, rng)
    tot = 0.0
    hits = 0
    trig = Counter()
    bonus_tot = 0.0
    maxwins = 0
    dist = Counter()
    top = []
    for i in range(n):
        if mode == "base":
            w, t = g.base_spin()
            bw = 0.0
            if t is not None:
                trig[t] += 1
                bw = g.bonus(t)
                bonus_tot += bw
            w = min(w + bw, MAXWIN)
        else:
            w = g.bonus(int(mode))
        tot += w
        if w > 1000:
            top.append(round(w))
        if w > 0:
            hits += 1
        if w >= MAXWIN:
            maxwins += 1
        b = 0 if w == 0 else int(math.floor(math.log10(w) * 2)) if w >= 1 else -1
        dist[b] += 1
    return {"n": n, "tot": tot, "hits": hits, "trig": dict(trig), "bonus_tot": bonus_tot,
            "maxwins": maxwins, "dist": dict(dist), "top": sorted(top)[-50:]}

if __name__ == "__main__":
    mode, n, seed = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
    cfg = CFG
    if len(sys.argv) > 4:
        cfg = json.load(open(sys.argv[4]))
        cfg["wmult"] = [[tuple(x) for x in d] for d in cfg["wmult"]]
    print(json.dumps(run(mode, n, seed, cfg)))
