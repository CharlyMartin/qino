---
"@qino/tooling": minor
---

Adds `@qino/tooling/pages`, so a tool reads page paths exactly as `qino build` does:

- `fillEntryPagePath(pattern, slug)` fills an entry page's path, URL-encoding each segment of the slug and keeping a tree's slashes: `"guides/q&a"` fills `"/docs/{slug}"` as `"/docs/guides/q%26a"`.
- `describePagePathError(path, { label, takesSlug })` returns what's wrong with a page path, in `qino build`'s words, or `undefined`.
