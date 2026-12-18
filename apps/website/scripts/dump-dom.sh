#!/usr/bin/env bash
# Prints a page's DOM after its scripts run, to check what hydration or a
# query string changed: `apps/website/scripts/dump-dom.sh <url>`. The page's
# console messages, hydration errors included, go to stderr. It runs
# Playwright's cached headless Chromium, and exits 2 when that isn't installed
# or nothing answers at the URL.
set -u
if [ $# -ne 1 ]; then
  echo "usage: dump-dom.sh <url>" >&2
  exit 2
fi
browser=$(find ~/.cache/ms-playwright -name chrome-headless-shell -type f 2>/dev/null | sort | tail -1)
if [ -z "$browser" ]; then
  echo "no headless Chromium: run \`npx playwright install chromium-headless-shell\`" >&2
  exit 2
fi

if [ "$(curl -s -o /dev/null -w '%{http_code}' "$1")" = 000 ]; then
  echo "nothing answers at $1" >&2
  exit 2
fi

log=$(mktemp)
trap 'rm -f "$log"' EXIT
"$browser" --headless --no-sandbox --disable-gpu --enable-logging=stderr --v=0 \
  --virtual-time-budget=8000 --dump-dom "$1" 2>"$log"
status=$?
# Chromium's own log lines are noise; the page's messages carry `CONSOLE`.
sed -n 's/^\[[^]]*:CONSOLE[^]]*\] //p' "$log" >&2
exit $status
