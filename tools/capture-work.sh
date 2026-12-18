#!/usr/bin/env bash
# Re-capture screenshots of live projects into assets/work/<id>.webp (1600w) and <id>-800.webp.
# Needs Google Chrome and cwebp (brew install webp). Add a line below to capture a new project,
# then set shot:'<id>' on it in js/projects.js.
set -euo pipefail
cd "$(dirname "$0")/.."
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
TMP="$(mktemp -d)"
while read -r id url; do
  [ -z "$id" ] && continue
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=2 \
    --window-size=1440,900 --virtual-time-budget=12000 --user-data-dir="$TMP/p-$id" \
    --screenshot="$TMP/$id.png" "$url" >/dev/null 2>&1
  cwebp -quiet -q 78 -resize 1600 0 "$TMP/$id.png" -o "assets/work/$id.webp"
  cwebp -quiet -q 76 -resize 800 0 "$TMP/$id.png" -o "assets/work/$id-800.webp"
  echo "captured $id  ($url)"
done <<'LIST'
veyqo https://veyqo.org/
flowengine https://flowengine-blush.vercel.app/
lagos https://project-lagos.vercel.app/
tovajo https://www.tovajo.com/
prestige https://prestigepropertieshub.com/
LIST
rm -rf "$TMP"
