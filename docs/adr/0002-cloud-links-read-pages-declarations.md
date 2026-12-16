# qino Cloud links to pages through the primitives' page paths

qino Cloud's body editor links to a page of the site, so it needs each entry page's path. It reads the page paths that primitives already declare for agent-ready content, `pages.entry` on collections and trees and `page` on items, which `qino build` writes into `config.json`. It doesn't get a cloud-only setting of its own. A developer declares a page's path once, one set of checks covers it, and the links the cloud writes can't drift from the ones in page Markdown and `llms.txt`. The two packages share these checks and the way `{slug}` is filled: they live in `@qino/tooling`, and `@qino/cms` imports them.

## Considered Options

- **`cloud.linkEntryAs`**, which qino Cloud's docs had planned: a pattern under `cloud` with `saveEntryAs`'s field tokens, plus `{slug}`, and `{path}` in trees. Rejected: it declares the same path a second time, and the two can disagree. Field tokens aren't worth it either, because an entry page's path is keyed by its slug, as qino links to it everywhere else ([ADR 0001](0001-qino-links-to-pages-but-never-routes.md)).

## Consequences

A primitive is linkable in qino Cloud only when it declares pages, which makes `siteUrl` required as well. Links in bodies are relative paths, so they don't use `siteUrl` themselves.
