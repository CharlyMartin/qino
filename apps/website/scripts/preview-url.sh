#!/usr/bin/env bash
# Prints the Cloudflare preview URL of a pushed commit once its Workers Builds
# build succeeds: `apps/website/scripts/preview-url.sh [ref]`, HEAD by default.
# It reads the build's GitHub check run, so it works before a PR exists. Exits
# 1 when the build fails, deploys production (main) rather than a preview, or
# doesn't finish in time. A push that changes none of the build watch paths
# gets no build, so it times out.
set -u
sha=$(git rev-parse "${1:-HEAD}") || exit 2
repo=$(gh repo view --json nameWithOwner -q .nameWithOwner) || exit 2
# The Worker in `wrangler.jsonc`, and the account's workers.dev subdomain.
worker=qino-website
subdomain=charly-0a2
tries=45
interval=20

run=
for try in $(seq 1 $tries); do
  run=$(gh api "repos/$repo/commits/$sha/check-runs" \
    -q ".check_runs[] | select(.name == \"Workers Builds: $worker\") | [.status, .conclusion // \"\", .output.summary // \"\"] | @tsv" |
    head -1)
  case $run in
    completed$'\t'success$'\t'*) break ;;
    completed$'\t'*)
      echo "Workers Builds' build of $sha failed: gh api repos/$repo/commits/$sha/check-runs" >&2
      exit 1
      ;;
  esac
  if [ "$try" = 1 ]; then echo "waiting for Workers Builds' build of $sha…" >&2; fi
  sleep $interval
done
if [[ $run != completed$'\t'success$'\t'* ]]; then
  echo "Workers Builds' build of $sha didn't finish in $((tries * interval / 60)) minutes" >&2
  exit 1
fi

# The summary links the build under `/previews/<preview name>/builds/` for a
# branch, and under `/production/builds/` for main.
summary=${run#*$'\t'*$'\t'}
if [[ ! $summary =~ /previews/([a-z0-9-]+)/builds/ ]]; then
  echo "$sha has no preview, only a production deploy: https://$worker.$subdomain.workers.dev" >&2
  exit 1
fi
echo "https://${BASH_REMATCH[1]}-$worker.$subdomain.workers.dev"
