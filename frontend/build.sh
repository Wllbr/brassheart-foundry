#!/usr/bin/env bash
# Sync the app into the SDK workspace and make the static production build (frontend/dist).
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
"$HERE/setup.sh"
cd "$HERE/.sdk/web-sdk"
pnpm turbo run build --filter=brassheart
rm -rf "$HERE/dist" && cp -r apps/brassheart/build "$HERE/dist"
echo "Built: $HERE/dist"
