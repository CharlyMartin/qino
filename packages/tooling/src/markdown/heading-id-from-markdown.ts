import type { Heading, Parent } from "mdast";
import type { Extension } from "mdast-util-from-markdown";

declare module "mdast" {
  interface HeadingData {
    /** The heading's custom id, from `{#id}`. */
    id?: string;
  }
}

/**
 * Builds the mdast for `micromarkHeadingId` tokens. A heading's first
 * `{#id}` becomes its id, as `remark-custom-heading-id` sets it: `data.id`,
 * and `data.hProperties.id` for remark-rehype. Any other `{#id}` stays text.
 */
export function headingIdFromMarkdown() {
  // The id read from the `{#id}` being compiled, set before it ends.
  let id = "";

  const extension: Extension = {
    enter: {
      qinoHeadingIdString() {
        this.buffer();
      },
    },
    exit: {
      qinoHeadingIdString() {
        // The decoded text, as `remark-custom-heading-id` reads it.
        id = this.resume();
      },
      qinoHeadingId(token) {
        const parent = this.stack.at(-1) as Parent;
        const heading = this.stack.findLast(
          (node): node is Heading => node.type == "heading",
        );
        const previous = parent.children.at(-1);

        if (heading && heading.data?.id == null) {
          // Built apart, as `hProperties` is only typed by mdast-util-to-hast.
          const data = { ...heading.data, id, hProperties: { id } };
          heading.data = data;
          if (previous?.type == "text")
            previous.value = previous.value.trimEnd();
          return;
        }

        // Text that follows joins this node and moves its end, so it needs
        // a position.
        const { start, end } = token;
        const value = `{#${id}}`;
        const position = {
          start: {
            line: start.line,
            column: start.column,
            offset: start.offset,
          },
          end: { line: end.line, column: end.column, offset: end.offset },
        };
        if (previous?.type != "text") {
          parent.children.push({ type: "text", value, position });
          return;
        }
        previous.value += value;
        if (previous.position) previous.position.end = position.end;
      },
    },
  };

  return extension;
}
