import type { Extension as FromMarkdownExtension } from "mdast-util-from-markdown";
import type { Extension as MicromarkExtension } from "micromark-util-types";

import { bodyParseOptions } from "./body-parse-options";

type RemarkBodyOptions = Parameters<typeof bodyParseOptions>[0];

// What the plugin writes to a unified processor's data. Unified's own type
// declares these lists only once some plugin's types do (remark-gfm,
// remark-mdx), so the processor is taken as any whose data is an object:
// typed narrower, react-markdown refuses the plugin in a project without
// them. `unified` isn't needed for its types either way.
type ProcessorData = {
  micromarkExtensions?: Array<MicromarkExtension>;
  fromMarkdownExtensions?: Array<
    FromMarkdownExtension | Array<FromMarkdownExtension>
  >;
};
type AnyProcessor = { data(): object };

/**
 * A remark plugin that parses a body as qino does, from `bodyParseOptions`:
 * GFM, MDX when `mdx` is set, and custom ids (`{#id}`). Use it in place of
 * `remark-gfm` and `remark-mdx`, such as in react-markdown's `remarkPlugins`.
 */
export function remarkBody(this: AnyProcessor, { mdx }: RemarkBodyOptions) {
  const { extensions, mdastExtensions } = bodyParseOptions({ mdx });
  const data = this.data() as ProcessorData;

  data.micromarkExtensions ??= [];
  data.micromarkExtensions.push(...extensions);
  data.fromMarkdownExtensions ??= [];
  data.fromMarkdownExtensions.push(...mdastExtensions);
}
