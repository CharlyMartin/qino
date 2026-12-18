#!/usr/bin/env bash
# Checks that one page of each kind still works once its scripts run, against
# the Worker (`dev-server.sh preview`) or a Workers preview:
# `apps/website/scripts/check-pages-hydrate.sh <url>`. A page fails when it
# shows the error screen, logs to the console, or lacks its text: a not-found
# page's message, `?repo=`'s value, or, on a page that exists, anything but the
# not-found text. Prints one line per page, and exits 1 when one fails, or 2
# when `dump-dom.sh` can't run.
set -u
if [ $# -ne 1 ]; then
  echo "usage: check-pages-hydrate.sh <url>" >&2
  exit 2
fi
base=${1%/}
dump_dom="$(dirname "$0")/dump-dom.sh"

# A path, then the text it must show once its scripts run. No text: a page that
# exists, which must not show the not-found text.
pages=(
  "/|"
  "/docs|"
  "/docs/guide/cli|"
  "/blog|"
  "/blog/hello-qino|"
  "/contentlayer-exit?repo=acme-co/marketing-site|acme-co/marketing-site"
  "/docs/some/missing|This documentation page does not exist."
  "/blog/some-missing|This blog post does not exist."
  "/some/missing|This page does not exist."
)

console=$(mktemp)
trap 'rm -f "$console"' EXIT
failed=0
for page in "${pages[@]}"; do
  path=${page%%|*}
  text=${page#*|}
  dom=$("$dump_dom" "$base$path" 2>"$console")
  if [ $? -eq 2 ]; then
    cat "$console" >&2
    exit 2
  fi
  # Vercel's analytics scripts don't load off Vercel, until #466 removes them.
  messages=$(grep -v '^"\[Vercel ' "$console")
  problem=
  if [[ $dom == *"Unable to load this page"* ]]; then
    problem="shows the error screen"
  elif [ -n "$messages" ]; then
    problem="logs to the console: ${messages:0:300}"
  elif [ -n "$text" ] && [[ $dom != *"$text"* ]]; then
    problem="lacks \"$text\""
  elif [ -z "$text" ] && [[ $dom == *"does not exist."* ]]; then
    problem="shows the not-found text"
  fi
  if [ -n "$problem" ]; then
    echo "FAIL $path $problem"
    failed=1
  else
    echo "ok   $path"
  fi
done
exit $failed
