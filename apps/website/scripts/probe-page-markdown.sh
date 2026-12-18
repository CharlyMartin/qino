#!/usr/bin/env bash
# Checks how the site answers Markdown and HTML requests, against a deploy:
# `apps/website/scripts/probe-page-markdown.sh <url>`, such as the preview URL
# `preview-url.sh` prints.
# `pnpm --filter website preview` serves the build through the Worker, as a
# deploy does. With `--dev`, against a dev server, it skips what only a deploy
# adds: `Link` and `Vary: Accept` on pages, the homepage's Markdown, and the
# trailing-slash redirects. It follows other redirects, and exits 1 when an
# answer differs from the one expected, or 2 on a usage error or when nothing
# answers at the URL.
set -u
dev=0
if [ "${1:-}" = --dev ]; then
  dev=1
  shift
fi
if [ $# -ne 1 ]; then
  echo "usage: probe-page-markdown.sh [--dev] <base-url>" >&2
  exit 2
fi
base=$1
if [ "$(curl -s -o /dev/null -w '%{http_code}' "$base/")" = 000 ]; then
  echo "nothing answers at $base" >&2
  exit 2
fi
failed=0
# The `Link` the next probes expect, when set.
want_link=

# probe <status> <markdown|html> <method> <path> [accept]
probe() {
  local status=$1 kind=$2 method=$3 path=$4 accept=${5:-}
  local args=(-sL -o /dev/null -w '%{http_code}|%header{content-type}|%header{vary}|%header{link}')
  if [ "$method" = HEAD ]; then args+=(-I); fi
  if [ -n "$accept" ]; then args+=(-H "Accept: $accept"); fi
  local got code type vary got_link
  got=$(curl "${args[@]}" "$base$path")
  code=${got%%|*}
  got=${got#*|}
  type=${got%%|*}
  got=${got#*|}
  vary=${got%%|*}
  got_link=${got#*|}

  local ok=1
  [ "$code" = "$status" ] || ok=0
  # A negotiated answer's Vary lists Accept itself, not only Accept-Encoding.
  # A Markdown URL never varies, so it needs none.
  local varies=1
  [[ ",${vary// /}," == *,[Aa]ccept,* ]] || varies=0
  case $kind in
    markdown)
      [[ $type == text/markdown* ]] || ok=0
      if [[ $path != *.md && $path != *.md/ ]]; then
        [ $varies = 1 ] || ok=0
      fi
      ;;
    html) [[ $type == text/html* ]] || ok=0 ;;
    *) echo "unknown kind: $kind" >&2; exit 2 ;;
  esac
  if [ -n "$want_link" ]; then
    [ "$got_link" = "$want_link" ] || ok=0
    [ $varies = 1 ] || ok=0
  fi

  local line="$method $path [${accept:-no Accept}] -> $code $type"
  if [ $ok = 1 ]; then
    echo "ok   $line"
  else
    echo "FAIL $line, Vary: $vary, Link: $got_link; expected $status $kind${want_link:+, Link: $want_link}"
    failed=1
  fi
}

# expect_link <link>: the `Link` the next probes expect, on a deploy.
expect_link() {
  if [ $dev = 0 ]; then want_link=$1; fi
}

# The site's URL, `siteUrl`, which canonical URLs use on every deploy.
site=https://www.qino.works

# expect_body <path> <starts|contains> <text> [status]: an answer with the
# status, 200 by default, whose body opens with, or holds, the text.
expect_body() {
  local path=$1 how=$2 text=$3 status=${4:-200}
  local got code body
  got=$(curl -sL -w '\n%{http_code}' "$base$path")
  code=${got##*$'\n'}
  body=${got%$'\n'*}
  local ok=0
  case $how in
    starts) [[ $body == "$text"* ]] && ok=1 ;;
    contains) [[ $body == *"$text"* ]] && ok=1 ;;
    *) echo "unknown match: $how" >&2; exit 2 ;;
  esac
  [ "$code" = "$status" ] || ok=0
  local line="GET $path $how ${text%%$'\n'*}"
  if [ $ok = 1 ]; then
    echo "ok   $line"
  else
    echo "FAIL $line; expected $status, got $code: ${body:0:160}"
    failed=1
  fi
}

