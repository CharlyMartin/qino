import { describe, expect, test } from "vitest";

import { parseMarkdownBody } from "./parse-markdown-body";

function firstHeading(body: string, mdx: boolean) {
  const [heading] = parseMarkdownBody(body, { mdx }).children;
  return heading?.type == "heading" ? heading : undefined;
}

describe("parseMarkdownBody", () => {
  test.each([true, false])(
    "reads {#id} as the heading's custom id, with mdx: %s",
    (mdx) => {
      expect(firstHeading("## Install {#install}", mdx)).toMatchObject({
        data: { id: "install" },
        children: [{ type: "text", value: "Install" }],
      });
    },
  );

  test("leaves other braces to MDX, next to {#id} too", () => {
    const [paragraph] = parseMarkdownBody("a {1 + 1} b").children;

    expect(
      paragraph?.type == "paragraph" &&
        paragraph.children.map((child) => child.type),
    ).toEqual(["text", "mdxTextExpression", "text"]);
    expect(firstHeading("## A {#a}\n\n{1}", true)?.data?.id).toBe("a");
  });

  test("decodes character references in a custom id", () => {
    for (const mdx of [false, true]) {
      expect(firstHeading("## Example {#a&amp;b&#45;c}", mdx)?.data?.id).toBe(
        "a&b-c",
      );
    }
  });

  test("keeps escaped and empty markers as text", () => {
    for (const body of ["## A \\{#a}", "## A {#}", "## A {#a b\\}"]) {
      expect(firstHeading(body, false)?.data?.id).toBe(undefined);
    }
  });

  test("falls back to Markdown when the body isn't valid MDX", () => {
    expect(parseMarkdownBody("<!-- note -->\n\n## A {#a}").children).toEqual([
      expect.objectContaining({ type: "html" }),
      expect.objectContaining({ type: "heading" }),
    ]);
  });
});
