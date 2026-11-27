"""Base board generation, base features and The Pour (hold-and-win)."""

import random
from game_calculations import GameCalculations
from game_events import (
    reveal_base_event,
    steam_vent_event,
    crucible_collect_event,
    pour_trigger_event,
    respin_event,
    ingot_lock_event,
    crucible_bonus_collect_event,
    hammer_event,
    row_unlock_event,
    furnace_full_event,
    pour_end_event,
)
from src.calculations.lines import Lines
from src.calculations.statistics import get_random_outcome
from src.events.events import win_info_event, set_win_event, set_total_event, wincap_event


class GameExecutables(GameCalculations):
    """Game-specific actions."""

    # ------------------------------------------------------------ base board
    def draw_base_board(self, force_ingots=None):
        """Reel-strip board, then ingots dropped per cell, then Crucible and Steam Vent.

        force_ingots: exact ingot count (used to start The Pour at a given tier). When None,
        boards with 6+ ingots are redrawn so non-feature criteria never trigger The Pour.
        """
        cond = self.get_current_distribution_conditions()
        cells = [(r, w) for r in range(self.config.num_reels) for w in range(self.config.num_rows[r])]
        while True:
            self.create_board_reelstrips()
            if force_ingots is not None:
                ingot_cells = random.sample(cells, force_ingots)
            else:
                ingot_cells = [c for c in cells if random.random() < cond["ingot_prob"]]
                if len(ingot_cells) >= self.config.pour_min_ingots:
                    continue
            if cond["force_crucible_collect"] and not ingot_cells:
                continue  # Crucible Collect needs at least one ingot showing
            break

        for r, w in ingot_cells:
            self.board[r][w] = self.create_symbol("I")

        # Crucible: reel 5 only, never on an ingot.
        self.crucible_pos = None
        if random.random() < cond["crucible_prob"]:
            last = self.config.num_reels - 1
            rows = [w for w in range(self.config.num_rows[last]) if self.board[last][w].name != "I"]
            if rows:
                w = random.choice(rows)
                self.board[last][w] = self.create_symbol("CR")
                self.crucible_pos = (last, w)

        # Steam Vent: 2-4 extra Cog Wilds on reels 2-5, never on an ingot or Crucible.
        self.vent_positions = []
        if random.random() < cond["vent_prob"]:
            n = get_random_outcome(cond["vent_wilds"])
            free = [
                (r, w)
                for r in range(1, self.config.num_reels)
                for w in range(self.config.num_rows[r])
                if self.board[r][w].name not in ("I", "CR", "W")
            ]
            for r, w in sorted(random.sample(free, min(n, len(free)))):
                self.board[r][w] = self.create_symbol("W")
                self.vent_positions.append((r, w))

        self.get_special_symbols_on_board()
        self.anticipation = self.ingot_anticipation()

    def ingot_anticipation(self):
        """Reels still spinning slow down when 4 or 5 ingots already show (they could make 6).

        Applied by that rule every time, win or lose (honest anticipation)."""
        anticipation = [0] * self.config.num_reels
        count, step = 0, 1
        for reel in range(self.config.num_reels):
            if reel > 0 and 4 <= count < self.config.pour_min_ingots:
                anticipation[reel] = step
                step += 1
            count += sum(1 for s in self.board[reel] if s.name == "I")
        return anticipation

    def ingot_count(self) -> int:
        return len(self.special_syms_on_board["ingot"])

    # ------------------------------------------------------------- base spin
    def run_base_spin(self, force_ingots=None):
        self.draw_base_board(force_ingots)
        if self.vent_positions:
            steam_vent_event(self)
            self.record({"feature": "steam_vent", "gametype": self.gametype})
        reveal_base_event(self)

        cond = self.get_current_distribution_conditions()
        if not cond["pay_base"]:
            # Bought feature: the trigger board only starts The Pour.
            set_total_event(self)
            self.run_pour(self.tier_for(self.ingot_count()))
            return

        self.win_data = Lines.get_lines(self.board, self.config, global_multiplier=self.global_multiplier)
        Lines.record_lines_wins(self)
        line_win = self.win_data["totalWin"]
        if line_win > 0:
            self.win_manager.update_spinwin(line_win)
            win_info_event(self)

        # Crucible Collect: a Crucible on reel 5 collects every ingot showing as an instant win.
        if self.crucible_pos is not None and self.ingot_count() > 0:
            ingots = [
                (p["reel"], p["row"], self.board[p["reel"]][p["row"]].prize)
                for p in self.special_syms_on_board["ingot"]
            ]
            amount = sum(v for _, _, v in ingots)
            self.win_manager.update_spinwin(amount)
            crucible_collect_event(self, self.crucible_pos, ingots, amount)
            self.crucible_collected = True
            self.record({"feature": "crucible_collect", "gametype": self.gametype})

        if self.win_manager.spin_win > 0:
            set_win_event(self)
        set_total_event(self)
        self.win_manager.update_gametype_wins(self.gametype)

        if self.ingot_count() >= self.config.pour_min_ingots:
            self.run_pour(self.tier_for(self.ingot_count()))

    def tier_for(self, count: int) -> int:
        if count >= 10:
            return 3
        if count >= 8:
            return 2
        return 1

    # -------------------------------------------------------------- The Pour
    def open_row_indices(self):
        return range(self.config.pour_rows - self.open_rows, self.config.pour_rows)

    def grid_total(self) -> float:
        return sum(c["value"] for col in self.grid for c in col if c is not None)

    def grid_full(self) -> bool:
        return self.open_rows == self.config.pour_rows and all(c is not None for col in self.grid for c in col)

    def open_next_row(self, cause: str, extra_respin: bool) -> None:
        if self.open_rows < self.config.pour_rows:
            self.open_rows += 1
            if extra_respin:
                self.respins += 1
            row_unlock_event(self, cause)

    def run_pour(self, tier: int):
        """Hold-and-win: 3 respins, every new ingot or special locks and resets respins to 3."""
        cfg = self.config
        profile = self.get_current_distribution_conditions()["pour_profile"]
        self.record({"pour_tier": tier, "gametype": self.gametype})

        self.gametype = cfg.freegame_type
        self.triggered_freegame = True
        self.win_manager.reset_spin_win()

        offset = cfg.pour_rows - cfg.num_rows[0]  # base rows sit at the bottom of the furnace
        self.grid = [[None] * cfg.pour_rows for _ in range(cfg.num_reels)]
        for p in self.special_syms_on_board["ingot"]:
            value = self.board[p["reel"]][p["row"]].prize
            self.grid[p["reel"]][p["row"] + offset] = {"type": "I", "value": value}

        self.open_rows, self.heat, start_crucible = cfg.tier_start[tier]
        self.respins = cfg.pour_respins
        self.gauge = 0
        self.furnace_full = False
        pour_trigger_event(self, tier)

        if start_crucible:
            # Mother Lode starts with a Crucible locked as close to the centre as possible.
            empties = [(r, w) for r in range(cfg.num_reels) for w in self.open_row_indices() if self.grid[r][w] is None]
            r, w = min(empties, key=lambda p: (abs(p[0] - 2) + abs(p[1] - 2), p[1], p[0]))
            amount = self.grid_total()
            self.grid[r][w] = {"type": "CR", "value": amount}
            crucible_bonus_collect_event(self, r, w, amount)

        land_prob = profile["land_prob"]
        if isinstance(land_prob, dict):
            land_prob = land_prob[tier]

        while self.respins > 0:
            self.respins -= 1
            respin_event(self)

            new_cells = []
            for r in range(cfg.num_reels):
                for w in self.open_row_indices():
                    if self.grid[r][w] is None and random.random() < land_prob:
                        kind = get_random_outcome(profile["symbol_weights"])
                        if kind == "BL" and self.open_rows == cfg.pour_rows:
                            kind = "I"  # nothing left to open
                        value = get_random_outcome(profile["ingot_values"]) if kind == "I" else 0
                        cell = {"type": kind, "value": value}
                        self.grid[r][w] = cell
                        new_cells.append((r, w, cell))

            if not new_cells:
                continue

            self.respins = cfg.pour_respins
            ingot_lock_event(self, new_cells)
            # Order of resolution: Crucibles collect, Hammers heat, Bellows open, then the gauge.
            for r, w, cell in new_cells:
                if cell["type"] == "CR":
                    cell["value"] = self.grid_total()
                    crucible_bonus_collect_event(self, r, w, cell["value"])
            for r, w, cell in new_cells:
                if cell["type"] == "HM":
                    self.heat += 1
                    hammer_event(self, r, w)
            for r, w, cell in new_cells:
                if cell["type"] == "BL":
                    self.open_next_row("bellows", extra_respin=False)
            before = self.gauge
            self.gauge += len(new_cells)
            for t in cfg.gauge_thresholds:
                if before < t <= self.gauge:
                    self.open_next_row("gauge", extra_respin=True)

            if self.grid_full():
                self.furnace_full = True
                break
            if self.grid_total() * self.heat >= cfg.wincap:
                break

        ingot_total = self.grid_total()
        total = ingot_total * self.heat
        if self.furnace_full:
            total += cfg.full_furnace_prize
            furnace_full_event(self)
            self.record({"feature": "furnace_full", "gametype": self.gametype})
        pour_end_event(self, ingot_total, total)

        self.win_manager.update_spinwin(total)
        self.win_manager.update_gametype_wins(self.gametype)
        if self.win_manager.running_bet_win >= cfg.wincap and not self.wincap_triggered:
            self.wincap_triggered = True
            wincap_event(self)
        set_win_event(self, winlevel_key="endFeature")
        set_total_event(self)
