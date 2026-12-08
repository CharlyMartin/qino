---
"@qino/tooling": minor
---

Adds `bodyParseOptions({ mdx })` to `@qino/tooling/markdown`: the `fromMarkdown` options qino parses a body with (GFM, MDX when `mdx` is set, and `{#id}` custom ids), so a tool parses a body exactly as qino reads it:

```ts
import { fromMarkdown } from "mdast-util-from-markdown";
import { bodyParseOptions } from "@qino/tooling/markdown";

const tree = fromMarkdown(body, bodyParseOptions({ mdx: true }));
```

Also adds `headingIdFromMarkdown()`, the mdast side of `micromarkHeadingId()`. A heading's first `{#id}` sets its id, as `data.id` and `data.hProperties.id` like `remark-custom-heading-id` does, and is left out of the heading's text: `## Intro {#intro}` reads "Intro", not "Intro intro". Any other `{#id}` stays as text. Use the two together.

`extractMediaLinks` and `extractMediaCandidates` now read `{#id}` in Markdown bodies too, as they already did in MDX.
