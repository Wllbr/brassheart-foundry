#!/usr/bin/env bash
# Simulate (1M rounds per mode by default), optimize, analyse and verify every mode.
# Env overrides: BF_SIMS=200000 BF_MODES=base,buy_pour BF_THREADS=8 ./math/run.sh
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
SDK="$HERE/.sdk/math-sdk"
cd "$SDK"
env/bin/python games/brassheart_foundry/run.py
env/bin/python games/brassheart_foundry/tools/report.py
