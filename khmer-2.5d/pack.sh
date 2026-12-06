#!/bin/bash
# bash pack.sh <episode_dir> <dest_dir>  ->  <dest_dir>/<name>.zip  (a folder the user moves to their Mac and double-clicks)
set -e
EP="$(cd "$1" && pwd)"; DEST="$2"; ROOT="$(cd "$(dirname "$0")" && pwd)"
NAME="$(python3 -c "import json,sys;print(json.load(open(sys.argv[1]))['name'])" "$EP/timing.json")"
TMP="$(mktemp -d)"; P="$TMP/$NAME"; mkdir -p "$P/engine" "$P/episode"
cp -R "$ROOT/web" "$ROOT/shots" "$ROOT/render.js" "$P/engine/"
cat > "$P/engine/package.json" <<JSON
{ "name": "khmer-2.5d-render", "private": true, "type": "commonjs", "dependencies": { "playwright": "1.63.0" } }
JSON
cp "$EP/timing.json" "$EP/mix.wav" "$P/episode/"
cp "$ROOT/mac/Render.command" "$ROOT/mac/README.txt" "$P/"; chmod +x "$P/Render.command"
# Bundle a static Apple Silicon ffmpeg (no Homebrew on the Mac). Cached; checked by sha256.
FF_CACHE="${FF_CACHE:-$HOME/.cache/khmer-2.5d/ffmpeg-darwin-arm64}"; FF_SHA=a90e3db6a3fd35f6074b013f948b1aa45b31c6375489d39e572bea3f18336584
if ! echo "$FF_SHA  $FF_CACHE" | sha256sum -c --status 2>/dev/null; then
  mkdir -p "$(dirname "$FF_CACHE")"
  curl -fsSL https://github.com/eugeneware/ffmpeg-static/releases/download/b6.1.1/ffmpeg-darwin-arm64.gz | gunzip > "$FF_CACHE"
  echo "$FF_SHA  $FF_CACHE" | sha256sum -c --status || { echo "ffmpeg download failed checksum" >&2; exit 1; }
fi
mkdir -p "$P/bin"; cp "$FF_CACHE" "$P/bin/ffmpeg"; chmod +x "$P/bin/ffmpeg"
mkdir -p "$DEST"; rm -f "$DEST/$NAME.zip"
(cd "$TMP" && zip -qr -X "$DEST/$NAME.zip" "$NAME")
rm -rf "$TMP"; echo "$DEST/$NAME.zip"
