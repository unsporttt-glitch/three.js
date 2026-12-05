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
mkdir -p "$DEST"; rm -f "$DEST/$NAME.zip"
(cd "$TMP" && zip -qr -X "$DEST/$NAME.zip" "$NAME")
rm -rf "$TMP"; echo "$DEST/$NAME.zip"
