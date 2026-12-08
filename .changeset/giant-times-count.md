---
"@qino/cms": patch
---

Changes how qino reads a few uncommon `{#id}` custom ids, now that it parses bodies with `@qino/tooling`'s `remarkBody`:

- A `{#id}` nested in a heading, such as `## *Install {#install}*`, now sets the heading's id in `_toc`: `install`, not `install-`.
- A heading's second `{#id}`, or a `{#id}` outside any heading, now stays as text: in `_toc` text, in `_stats` (such as `wordCount`), and in `llms.txt` and `index.md`. For example, `## A {#a} {#b}` lists as `A {#b}`.

A heading with one `{#id}` reads as before.
