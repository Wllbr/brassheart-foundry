"""Brassheart Foundry: game configuration (inherits src/config/config.py).

5x3, 20 fixed lines. Molten ingots drop onto the board; 6+ ingots start
The Pour, a hold-and-win round on a furnace grid that grows from 3 to 5 rows.
"""

import os
from copy import deepcopy
from src.config.config import Config
from src.config.distributions import Distribution
from src.config.betmode import BetMode


# Ingot values in multiples of the total bet. Bronze 1-5x, Silver 10-25x, Gold 50-100x.
BASE_INGOT_VALUES = {1: 400, 2: 250, 3: 150, 5: 90, 10: 40, 15: 20, 20: 10, 25: 6, 50: 2, 100: 1}

# Hold-and-win landing profiles. land_prob is per empty open cell per respin (a number, or a dict by tier).
POUR_PROFILE = {
    "land_prob": {1: 0.1005, 2: 0.106, 3: 0.152},  # by tier
    "symbol_weights": {"I": 900, "HM": 35, "CR": 25, "BL": 40},
    "ingot_values": BASE_INGOT_VALUES,
}
# Used only by the "wincap" criteria so the 5,000x outcome can be simulated in reasonable time.
WINCAP_PROFILE = {
    "land_prob": 0.30,
    "symbol_weights": {"I": 700, "HM": 120, "CR": 80, "BL": 100},
    "ingot_values": {5: 100, 10: 100, 25: 100, 50: 80, 100: 60},
}

TIER_START = {
    # tier: (rows open, starting Heat, starting Crucible)
    1: (3, 1, False),
    2: (4, 2, False),
    3: (5, 2, True),
}


