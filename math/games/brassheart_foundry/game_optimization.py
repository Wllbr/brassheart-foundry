"""Optimizer targets for every Brassheart Foundry bet mode.

Each criteria (fence) gets a hit rate (1 in hr rounds) and an RTP share; the Rust optimizer
reweights the simulated books so every mode lands on 96.5%. Condition RTP is per unit of mode
cost: share = P(fence) * average win / cost. Feature average wins are the natural averages from
tools/calibrate.py, so the optimizer only has to nudge them.
"""

from optimization_program.optimization_config import (
    ConstructScaling,
    ConstructParameters,
    ConstructConditions,
    ConstructFenceBias,
    verify_optimization_input,
)

# Natural average wins (x bet) from tools/calibrate.py, per spin mode.
TIER_AVG = {1: 97.0, 2: 241.0, 3: 490.0}
FEATURE_AVG = {
    "base": {"crucible": 5.2, "vent": 0.86, "basegame": 0.26},
    "stoke": {"crucible": 7.76, "vent": 0.80, "basegame": 0.23},
}
WINCAP_RTP = 0.001

# 1 in N spins for each feature. Crucible Collect ~1 in 25, Steam Vent ~1 in 40 (design targets).
SPIN_MODE_HR = {
    "base": {"pour1": 240, "pour2": 1250, "pour3": 7000, "crucible": 25, "vent": 40},
    # Stoke the Furnace (3x): The Pour about 3.75x as often as base, all at the same 96.5%.
    "stoke": {"pour1": 64, "pour2": 335, "pour3": 1864, "crucible": 25, "vent": 40},
}
BASEGAME_HR = 3.73  # other paying spins; total hit rate about 1 in 3


def spin_mode_conditions(name, cost, wincap, rtp):
    hrs, avg = SPIN_MODE_HR[name], FEATURE_AVG[name]
    share = {f"pour{t}": round(TIER_AVG[t] / (hrs[f"pour{t}"] * cost), 5) for t in (1, 2, 3)}
    for f in ("crucible", "vent"):
        share[f] = round(avg[f] / (hrs[f] * cost), 5)
    base_share = round(rtp - WINCAP_RTP - sum(share.values()), 5)
    assert base_share > 0, f"{name}: feature targets exceed the mode RTP"
    return {
        "wincap": ConstructConditions(rtp=WINCAP_RTP, av_win=wincap, search_conditions=wincap).return_dict(),
        "0": ConstructConditions(rtp=0, av_win=0, search_conditions=0).return_dict(),
        "pour3": ConstructConditions(rtp=share["pour3"], hr=hrs["pour3"], search_conditions={"pour_tier": 3}).return_dict(),
        "pour2": ConstructConditions(rtp=share["pour2"], hr=hrs["pour2"], search_conditions={"pour_tier": 2}).return_dict(),
        "pour1": ConstructConditions(rtp=share["pour1"], hr=hrs["pour1"], search_conditions={"pour_tier": 1}).return_dict(),
        "crucible": ConstructConditions(
            rtp=share["crucible"], hr=hrs["crucible"], search_conditions={"feature": "crucible_collect"}
        ).return_dict(),
        "vent": ConstructConditions(rtp=share["vent"], hr=hrs["vent"], search_conditions={"feature": "steam_vent"}).return_dict(),
        "basegame": ConstructConditions(rtp=base_share, hr=BASEGAME_HR).return_dict(),
    }


def spin_mode_params(test_spins):
    return {
        "scaling": ConstructScaling(
            [
                {"criteria": "basegame", "scale_factor": 1.2, "win_range": (1, 2), "probability": 1.0},
                {"criteria": "basegame", "scale_factor": 1.3, "win_range": (5, 20), "probability": 1.0},
                {"criteria": "pour1", "scale_factor": 1.2, "win_range": (40, 150), "probability": 1.0},
            ]
        ).return_dict(),
        "parameters": ConstructParameters(
            num_show=5000,
            num_per_fence=10000,
            min_m2m=4,
            max_m2m=8,
            pmb_rtp=1.0,
            sim_trials=5000,
            test_spins=test_spins,
            test_weights=[0.3, 0.4, 0.3],
            score_type="rtp",
        ).return_dict(),
        "distribution_bias": ConstructFenceBias(
            applied_criteria=["basegame"], bias_ranges=[(1.0, 3.0)], bias_weights=[0.4]
        ).return_dict(),
    }


def buy_mode(wincap, rtp):
    return {
        "conditions": {
            "wincap": ConstructConditions(rtp=WINCAP_RTP, av_win=wincap, search_conditions=wincap).return_dict(),
            "pour": ConstructConditions(rtp=round(rtp - WINCAP_RTP, 5), hr="x").return_dict(),
        },
        "scaling": ConstructScaling([]).return_dict(),
        "parameters": ConstructParameters(
            num_show=5000,
            num_per_fence=10000,
            min_m2m=1,
            max_m2m=4,
            pmb_rtp=1.0,
            sim_trials=5000,
            test_spins=[10, 20, 50],
            test_weights=[0.6, 0.2, 0.2],
            score_type="rtp",
        ).return_dict(),
    }


class OptimizationSetup:
    """Attach opt_params to the game config."""

    def __init__(self, game_config):
        self.game_config = game_config
        params = {}
        for bm in game_config.bet_modes:
            name, cost, wincap, rtp = bm.get_name(), bm.get_cost(), bm.get_wincap(), bm.get_rtp()
            if name in SPIN_MODE_HR:
                params[name] = {
                    "conditions": spin_mode_conditions(name, cost, wincap, rtp),
                    **spin_mode_params([50, 100, 200] if cost == 1 else [20, 40, 80]),
                }
            else:
                params[name] = buy_mode(wincap, rtp)
        self.game_config.opt_params = params
        verify_optimization_input(self.game_config, self.game_config.opt_params)
