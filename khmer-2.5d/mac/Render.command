#!/bin/bash
# Double-click to render the full video (1080x1920, 30 fps). Leave this window open until it says DONE.
cd "$(dirname "$0")" || exit 1
HERE="$(pwd)"
export PATH="/opt/homebrew/bin:/usr/local/bin:$HOME/.volta/bin:$HOME/.nvm/versions/node/$(ls "$HOME/.nvm/versions/node" 2>/dev/null | tail -1)/bin:$PATH"
fail() { echo; echo "STOPPED: $1"; echo; read -n 1 -s -r -p "Press any key to close this window."; exit 1; }

echo "=== Khmer 2.5D render: $(basename "$HERE") ==="
command -v node   >/dev/null || fail "Node.js was not found. Install it from https://nodejs.org (LTS), then double-click again."
command -v ffmpeg >/dev/null || fail "ffmpeg was not found. Install it with:  brew install ffmpeg   then double-click again."
echo "node $(node -v)   ffmpeg OK"

cd "$HERE/engine" || fail "The engine folder is missing. Move the whole folder, not just this file."
if [ ! -d node_modules/playwright ]; then
  echo; echo "First run: installing the renderer (one time, needs internet)..."
  npm install --no-audit --no-fund --no-update-notifier --loglevel=error || fail "Could not install the renderer. Check your internet and try again."
fi
if [ ! -d "/Applications/Google Chrome.app" ] && ! ls "$HOME/Library/Caches/ms-playwright" 2>/dev/null | grep -q '^chromium'; then
  echo; echo "First run: downloading the browser the renderer draws with (about 150 MB, one time)..."
  npx playwright install chromium || fail "Could not download the browser. Check your internet and try again."
fi

echo; echo "Rendering. Your Mac will stay awake until it finishes."
caffeinate -i node render.js --episode "$HERE/episode" || fail "The render hit an error (see the lines above). Send a screenshot of this window to Claude."

OUT="$(ls -t "$HERE"/episode/*.mp4 | grep -v -- '-preview.mp4' | head -1)"
mv -f "$OUT" "$HERE/" && OUT="$HERE/$(basename "$OUT")"
rm -rf "$HERE/episode/.work"
echo; echo "DONE: $OUT"
open -R "$OUT" 2>/dev/null
read -n 1 -s -r -p "Press any key to close this window."
