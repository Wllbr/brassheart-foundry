"""Overrides of shared SDK state functions."""

from game_executables import GameExecutables
from src.calculations.statistics import get_random_outcome


class GameStateOverride(GameExecutables):
    """Symbol functions and per-criteria acceptance rules."""

    def reset_book(self):
        super().reset_book()
        self.grid = None
        self.vent_positions = []
        self.crucible_pos = None
        self.crucible_collected = False
        self.open_rows = 0
        self.heat = 1
        self.respins = 0
        self.gauge = 0
        self.furnace_full = False

    def assign_special_sym_function(self):
        self.special_symbol_functions = {"I": [self.assign_ingot_value]}

    def assign_ingot_value(self, symbol):
        symbol.assign_attribute({"prize": get_random_outcome(self.get_current_distribution_conditions()["ingot_values"])})

    def check_repeat(self) -> None:
        """Reject a simulated round that does not match its criteria."""
        if self.repeat is False:
            crit = self.criteria
            win_criteria = self.get_current_betmode_distributions().get_win_criteria()
            if win_criteria is not None and self.final_win != win_criteria:
                self.repeat = True
            elif self.get_current_distribution_conditions()["force_freegame"] and not self.triggered_freegame:
                self.repeat = True
            elif crit in ("basegame", "crucible", "vent") and (self.final_win == 0 or self.triggered_freegame):
                self.repeat = True
            elif crit == "basegame" and (self.crucible_collected or self.vent_positions):
                self.repeat = True  # these spins belong to the "crucible" and "vent" criteria
            elif crit == "crucible" and (not self.crucible_collected or self.vent_positions):
                self.repeat = True
            elif crit == "vent" and self.crucible_collected:
                self.repeat = True
            elif crit == "0" and (self.crucible_collected or self.vent_positions):
                self.repeat = True
            elif crit.startswith("pour") and (self.final_win >= self.config.wincap or self.final_win == 0):
                self.repeat = True
        self.repeat_count += 1
        self.check_current_repeat_count()
