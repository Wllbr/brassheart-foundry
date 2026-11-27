#!/usr/bin/env bash
# Sync the app into the SDK workspace and make the static production build (frontend/dist).
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
"$HERE/setup.sh"
cd "$HERE/.sdk/web-sdk"
rm -rf apps/brassheart/build
# vite can keep running after it has written the site, so watch the log and stop it once it's done.
LOG="$HERE/.sdk/build.log"
setsid pnpm turbo run build --filter=brassheart > "$LOG" 2>&1 &
PID=$!
for _ in $(seq 1 360); do
  grep -q "Wrote site" "$LOG" && sleep 5 && break
  kill -0 "$PID" 2>/dev/null || break
  sleep 5
done
kill -- -"$PID" 2>/dev/null || true
[ -f apps/brassheart/build/index.html ] || { echo "Build failed"; exit 1; }
rm -rf "$HERE/dist" && cp -r apps/brassheart/build "$HERE/dist"
touch "$HERE/dist/.nojekyll"
echo "Built: $HERE/dist"
