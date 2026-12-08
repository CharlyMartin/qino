import type { Heading } from "mdast";

/** The heading's custom id, from its `{#id}`. */
export function getHeadingId(heading: Heading) {
  return heading.data?.id;
}
