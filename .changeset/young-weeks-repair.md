---
"@qino/tooling": minor
---

Adds `bodyParseOptions({ mdx })` and `remarkBody({ mdx })` to `@qino/tooling/markdown`, so a tool parses a body exactly as qino reads it: GFM, MDX when `mdx` is set, and `{#id}` custom ids. `bodyParseOptions` returns the options to pass to `fromMarkdown`:

```ts
import { fromMarkdown } from "mdast-util-from-markdown";
import { bodyParseOptions } from "@qino/tooling/markdown";

const tree = fromMarkdown(body, bodyParseOptions({ mdx: true }));
```

`remarkBody({ mdx })` is the same setup as a remark plugin, for unified pipelines such as react-markdown. Use it in place of `remark-gfm` and `remark-mdx`:

```tsx
<Markdown remarkPlugins={[[remarkBody, { mdx }]]}>{body}</Markdown>
```

Also adds `headingIdFromMarkdown()`, the mdast side of `micromarkHeadingId()`. A heading's first `{#id}` sets its id, as `data.id` and `data.hProperties.id` like `remark-custom-heading-id` does, and is left out of the heading's text: `## Intro {#intro}` reads "Intro", not "Intro intro". Any other `{#id}` stays as text. Use the two together.

`extractMediaLinks` and `extractMediaCandidates` now read `{#id}` in Markdown bodies too, as they already did in MDX.
