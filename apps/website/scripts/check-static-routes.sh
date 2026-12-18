#!/usr/bin/env bash
# Fails when a static route has nothing to serve it on Cloudflare, after a
# website build: `apps/website/scripts/check-static-routes.sh`. Nothing renders
# on request there (ADR 0003), so each path in the route tree without a `$`
# needs a prerendered file in the build's public output, or a `_redirects`
# line, or it answers 404.
set -u
cd "$(dirname "$0")/.." || exit 2
public=.output/public
if [ ! -f "$public/index.html" ]; then
  echo "no prerendered pages: build the website first" >&2
  exit 2
fi

# The route tree's `to:` union lists each route's path once, without the
# trailing-slash forms.
paths=$(sed -n "/^  to:$/,/^  [a-z]/s/^ *| '\([^']*\)'$/\1/p" src/routeTree.gen.ts)
if [ -z "$paths" ]; then
  echo "no paths read from src/routeTree.gen.ts: has its format changed?" >&2
  exit 2
fi

failed=0
for path in $paths; do
  case $path in *'$'*) continue ;; esac
  if [ "$path" = / ]; then
    files=("$public/index.html")
  elif [[ $path == *.md ]]; then
    files=("$public$path")
  else
    files=("$public$path/index.html" "$public$path.html")
  fi
  found=0
  for file in "${files[@]}"; do
    if [ -f "$file" ]; then found=1; fi
  done
  if [ $found = 0 ] && ! grep -qE "^$path[[:space:]]" "$public/_redirects" 2>/dev/null; then
    echo "$path has no prerendered file and no _redirects line: it needs a server" >&2
    failed=1
  fi
done
exit $failed
