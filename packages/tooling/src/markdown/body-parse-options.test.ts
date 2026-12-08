import type { Heading, Nodes } from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";
import { describe, expect, test } from "vitest";

import { bodyParseOptions } from "./body-parse-options";

function parse(body: string, mdx: boolean) {
  return fromMarkdown(body, bodyParseOptions({ mdx }));
}

function firstHeading(body: string, mdx: boolean) {
  const heading = parse(body, mdx).children.find(
    (node): node is Heading => node.type == "heading",
  );
  if (!heading) throw new Error(`No heading in ${JSON.stringify(body)}`);
  return heading;
}

describe("bodyParseOptions", () => {
  test.each([true, false])(
    "puts a heading's custom id on the heading, with mdx: %s",
    (mdx) => {
      const heading = firstHeading("## Intro {#intro}", mdx);

      expect(heading.data).toEqual({
        id: "intro",
        hProperties: { id: "intro" },
      });
      expect(heading.children).toMatchObject([
        { type: "text", value: "Intro" },
      ]);
    },
  );

  test.each([
    ["inside the heading", "## A {#a} b", "A b"],
    ["inside emphasis", "## *A {#a}*", "A"],
    [
      "on a setext heading's second line",
      "First\nsecond {#a}\n---",
      "First\nsecond",
    ],
  ])("takes a custom id %s", (_, body, text) => {
    for (const mdx of [true, false]) {
      const heading = firstHeading(body, mdx);

      expect(heading.data?.id).toBe("a");
      expect(toText(heading)).toBe(text);
    }
  });

  test("takes a custom id on its own line in a setext heading, in Markdown", () => {
    const heading = firstHeading("Title\n{#a}\n---", false);

    expect(heading.data?.id).toBe("a");
    expect(toText(heading)).toBe("Title");
    // MDX reads a line that starts with `{` as an expression first.
    expect(() => parse("Title\n{#a}\n---", true)).toThrow();
  });

  test("keeps a heading's second {#id} as text", () => {
    for (const mdx of [true, false]) {
      const heading = firstHeading("## A {#a} {#b}", mdx);

      expect(heading.data?.id).toBe("a");
      expect(heading.children).toMatchObject([
        { type: "text", value: "A {#b}" },
      ]);
    }
  });

  test.each([
    ["after another node", "*a*{#x} suffix", "{#x} suffix", 4],
    ["as a heading's second id", "## {#a}{#b} suffix", "{#b} suffix", 8],
  ])(
    "keeps a text {#id} %s whole, with its position",
    (_, body, value, column) => {
      for (const mdx of [true, false]) {
        const [block] = parse(body, mdx).children;
        const text =
          block && "children" in block ? block.children.at(-1) : null;

        expect(text).toMatchObject({
          type: "text",
          value,
          position: { start: { column }, end: { column: body.length + 1 } },
        });
      }
    },
  );

  test("keeps {#id} outside a heading as text", () => {
    for (const mdx of [true, false]) {
      expect(parse("a {#b} c", mdx).children).toMatchObject([
        { type: "paragraph", children: [{ type: "text", value: "a {#b} c" }] },
      ]);
    }
  });

  test.each([true, false])(
    "decodes character references in an id, with mdx: %s",
    (mdx) => {
      expect(firstHeading("## A {#a&amp;b&#45;c}", mdx).data?.id).toBe("a&b-c");
    },
  );

  test("leaves other braces to MDX, and to text without it", () => {
    const body = "## A {#a}\n\n{1 + 1}";

    expect(parse(body, true).children[1]?.type).toBe("mdxFlowExpression");
    expect(parse(body, false).children[1]).toMatchObject({
      type: "paragraph",
      children: [{ type: "text", value: "{1 + 1}" }],
    });
  });

  test.each([true, false])("parses GFM tables, with mdx: %s", (mdx) => {
    expect(parse("| a |\n| - |\n| 1 |", mdx).children[0]?.type).toBe("table");
  });
});

// The text a node holds, to check what's left once `{#id}` is out.
function toText(node: Nodes): string {
  if ("value" in node) return node.value;
  return "children" in node ? node.children.map(toText).join("") : "";
}
