#!/usr/bin/env bash
# Prints a page's DOM after its scripts run, to check what hydration or a
# query string changed: `apps/website/scripts/dump-dom.sh <url>`. The page's
# console messages, hydration errors included, go to stderr. It runs
# Playwright's cached headless Chromium, and exits with Chromium's status, or 2
# on a usage error, when that browser isn't installed, or when nothing answers
# at the URL.
set -u
if [ $# -ne 1 ]; then
  echo "usage: dump-dom.sh <url>" >&2
  exit 2
fi
url=$1
# The newest cached build, wherever Playwright keeps its browsers.
browser=$(
  find "${PLAYWRIGHT_BROWSERS_PATH:-$HOME/.cache/ms-playwright}" \
    "$HOME/Library/Caches/ms-playwright" \
    -name chrome-headless-shell -type f 2>/dev/null | sort -V | tail -1
)
if [ -z "$browser" ]; then
  echo "no headless Chromium: run \`npx playwright install chromium-headless-shell\`" >&2
  exit 2
fi

# curl's exits for an unknown host, a refused connection and a timeout.
curl -s -o /dev/null --max-time 10 "$url"
case $? in
  6 | 7 | 28)
    echo "nothing answers at $url" >&2
    exit 2
    ;;
esac

log=$(mktemp)
trap 'rm -f "$log"' EXIT
"$browser" --headless --no-sandbox --disable-gpu --enable-logging=stderr --v=0 \
  --virtual-time-budget=8000 --dump-dom "$url" 2>"$log"
status=$?
# Chromium's own log lines are noise. A page message starts on a `CONSOLE` line
# and runs, over as many lines as it has, to its `", source: <url> (<line>)`.
awk '
  sub(/^\[[^]]*:CONSOLE[^]]*\] /, "") { message = 1 }
  message { print }
  message && /", source: / { message = 0 }
' "$log" >&2
exit $status