# expect_redirect <path> <location>: a redirect, not followed, to the
# location on the same origin.
expect_redirect() {
  local path=$1 location=$2
  local got code to
  got=$(curl -s -o /dev/null -w '%{http_code}|%{redirect_url}' "$base$path")
  code=${got%%|*}
  to=${got#*|}
  local line="GET $path redirects to $location"
  if [[ $code == 30[1278] && $to == "$base$location" ]]; then
    echo "ok   $line"
  else
    echo "FAIL $line; got $code ${to:-without a Location}"
    failed=1
  fi
}

# expect_frontmatter <path> <page path> [accept]: the answer opens with a
# frontmatter block whose canonical URL is the page's.
expect_frontmatter() {
  local path=$1 canonical=$site$2 accept=${3:-}
  local args=(-sL)
  if [ -n "$accept" ]; then args+=(-H "Accept: $accept"); fi
  local body
  body=$(curl "${args[@]}" "$base$path")
  local line="GET $path [${accept:-no Accept}] opens with a frontmatter block, canonical $canonical"
  if [[ $body == $'---\ntitle: "'* && $body == *$'\ncanonical: "'"$canonical"$'"\n---\n'* ]]; then
    echo "ok   $line"
  else
    echo "FAIL $line; got: ${body:0:160}"
    failed=1
  fi
}

# Entry and index pages, by Accept. TanStack Start answers 406 to an Accept
# without HTML or `*/*`, so `text/plain` checks the HTML fallback.
for path in /docs/guide/cli /docs/guide /blog/why-another-cms /docs /blog; do
  expect_link "<$path.md>; rel=\"alternate\"; type=\"text/markdown\""
  probe 200 markdown GET "$path" "text/markdown"
  probe 200 markdown GET "$path" "text/x-markdown"
  probe 200 markdown GET "$path" "text/markdown, text/html, */*"
  probe 200 html GET "$path" "text/html"
  probe 200 html GET "$path" "*/*"
  probe 200 html GET "$path" "text/html, text/markdown"
  probe 200 html GET "$path" "text/plain"
  probe 200 html GET "$path" "text/markdown;q=0"
  # A quoted parameter's `,` and `;` are data, so this `q=0` still counts.
  probe 200 html GET "$path" 'text/markdown;note="a,b";q=0, text/html'
  probe 200 html GET "$path"
done
want_link=

# The homepage's Markdown is the prerendered `/index.md`, which only the
# deploy serves at `/`.
if [ $dev = 0 ]; then
  expect_link '</index.md>; rel="alternate"; type="text/markdown", </llms.txt>; rel="describedby"'
  probe 200 markdown GET / "text/markdown"
  probe 200 html GET / "text/html"
  probe 200 html GET /
  want_link=
fi

# A page without page Markdown falls back to HTML.
probe 200 html GET /contentlayer-exit "text/markdown"
probe 200 html GET /contentlayer-exit "text/plain"

# Markdown URLs answer Markdown whatever Accept says, a trailing slash
# included.
for path in /docs/guide/cli.md /docs/guide.md /blog/why-another-cms.md /docs.md /blog.md /docs/guide/cli.md/ /docs.md/ /blog.md/; do
  probe 200 markdown GET "$path"
  probe 200 markdown GET "$path" "text/html"
done
probe 200 markdown HEAD /docs/guide/cli.md

# Page Markdown opens with a frontmatter block, at Markdown URLs and through
# negotiation.
for page in /docs/guide/cli /docs/guide /blog/why-another-cms /docs /blog; do
  expect_frontmatter "$page.md" "$page"
  expect_frontmatter "$page" "$page" "text/markdown"
done
# Including the homepage's, at `/` on a deploy.
expect_frontmatter /index.md /
if [ $dev = 0 ]; then expect_frontmatter / / "text/markdown"; fi

# Each section llms.txt, which llms.txt links in place of its sections.
expect_body /docs/llms.txt starts $'# Docs\n'
expect_body /blog/llms.txt starts $'# Blog\n'
expect_body /llms.txt contains "- [Docs]($site/docs/llms.txt)"
expect_body /llms.txt contains "- [Blog]($site/blog/llms.txt)"

# A page's trailing-slash form redirects to its canonical URL, on a deploy.
if [ $dev = 0 ]; then
  expect_redirect /docs/ /docs
  expect_redirect /docs/guide/cli/ /docs/guide/cli
fi

# Unknown paths get the Markdown 404 when they want Markdown, and the HTML
# one otherwise.
for path in /docs/nope /blog/nope /nope; do
  probe 404 markdown GET "$path" "text/markdown"
  probe 404 html GET "$path"
done
for path in /docs/nope.md /blog/nope.md /blog/a/b.md /nope.md; do
  probe 404 markdown GET "$path"
done
# The HTML 404 is the nearest not-found page: the docs', the blog's, or the
# site's.
expect_body /docs/nope contains "This documentation page does not exist." 404
expect_body /docs/a/b/nope contains "This documentation page does not exist." 404
expect_body /blog/nope contains "This blog post does not exist." 404
expect_body /nope contains "This page does not exist." 404
expect_body /a/b/nope contains "This page does not exist." 404

exit $failed
