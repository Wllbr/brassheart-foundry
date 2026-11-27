#!/usr/bin/env bash
# Fetch the Stake Engine web SDK at a pinned commit and plug the Brassheart Foundry app into it.
# Needs: git, Node 22.16+, pnpm 10. All free.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
SDK="$HERE/.sdk/web-sdk"
SDK_COMMIT="1843d60cedb94b390e641b563f32ad64353bec5e"

if [ ! -d "$SDK/.git" ]; then
  mkdir -p "$HERE/.sdk"
  git clone https://github.com/StakeEngine/web-sdk.git "$SDK"
fi
git -C "$SDK" fetch --depth 1 origin "$SDK_COMMIT" 2>/dev/null || true
git -C "$SDK" checkout -q "$SDK_COMMIT"
# The SDK's rules/pay-table modals print a "ADD YOUR ..." placeholder line; our content replaces it.
sed -i '/<span>ADD YOUR \(GAME RULES\|PAY TABLE\)<\/span>/d' \
  "$SDK/packages/components-ui-html/src/components/ModalGameRules.svelte" \
  "$SDK/packages/components-ui-html/src/components/ModalPayTable.svelte"

# Our app lives in this repo; copy it into the SDK workspace (turbo/vite don't follow symlinked apps).
# Re-run this script (or ./frontend/build.sh) after editing frontend/apps/brassheart.
APP="$SDK/apps/brassheart"
[ -L "$APP" ] && rm "$APP"
mkdir -p "$APP"
cp -r "$HERE/apps/brassheart/." "$APP/"
rm -rf "$APP/src" && cp -r "$HERE/apps/brassheart/src" "$APP/src"   # drop files deleted from the repo

# Static files: all art and sound are our own (frontend/apps/brassheart/static, made by art/tools/*).
# The only file taken from the SDK is Stake Engine's own loading animation, which the platform shows first.
rm -rf "$APP/static" && cp -r "$HERE/apps/brassheart/static" "$APP/static"
cp "$SDK/apps/lines/static/stake-engine-loader.gif" "$APP/static/"
# Demo book pools for the no-RGS browser preview (see src/game/demoRgs.ts).
mkdir -p "$APP/static/demo" && cp "$HERE/demo/"*.json "$APP/static/demo/"

(cd "$SDK" && pnpm install --no-frozen-lockfile)
echo
echo "Ready. ./frontend/build.sh builds the game; for Storybook:"
echo "  cd $APP && pnpm exec storybook dev -p 6101 public"
