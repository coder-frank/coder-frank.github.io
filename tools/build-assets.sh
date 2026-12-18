#!/usr/bin/env bash
# Regenerate generated assets with headless Chrome (needs network for web fonts):
#   assets/share/og.png              social share image, 1200x630
#   assets/icons/apple-touch-icon.png  180x180
#   assets/icons/icon-512.png          512x512
#   assets/Ebuka_Mbanusi_Resume.pdf    via resume/build.sh
set -euo pipefail
cd "$(dirname "$0")/.."
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
shot() { # url out width height
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --virtual-time-budget=8000 --window-size="$3,$4" --screenshot="$2" "$1" 2>/dev/null
}
shot "file://$PWD/tools/og-image.html" assets/share/og.png 1200 630
ICON="file://$PWD/assets/icons/favicon.svg"
for s in 180 512; do
  tmp="$(mktemp -t icon).html"
  printf '<style>html,body{margin:0;background:#0a0b0d}img{display:block;width:%spx;height:%spx}</style><img src="%s">' "$s" "$s" "$ICON" > "$tmp"
  out=assets/icons/icon-$s.png; [ "$s" = 180 ] && out=assets/icons/apple-touch-icon.png
  shot "file://$tmp" "$out" "$s" "$s"; rm -f "$tmp"
done
./resume/build.sh
echo "Assets rebuilt."
