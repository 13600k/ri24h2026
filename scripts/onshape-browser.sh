#!/bin/sh
# Start (or reuse) the dedicated, visible Chrome window used for Onshape automation.
# Own profile (never the user's default), remote debugging on 127.0.0.1:9222.
set -eu
URL="${1:-https://cad.onshape.com}"
CDP="http://127.0.0.1:9222"
PROFILE="$HOME/.ri24h-onshape-chrome"
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
if curl -fsS -m 2 "$CDP/json/version" >/dev/null 2>&1; then
  echo "already running"
  exit 0
fi
[ -x "$CHROME" ] || { echo "onshape-browser.sh: Google Chrome not found at $CHROME" >&2; exit 1; }
mkdir -p "$PROFILE"
# The window can stay minimized or behind other apps while scripts drive it (CDP input needs no OS focus).
# These keep Chrome from throttling it when hidden; they are the flags Playwright passes when it launches Chromium.
nohup "$CHROME" --remote-debugging-port=9222 --user-data-dir="$PROFILE" \
  --no-first-run --no-default-browser-check \
  --disable-background-timer-throttling --disable-renderer-backgrounding --disable-backgrounding-occluded-windows \
  "$URL" >/dev/null 2>&1 &
i=0
while [ $i -lt 30 ]; do
  if curl -fsS -m 1 "$CDP/json/version" >/dev/null 2>&1; then echo "started"; exit 0; fi
  sleep 0.5
  i=$((i + 1))
done
echo "onshape-browser.sh: Chrome did not open $CDP within 15 s" >&2
exit 1
