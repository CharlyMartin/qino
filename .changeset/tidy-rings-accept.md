---
"@qino/tooling": patch
---

Fixes `remarkBody`'s type, so react-markdown's `remarkPlugins` accepts it in a project without `remark-gfm` or `remark-mdx`, where it needed a cast.
