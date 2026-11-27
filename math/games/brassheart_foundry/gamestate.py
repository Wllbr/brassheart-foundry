"""Brassheart Foundry game round."""

from game_override import GameStateOverride
from src.calculations.statistics import get_random_outcome


class GameState(GameStateOverride):
    """One simulated round for any bet mode."""

    def run_spin(self, sim, simulation_seed=None):
        self.reset_seed(sim)
        self.repeat = True
        while self.repeat:
            self.reset_book()
            cond = self.get_current_distribution_conditions()
            force = get_random_outcome(cond["ingot_count_weights"]) if cond["force_pour"] else None
            self.run_base_spin(force)
            self.evaluate_finalwin()
            self.check_repeat()
        self.imprint_wins()

    def run_freespin(self):
        """Not used: The Pour runs from run_base_spin."""
        raise NotImplementedError
