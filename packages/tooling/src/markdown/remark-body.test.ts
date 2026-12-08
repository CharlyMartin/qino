import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { describe, expect, test } from "vitest";

import { remarkBody } from "./remark-body";

// The pipeline react-markdown runs: parse, then turn Markdown into HTML.
function render(body: string, mdx: boolean) {
  const processor = unified()
    .use(remarkParse)
    .use(remarkBody, { mdx })
    .use(remarkRehype);

  return processor.runSync(processor.parse(body));
}

describe("remarkBody", () => {
  test.each([true, false])(
    "renders a heading's custom id as its id, with mdx: %s",
    (mdx) => {
      expect(render("## Intro {#intro}", mdx).children).toMatchObject([
        {
          type: "element",
          tagName: "h2",
          properties: { id: "intro" },
          children: [{ type: "text", value: "Intro" }],
        },
      ]);
    },
  );

  test("adds to the extensions a processor already has", () => {
    const processor = unified()
      .use(remarkParse)
      .use(remarkBody, { mdx: false })
      .use(remarkBody, { mdx: false })
      .use(remarkRehype);

    expect(
      processor.runSync(processor.parse("## Intro {#intro}")).children,
    ).toMatchObject([
      {
        tagName: "h2",
        properties: { id: "intro" },
        children: [{ value: "Intro" }],
      },
    ]);
  });

  test("reads MDX expressions only with mdx: true", () => {
    // Without a handler, remark-rehype keeps an expression's code as text.
    expect(render("{1 + 1}", true).children).toMatchObject([
      { type: "text", value: "1 + 1" },
    ]);
    expect(render("{1 + 1}", false).children).toMatchObject([
      { type: "element", tagName: "p", children: [{ value: "{1 + 1}" }] },
    ]);
  });

  test.each([true, false])("renders GFM tables, with mdx: %s", (mdx) => {
    expect(render("| a |\n| - |\n| 1 |", mdx).children).toMatchObject([
      { type: "element", tagName: "table" },
    ]);
  });
});
