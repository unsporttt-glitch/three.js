#!/bin/bash
# Double-click to render the full video (1080x1920, 30 fps). Leave this window open until it says DONE.
# ffmpeg comes with this folder (bin/ffmpeg, Apple Silicon). No Homebrew needed.
cd "$(dirname "$0")" || exit 1
HERE="$(pwd)"
export PATH="$HERE/bin:/opt/homebrew/bin:/usr/local/bin:$HOME/.volta/bin:$HOME/.nvm/versions/node/$(ls "$HOME/.nvm/versions/node" 2>/dev/null | tail -1)/bin:$PATH"
fail() { echo; echo "STOPPED: $1"; echo; read -n 1 -s -r -p "Press any key to close this window."; exit 1; }

# Static ffmpeg 6.1.1 builds (same files that are bundled; used only if the bundled one is missing or will not run).
FF_URL_ARM="https://github.com/eugeneware/ffmpeg-static/releases/download/b6.1.1/ffmpeg-darwin-arm64.gz"
FF_URL_X64="https://github.com/eugeneware/ffmpeg-static/releases/download/b6.1.1/ffmpeg-darwin-x64.gz"

ff_ok() { [ -f "$1" ] && "$1" -hide_banner -encoders 2>/dev/null | grep -q libx264; }
ff_unlock() {   # let macOS run a file that came from a download
  chmod +x "$1" 2>/dev/null
  xattr -d com.apple.quarantine "$1" 2>/dev/null
  xattr -c "$1" 2>/dev/null
  ff_ok "$1" || codesign --force --sign - "$1" >/dev/null 2>&1
}
ff_download() {  # $1 url  $2 dest
  echo "Downloading ffmpeg (one time, about 20 MB)..."
  curl -fL --retry 3 --progress-bar "$1" -o "$2.gz" && gunzip -f "$2.gz" && ff_unlock "$2"
}

echo "=== Khmer 2.5D render: $(basename "$HERE") ==="
command -v node >/dev/null || fail "Node.js was not found. Install it from https://nodejs.org (LTS), then double-click again."

# --- ffmpeg: bundled copy first, then a one-time download, then any ffmpeg already on the Mac ---
mkdir -p "$HERE/bin"
xattr -dr com.apple.quarantine "$HERE" 2>/dev/null
FF="$HERE/bin/ffmpeg"
[ -f "$FF" ] && ff_unlock "$FF"
if ! ff_ok "$FF"; then
  if [ "$(uname -m)" = "arm64" ] || [ "$(sysctl -n sysctl.proc_translated 2>/dev/null)" = "1" ]; then
    ff_download "$FF_URL_ARM" "$FF"
  fi
fi
if ! ff_ok "$FF"; then
  # Intel Mac, or the Apple Silicon copy would not start: the Intel build runs everywhere (Rosetta on Apple Silicon).
  ff_download "$FF_URL_X64" "$HERE/bin/ffmpeg-x64" && ff_ok "$HERE/bin/ffmpeg-x64" && mv -f "$HERE/bin/ffmpeg-x64" "$FF"
fi
if ! ff_ok "$FF"; then
  SYS="$(PATH="${PATH#"$HERE/bin:"}" command -v ffmpeg)"
  [ -n "$SYS" ] && ff_ok "$SYS" && FF="$SYS"
fi
ff_ok "$FF" || fail "ffmpeg could not start. Check your internet and double-click again. If it still stops, send a screenshot of this window to Claude."
export FFMPEG_PATH="$FF"
echo "node $(node -v)   ffmpeg OK ($("$FF" -version | head -1 | cut -d' ' -f3))"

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
