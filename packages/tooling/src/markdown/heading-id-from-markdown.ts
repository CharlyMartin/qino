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
  const extension: Extension = {
    enter: {
      qinoHeadingIdString() {
        this.buffer();
      },
    },
    exit: {
      qinoHeadingIdString() {
        // The decoded text, as `remark-custom-heading-id` reads it.
        const id = this.resume();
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

        const literal = `{#${id}}`;
        if (previous?.type == "text") previous.value += literal;
        else parent.children.push({ type: "text", value: literal });
      },
    },
  };

  return extension;
}
