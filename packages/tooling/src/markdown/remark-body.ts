import type { Extension as FromMarkdownExtension } from "mdast-util-from-markdown";
import type { Extension as MicromarkExtension } from "micromark-util-types";

import { bodyParseOptions } from "./body-parse-options";

type RemarkBodyOptions = {
  /** Parses the body as MDX, where `{name}` is an expression. */
  mdx: boolean;
};

// What the plugin reads of a unified processor, so `unified` isn't needed
// for its types.
type ProcessorData = {
  micromarkExtensions?: Array<MicromarkExtension>;
  fromMarkdownExtensions?: Array<
    FromMarkdownExtension | Array<FromMarkdownExtension>
  >;
};
type Processor = { data(): ProcessorData };

/**
 * A remark plugin that parses a body as qino does, from `bodyParseOptions`:
 * GFM, MDX when `mdx` is set, and custom ids (`{#id}`). Use it in place of
 * `remark-gfm` and `remark-mdx`, such as in react-markdown's `remarkPlugins`.
 */
export function remarkBody(this: Processor, { mdx }: RemarkBodyOptions) {
  const { extensions, mdastExtensions } = bodyParseOptions({ mdx });
  const data = this.data();

  data.micromarkExtensions ??= [];
  data.micromarkExtensions.push(...extensions);
  data.fromMarkdownExtensions ??= [];
  data.fromMarkdownExtensions.push(...mdastExtensions);
}