class GameConfig(Config):
    """Singleton game configuration."""

    _instance = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance

    def __init__(self):
        super().__init__()
        self.game_id = "brassheart_foundry"
        self.provider_number = 0
        self.provider_name = "brassheart_studio"
        self.game_name = "brassheart_foundry"
        self.working_name = "Brassheart Foundry"
        self.wincap = 5000.0
        self.win_type = "lines"
        self.rtp = 0.9650
        self.construct_paths()

        # Board
        self.num_reels = 5
        self.num_rows = [3] * self.num_reels
        self.pour_rows = 5  # furnace grid height in The Pour
        self.pour_min_ingots = 6
        self.pour_respins = 3
        self.gauge_thresholds = [5, 10]  # new ingots that open the next row (+1 respin)
        self.full_furnace_prize = 1000.0
        self.tier_start = TIER_START

        # L1 Rivet, L2 Gauge, L3 Wrench, L4 Valve, H1 Automaton Heart, H2 Brass Lantern,
        # H3 Steam Piston, H4 Copper Gear. Pays are multiples of the total bet.
        self.paytable = {
            (5, "H1"): 10.0, (4, "H1"): 2.5, (3, "H1"): 0.5,
            (5, "H2"): 5.0, (4, "H2"): 1.5, (3, "H2"): 0.4,
            (5, "H3"): 3.0, (4, "H3"): 1.0, (3, "H3"): 0.3,
            (5, "H4"): 2.0, (4, "H4"): 0.6, (3, "H4"): 0.2,
            (5, "L1"): 1.0, (4, "L1"): 0.3, (3, "L1"): 0.1,
            (5, "L2"): 0.8, (4, "L2"): 0.3, (3, "L2"): 0.1,
            (5, "L3"): 0.6, (4, "L3"): 0.2, (3, "L3"): 0.1,
            (5, "L4"): 0.5, (4, "L4"): 0.2, (3, "L4"): 0.1,
        }

        self.paylines = {
            1: [1, 1, 1, 1, 1],
            2: [0, 0, 0, 0, 0],
            3: [2, 2, 2, 2, 2],
            4: [0, 1, 2, 1, 0],
            5: [2, 1, 0, 1, 2],
            6: [0, 0, 1, 2, 2],
            7: [2, 2, 1, 0, 0],
            8: [1, 0, 1, 2, 1],
            9: [1, 2, 1, 0, 1],
            10: [0, 1, 1, 1, 2],
            11: [2, 1, 1, 1, 0],
            12: [0, 1, 0, 1, 2],
            13: [2, 1, 2, 1, 0],
            14: [1, 1, 0, 1, 1],
            15: [1, 1, 2, 1, 1],
            16: [0, 2, 1, 0, 2],
            17: [2, 0, 1, 2, 0],
            18: [0, 0, 2, 0, 0],
            19: [2, 2, 0, 2, 2],
            20: [1, 0, 0, 0, 1],
        }

        self.include_padding = True
        # I = molten ingot (cash), CR = Crucible (collector, reel 5 in base). Hammer and Bellows
        # only exist inside The Pour and are written to the book as grid cells, not board symbols.
        self.special_symbols = {
            "wild": ["W"],
            "prize": ["I", "CR"],
            "ingot": ["I"],
            "crucible": ["CR"],
        }
        # Not used (no scatters) but read by shared SDK helpers.
        self.freespin_triggers = {self.basegame_type: {6: 3}, self.freegame_type: {6: 3}}
        self.anticipation_triggers = {self.basegame_type: 4, self.freegame_type: 4}

        reels = {"BR0": "BR0.csv"}
        self.reels = {}
        for r, f in reels.items():
            self.reels[r] = self.read_reels_csv(os.path.join(self.reels_path, f))
        self.padding_reels[self.basegame_type] = self.reels["BR0"]

        self.bet_modes = self._build_bet_modes()

    # ------------------------------------------------------------------ modes
    def _cond(
        self,
        ingot_prob,
        force_pour=False,
        ingot_counts=None,
        profile=POUR_PROFILE,
        crucible=0.0,
        vent=0.0,
        pay_base=True,
    ):
        """Simulation conditions for one criteria.

        crucible / vent: chance of a Crucible on reel 5 / a Steam Vent, or "force" to guarantee one.
        pay_base: False for bought features, which start from a trigger board and pay only The Pour.
        """
        return {
            "reel_weights": {self.basegame_type: {"BR0": 1}, self.freegame_type: {"BR0": 1}},
            "ingot_prob": ingot_prob,
            "ingot_values": BASE_INGOT_VALUES,
            "crucible_prob": 1.0 if crucible == "force" else crucible,
            "force_crucible_collect": crucible == "force",
            "vent_prob": 1.0 if vent == "force" else vent,
            "vent_wilds": {2: 50, 3: 35, 4: 15},
            "pay_base": pay_base,
            "force_pour": force_pour,
            "ingot_count_weights": ingot_counts or {},
            "pour_profile": deepcopy(profile),
            "force_wincap": False,
            "force_freegame": force_pour,
        }

    def _build_bet_modes(self):
        wc = self.wincap
        tier1 = {6: 70, 7: 30}
        tier2 = {8: 70, 9: 30}
        tier3 = {10: 65, 11: 25, 12: 10}

        def spin_mode(name, cost, ingot_prob):
            return BetMode(
                name=name,
                cost=cost,
                rtp=self.rtp,
                max_win=wc,
                auto_close_disabled=False,
                is_feature=True,
                is_buybonus=False,
                distributions=[
                    Distribution(
                        criteria="wincap",
                        quota=0.001,
                        win_criteria=wc,
                        conditions=self._cond(ingot_prob, True, tier3, WINCAP_PROFILE),
                    ),
                    Distribution(criteria="pour3", quota=0.02, conditions=self._cond(ingot_prob, True, tier3)),
                    Distribution(criteria="pour2", quota=0.04, conditions=self._cond(ingot_prob, True, tier2)),
                    Distribution(criteria="pour1", quota=0.08, conditions=self._cond(ingot_prob, True, tier1)),
                    Distribution(criteria="crucible", quota=0.06, conditions=self._cond(ingot_prob, crucible="force")),
                    Distribution(criteria="vent", quota=0.04, conditions=self._cond(ingot_prob, vent="force")),
                    Distribution(criteria="0", quota=0.35, win_criteria=0.0, conditions=self._cond(ingot_prob)),
                    Distribution(criteria="basegame", quota=0.409, conditions=self._cond(ingot_prob)),
                ],
            )

        def buy_mode(name, cost, counts):
            return BetMode(
                name=name,
                cost=cost,
                rtp=self.rtp,
                max_win=wc,
                auto_close_disabled=False,
                is_feature=False,
                is_buybonus=True,
                distributions=[
                    Distribution(
                        criteria="wincap",
                        quota=0.001,
                        win_criteria=wc,
                        conditions=self._cond(0.08, True, counts, WINCAP_PROFILE, pay_base=False),
                    ),
                    Distribution(criteria="pour", quota=0.999, conditions=self._cond(0.08, True, counts, pay_base=False)),
                ],
            )

        return [
            spin_mode("base", 1.0, 0.08),
            # Stoke the Furnace: 3x per spin, ingots land far more often so The Pour triggers ~5x as often.
            spin_mode("stoke", 3.0, 0.16),
            buy_mode("buy_pour", 100.0, tier1),
            buy_mode("buy_double_pour", 250.0, tier2),
            buy_mode("buy_mother_lode", 500.0, tier3),
        ]
