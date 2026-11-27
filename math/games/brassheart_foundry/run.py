"""Simulate, optimize, analyse and verify every Brassheart Foundry bet mode.

Run from the math-sdk root:  env/bin/python games/brassheart_foundry/run.py
"""

import os
from gamestate import GameState
from game_config import GameConfig
from game_optimization import OptimizationSetup
from optimization_program.run_script import OptimizationExecution
from utils.game_analytics.run_analysis import create_stat_sheet
from utils.rgs_verification import execute_all_tests
from src.state.run_sims import create_books
from src.write_data.write_configs import generate_configs

if __name__ == "__main__":
    num_threads = int(os.environ.get("BF_THREADS", 4))
    rust_threads = int(os.environ.get("BF_RUST_THREADS", 8))
    batching_size = int(os.environ.get("BF_BATCH", 5000))
    compression = True
    profiling = False

    sims = int(float(os.environ.get("BF_SIMS", 1e6)))
    modes = os.environ.get("BF_MODES", "base,stoke,buy_pour,buy_double_pour,buy_mother_lode").split(",")
    num_sim_args = {m: sims for m in modes}

    run_conditions = {
        "run_sims": os.environ.get("BF_RUN_SIMS", "1") == "1",
        "run_optimization": os.environ.get("BF_RUN_OPT", "1") == "1",
        "run_analysis": os.environ.get("BF_RUN_ANALYSIS", "1") == "1",
        "run_format_checks": os.environ.get("BF_RUN_CHECKS", "1") == "1",
    }
    target_modes = list(num_sim_args.keys())

    config = GameConfig()
    gamestate = GameState(config)
    if run_conditions["run_optimization"] or run_conditions["run_analysis"]:
        optimization_setup_class = OptimizationSetup(config)

    if run_conditions["run_sims"]:
        create_books(gamestate, config, num_sim_args, batching_size, num_threads, compression, profiling)

    generate_configs(gamestate)

    if run_conditions["run_optimization"]:
        OptimizationExecution().run_all_modes(config, target_modes, rust_threads)
        generate_configs(gamestate)

    if run_conditions["run_analysis"]:
        create_stat_sheet(gamestate, custom_keys=[{"pour_tier": "1"}, {"pour_tier": "2"}, {"pour_tier": "3"}])

    if run_conditions["run_format_checks"]:
        execute_all_tests(config)
