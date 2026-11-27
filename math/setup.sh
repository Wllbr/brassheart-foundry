#!/usr/bin/env bash
# Fetch the Stake Engine Math SDK at a pinned commit, install it, and link this game into it.
# Needs: git, Python 3.12+, Rust/Cargo (for the optimizer). All free.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
SDK="$HERE/.sdk/math-sdk"
SDK_COMMIT="141b4e89065ac4400769709a919259a923430c4d"

if [ ! -d "$SDK/.git" ]; then
  mkdir -p "$HERE/.sdk"
  git clone https://github.com/StakeEngine/math-sdk.git "$SDK"
fi
git -C "$SDK" fetch --depth 1 origin "$SDK_COMMIT" 2>/dev/null || true
git -C "$SDK" checkout -q "$SDK_COMMIT"

python3 -m venv "$SDK/env"
"$SDK/env/bin/pip" install -q -r "$SDK/requirements.txt"
"$SDK/env/bin/pip" install -q -e "$SDK"
(cd "$SDK/optimization_program" && cargo build --release)

ln -sfn "$HERE/games/brassheart_foundry" "$SDK/games/brassheart_foundry"
echo "Math SDK ready at $SDK"
