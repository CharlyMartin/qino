import { remarkBody } from "@qino/tooling/markdown";
import remarkParse from "remark-parse";
import { unified } from "unified";

type ParseMarkdownBodyOptions = {
  /** Parses MDX, falling back to Markdown when it fails. Defaults to `true`. */
  mdx?: boolean;
};

// Both read `{#id}` as the heading's custom id, as MDX fails on it otherwise.
const markdownParser = unified().use(remarkParse).use(remarkBody, {
  mdx: false,
});
const mdxParser = unified().use(remarkParse).use(remarkBody, { mdx: true });

export function parseMarkdownBody(
  body: string,
  { mdx = true }: ParseMarkdownBodyOptions = {},
) {
  if (!mdx) return markdownParser.parse(body);

  try {
    return mdxParser.parse(body);
  } catch {
    // Valid Markdown (such as HTML comments) is not always valid MDX.
    return markdownParser.parse(body);
  }
}
