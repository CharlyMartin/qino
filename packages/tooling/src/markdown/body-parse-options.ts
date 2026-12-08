import { gfmFromMarkdown } from "mdast-util-gfm";
import { mdxFromMarkdown } from "mdast-util-mdx";
import { gfm } from "micromark-extension-gfm";
import { mdxjs } from "micromark-extension-mdxjs";

import { headingIdFromMarkdown } from "./heading-id-from-markdown";
import { micromarkHeadingId } from "./micromark-heading-id";

type BodyParseOptionsOptions = {
  /** Parses the body as MDX, where `{name}` is an expression. */
  mdx: boolean;
};

/**
 * The `fromMarkdown` options qino parses a body with: GFM, MDX when `mdx` is
 * set, and custom ids (`{#id}`). GFM matches how most sites render; without
 * it a table is one paragraph.
 */
export function bodyParseOptions({ mdx }: BodyParseOptionsOptions) {
  // After `mdxjs()`, so `{#id}` is tried before an MDX expression.
  return {
    extensions: mdx
      ? [gfm(), mdxjs(), micromarkHeadingId()]
      : [gfm(), micromarkHeadingId()],
    mdastExtensions: mdx
      ? [gfmFromMarkdown(), mdxFromMarkdown(), headingIdFromMarkdown()]
      : [gfmFromMarkdown(), headingIdFromMarkdown()],
  };
}
